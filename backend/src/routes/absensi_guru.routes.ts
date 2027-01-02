import { Hono } from 'hono';
import type { Env } from '../types/env.d';
import { authMiddleware, requirePermission } from '../middleware/auth.middleware';
import { successResponse, errorResponse } from '../utils/response';
import { buildRfidCandidates } from '../utils/rfid';
import {
    getWibDateParts,
    evaluateTimingForSession,
    evaluateCheckoutForSession,
    computeDurationMinutes,
    normalizeTimeValue,
    parseHHMM,
    type SesiTimingRow,
} from './absensi.routes';

const absensiGuru = new Hono<{ Bindings: Env }>();

// GET /api/absensi-guru - Rekap absensi guru (admin/izin absensi lihat semua; guru lihat milik sendiri)
absensiGuru.get('/', authMiddleware, requirePermission('absensi', 'admin', 'guru'), async (c) => {
    const user = c.get('user');
    const query = c.req.query();
    const bulan = (query.bulan || '').trim(); // YYYY-MM
    const tanggal = (query.tanggal || '').trim(); // YYYY-MM-DD

    const { isoDate: today } = getWibDateParts(new Date());
    const targetMonth = /^\d{4}-\d{2}$/.test(bulan) ? bulan : today.slice(0, 7);

    let myGuruId: number | null = null;
    if (user.role === 'guru') {
        const gRow = await c.env.DB.prepare('SELECT id FROM guru WHERE user_id = ? LIMIT 1')
            .bind(user.userId).first<{ id: number }>();
        if (!gRow) {
            return successResponse(c, { bulan: targetMonth, summary: [], records: [], jadwal: [] });
        }
        myGuruId = gRow.id;
    }

    const whereAbsen: string[] = [];
    const paramsAbsen: unknown[] = [];
    if (tanggal && /^\d{4}-\d{2}-\d{2}$/.test(tanggal)) {
        whereAbsen.push('ag.tanggal = ?');
        paramsAbsen.push(tanggal);
    } else {
        whereAbsen.push('ag.tanggal LIKE ?');
        paramsAbsen.push(`${targetMonth}%`);
    }
    if (myGuruId) {
        whereAbsen.push('ag.guru_id = ?');
        paramsAbsen.push(myGuruId);
    }

    const recordsRes = await c.env.DB.prepare(
        `SELECT ag.*, g.nama AS nama_guru, s.nama_sesi, s.jam_mulai, s.jam_selesai
         FROM absensi_guru ag
         JOIN guru g ON ag.guru_id = g.id
         JOIN sesi s ON ag.sesi_id = s.id
         WHERE ${whereAbsen.join(' AND ')}
         ORDER BY ag.tanggal DESC, s.urutan ASC, g.nama ASC`
    ).bind(...paramsAbsen).all<any>();

    const whereGuru = myGuruId ? 'WHERE g.id = ?' : '';
    const guruRes = await c.env.DB.prepare(
        `SELECT g.id, g.nama, g.nomor_whatsapp, g.rfid_uid, u.status AS user_status
         FROM guru g
         LEFT JOIN users u ON g.user_id = u.id
         ${whereGuru}
         ORDER BY g.nama ASC`
    ).bind(...(myGuruId ? [myGuruId] : [])).all<any>();

    const whereJadwal: string[] = [];
    const paramsJadwal: unknown[] = [];
    if (tanggal && /^\d{4}-\d{2}-\d{2}$/.test(tanggal)) {
        whereJadwal.push('jm.tanggal = ?');
        paramsJadwal.push(tanggal);
    } else {
        whereJadwal.push('jm.tanggal LIKE ?');
        paramsJadwal.push(`${targetMonth}%`);
    }
    if (myGuruId) {
        whereJadwal.push('jm.guru_id = ?');
        paramsJadwal.push(myGuruId);
    }

    const jadwalRes = await c.env.DB.prepare(
        `SELECT jm.id, jm.guru_id, jm.tanggal, jm.sesi_id, g.nama AS nama_guru, s.nama_sesi
         FROM jadwal_mengajar jm
         JOIN guru g ON jm.guru_id = g.id
         JOIN sesi s ON jm.sesi_id = s.id
         WHERE ${whereJadwal.join(' AND ')}
         ORDER BY jm.tanggal DESC, s.urutan ASC`
    ).bind(...paramsJadwal).all<any>();

    const summaryMap = new Map<number, {
        guru_id: number;
        nama_guru: string;
        rfid_uid: string | null;
        hadir: number;
        selesai: number;
        belum_selesai: number;
        lebih_awal: number;
        total_durasi_menit: number;
        tepat_waktu: number;
        terlambat: number;
        pengganti: number;
        izin: number;
        sakit: number;
        alfa: number;
        total_jadwal: number;
    }>();

    for (const g of guruRes.results || []) {
        summaryMap.set(g.id, {
            guru_id: g.id,
            nama_guru: g.nama,
            rfid_uid: g.rfid_uid || null,
            hadir: 0,
            selesai: 0,
            belum_selesai: 0,
            lebih_awal: 0,
            total_durasi_menit: 0,
            tepat_waktu: 0,
            terlambat: 0,
            pengganti: 0,
            izin: 0,
            sakit: 0,
            alfa: 0,
            total_jadwal: 0,
        });
    }

    for (const j of jadwalRes.results || []) {
        const s = summaryMap.get(j.guru_id);
        if (s) s.total_jadwal += 1;
    }

    for (const r of recordsRes.results || []) {
        const s = summaryMap.get(r.guru_id);
        if (!s) continue;
        if (r.status === 'hadir') {
            s.hadir += 1;
            if (r.keterangan_waktu === 'terlambat') s.terlambat += 1;
            else s.tepat_waktu += 1;
            if (r.waktu_selesai) {
                s.selesai += 1;
                if (r.keterangan_selesai === 'lebih_awal') s.lebih_awal += 1;
                s.total_durasi_menit += Number(r.durasi_menit || 0);
            } else {
                s.belum_selesai += 1;
            }
            if (!r.sesuai_jadwal) s.pengganti += 1;
        } else if (r.status === 'izin') {
            s.izin += 1;
        } else if (r.status === 'sakit') {
            s.sakit += 1;
        } else if (r.status === 'alfa') {
            s.alfa += 1;
        }
    }

    return successResponse(c, {
        bulan: targetMonth,
        tanggal: tanggal || null,
        summary: Array.from(summaryMap.values()),
        records: recordsRes.results || [],
        jadwal: jadwalRes.results || [],
    });
});

// GET /api/absensi-guru/cards - Daftar guru & status kartu RFID (admin / izin absensi)
absensiGuru.get('/cards', authMiddleware, requirePermission('absensi', 'admin'), async (c) => {
    const res = await c.env.DB.prepare(
        `SELECT g.id, g.nama, g.nomor_whatsapp, g.rfid_uid, u.email, u.status AS user_status
         FROM guru g
         LEFT JOIN users u ON g.user_id = u.id
         ORDER BY g.nama ASC`
    ).all();
    return successResponse(c, res.results || []);
});

// POST /api/absensi-guru/pair-rfid - Pasangkan kartu RFID ke guru (unik lintas guru & santri)
absensiGuru.post('/pair-rfid', authMiddleware, requirePermission('absensi', 'admin'), async (c) => {
    const { guru_id, rfid_uid } = await c.req.json();
    const cleanUid = String(rfid_uid || '').trim();
    if (!guru_id || !cleanUid) {
        return errorResponse(c, 'Validation Error', 'guru_id dan rfid_uid wajib diisi', 422);
    }

    const candidates = buildRfidCandidates(cleanUid);
    const placeholders = candidates.map(() => '?').join(', ');

    const guruConflict = await c.env.DB.prepare(
        `SELECT id, nama FROM guru WHERE TRIM(LOWER(rfid_uid)) IN (${placeholders}) AND id != ? LIMIT 1`
    ).bind(...candidates, Number(guru_id)).first<{ id: number; nama: string }>();
    if (guruConflict) {
        return errorResponse(c, 'Conflict', `Kartu RFID sudah dipakai oleh guru ${guruConflict.nama}`, 409);
    }

    const santriConflict = await c.env.DB.prepare(
        `SELECT id, nama FROM santri WHERE TRIM(LOWER(rfid_uid)) IN (${placeholders}) LIMIT 1`
    ).bind(...candidates).first<{ id: number; nama: string }>();
    if (santriConflict) {
        return errorResponse(c, 'Conflict', `Kartu RFID sudah dipakai oleh santri ${santriConflict.nama}`, 409);
    }

    await c.env.DB.prepare(
        `UPDATE guru SET rfid_uid = ?, updated_at = datetime('now') WHERE id = ?`
    ).bind(cleanUid, Number(guru_id)).run();

    return successResponse(c, { guru_id: Number(guru_id), rfid_uid: cleanUid }, 'Kartu RFID guru berhasil dipasangkan');
});

// DELETE /api/absensi-guru/pair-rfid/:guru_id - Lepas kartu RFID guru
absensiGuru.delete('/pair-rfid/:guru_id', authMiddleware, requirePermission('absensi', 'admin'), async (c) => {
    const guruId = Number(c.req.param('guru_id'));
    await c.env.DB.prepare(`UPDATE guru SET rfid_uid = NULL, updated_at = datetime('now') WHERE id = ?`)
        .bind(guruId).run();
    return successResponse(c, null, 'Kartu RFID guru berhasil dilepas');
});

// POST /api/absensi-guru - Input manual / izin / sakit / koreksi (admin / izin absensi)
absensiGuru.post('/', authMiddleware, requirePermission('absensi', 'admin'), async (c) => {
    const body = await c.req.json();
    const guruId = Number(body.guru_id);
    const sesiId = Number(body.sesi_id);
    const tanggal = String(body.tanggal || '').trim();
    const status = String(body.status || 'hadir').trim();
    const catatan = body.catatan ? String(body.catatan).trim() : null;

    if (!guruId || !sesiId || !/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) {
        return errorResponse(c, 'Validation Error', 'Guru, sesi, dan tanggal wajib diisi', 422);
    }
    if (!['hadir', 'izin', 'sakit', 'alfa'].includes(status)) {
        return errorResponse(c, 'Validation Error', 'Status tidak valid', 422);
    }

    const jadwalRow = await c.env.DB.prepare(
        'SELECT id FROM jadwal_mengajar WHERE guru_id = ? AND tanggal = ? AND sesi_id = ? LIMIT 1'
    ).bind(guruId, tanggal, sesiId).first<{ id: number }>();
    const sesuaiJadwal = body.sesuai_jadwal !== undefined ? (body.sesuai_jadwal ? 1 : 0) : (jadwalRow ? 1 : 0);

    const hasExplicitMasuk = body.waktu_absen !== undefined && String(body.waktu_absen || '').trim() !== '';
    const hasExplicitSelesai = body.waktu_selesai !== undefined && String(body.waktu_selesai || '').trim() !== '';
    const inputMasuk = hasExplicitMasuk ? normalizeTimeValue(body.waktu_absen) : null;
    const inputSelesai = hasExplicitSelesai ? normalizeTimeValue(body.waktu_selesai) : null;

    if (hasExplicitMasuk && !inputMasuk) {
        return errorResponse(c, 'Validation Error', 'Format jam masuk harus HH:MM atau HH:MM:SS', 422);
    }
    if (hasExplicitSelesai && !inputSelesai) {
        return errorResponse(c, 'Validation Error', 'Format jam selesai harus HH:MM atau HH:MM:SS', 422);
    }

    const { isoDate, waktuAbsen: nowWaktuAbsen, nowMinutes } = getWibDateParts(new Date());
    const sesiRow = status === 'hadir'
        ? await c.env.DB.prepare('SELECT * FROM sesi WHERE id = ? LIMIT 1').bind(sesiId).first<SesiTimingRow>()
        : null;

    const existing = await c.env.DB.prepare(
        'SELECT id, waktu_absen, waktu_selesai FROM absensi_guru WHERE guru_id = ? AND sesi_id = ? AND tanggal = ? LIMIT 1'
    ).bind(guruId, sesiId, tanggal).first<{ id: number; waktu_absen: string | null; waktu_selesai: string | null }>();

    let finalMasuk: string | null = null;
    let finalSelesai: string | null = null;
    let durasiMenit: number | null = null;
    let keteranganWaktu: string | null = body.keterangan_waktu || null;
    let menitTerlambat: number | null = body.menit_terlambat !== undefined ? Number(body.menit_terlambat) : null;
    let keteranganSelesai: string | null = null;
    let menitLebihAwal: number | null = null;

    if (status === 'hadir') {
        finalMasuk = inputMasuk || existing?.waktu_absen || nowWaktuAbsen;
        if (body.waktu_selesai === undefined) {
            finalSelesai = existing?.waktu_selesai || null;
        } else {
            finalSelesai = inputSelesai;
        }

        if (finalMasuk && finalSelesai) {
            const mStart = parseHHMM(finalMasuk);
            const mEnd = parseHHMM(finalSelesai);
            if (mStart !== null && mEnd !== null && mEnd < mStart) {
                return errorResponse(c, 'Validation Error', 'Jam selesai tidak boleh lebih awal dari jam masuk', 422);
            }
            durasiMenit = computeDurationMinutes(finalMasuk, finalSelesai);
            if (sesiRow) {
                const evalOut = evaluateCheckoutForSession(sesiRow, finalSelesai);
                keteranganSelesai = evalOut.keterangan_selesai;
                menitLebihAwal = evalOut.menit_lebih_awal;
            }
        }

        if (!keteranganWaktu && sesiRow && (inputMasuk || tanggal === isoDate)) {
            const evalMin = inputMasuk ? parseHHMM(inputMasuk) : nowMinutes;
            if (evalMin !== null) {
                const evalRes = evaluateTimingForSession(sesiRow, evalMin);
                if (evalRes) {
                    keteranganWaktu = evalRes.keterangan_waktu;
                    menitTerlambat = evalRes.menit_terlambat;
                }
            }
        }
    }

    if (existing) {
        await c.env.DB.prepare(
            `UPDATE absensi_guru
             SET status = ?, waktu_absen = ?, waktu_selesai = ?, durasi_menit = ?,
                 keterangan_waktu = ?, menit_terlambat = ?, keterangan_selesai = ?, menit_lebih_awal = ?,
                 sesuai_jadwal = ?, catatan = ?
             WHERE id = ?`
        ).bind(
            status,
            finalMasuk,
            finalSelesai,
            durasiMenit,
            keteranganWaktu,
            menitTerlambat,
            keteranganSelesai,
            menitLebihAwal,
            sesuaiJadwal,
            catatan,
            existing.id
        ).run();
        return successResponse(c, { id: existing.id }, 'Absensi guru berhasil diperbarui');
    }

    const result = await c.env.DB.prepare(
        `INSERT INTO absensi_guru (guru_id, sesi_id, tanggal, status, waktu_absen, waktu_selesai, durasi_menit, keterangan_waktu, menit_terlambat, keterangan_selesai, menit_lebih_awal, sesuai_jadwal, catatan)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
        guruId, sesiId, tanggal, status,
        finalMasuk, finalSelesai, durasiMenit,
        keteranganWaktu, menitTerlambat,
        keteranganSelesai, menitLebihAwal,
        sesuaiJadwal,
        catatan
    ).run();

    return successResponse(c, { id: result.meta.last_row_id }, 'Absensi guru berhasil dicatat', 201);
});

// POST /api/absensi-guru/:id/selesai - Catat jam selesai secara cepat (admin / izin absensi)
absensiGuru.post('/:id/selesai', authMiddleware, requirePermission('absensi', 'admin'), async (c) => {
    const id = Number(c.req.param('id'));
    const body = await c.req.json().catch(() => ({}));
    const row = await c.env.DB.prepare(
        `SELECT ag.id, ag.status, ag.waktu_absen, s.nama_sesi, s.jam_selesai
         FROM absensi_guru ag
         JOIN sesi s ON ag.sesi_id = s.id
         WHERE ag.id = ?
         LIMIT 1`
    ).bind(id).first<{ id: number; status: string; waktu_absen: string | null; nama_sesi: string; jam_selesai: string }>();

    if (!row) {
        return errorResponse(c, 'Not Found', 'Catatan absensi guru tidak ditemukan', 404);
    }
    if (row.status !== 'hadir') {
        return errorResponse(c, 'Validation Error', 'Absen selesai hanya berlaku untuk status hadir', 422);
    }

    const { waktuAbsen: nowWaktu } = getWibDateParts(new Date());
    const hasCustom = body?.waktu_selesai !== undefined && String(body.waktu_selesai || '').trim() !== '';
    const waktuSelesai = hasCustom ? normalizeTimeValue(body.waktu_selesai) : nowWaktu;
    if (!waktuSelesai) {
        return errorResponse(c, 'Validation Error', 'Format jam selesai harus HH:MM atau HH:MM:SS', 422);
    }

    const startMin = parseHHMM(row.waktu_absen);
    const endMin = parseHHMM(waktuSelesai);
    if (startMin !== null && endMin !== null && endMin < startMin) {
        return errorResponse(c, 'Validation Error', 'Jam selesai tidak boleh lebih awal dari jam masuk', 422);
    }

    const durasiMenit = computeDurationMinutes(row.waktu_absen, waktuSelesai);
    const checkoutEval = evaluateCheckoutForSession({ jam_selesai: row.jam_selesai }, waktuSelesai);

    await c.env.DB.prepare(
        `UPDATE absensi_guru
         SET waktu_selesai = ?, durasi_menit = ?, keterangan_selesai = ?, menit_lebih_awal = ?
         WHERE id = ?`
    ).bind(
        waktuSelesai,
        durasiMenit,
        checkoutEval.keterangan_selesai,
        checkoutEval.menit_lebih_awal,
        id
    ).run();

    const earlyTag = checkoutEval.keterangan_selesai === 'lebih_awal' && checkoutEval.menit_lebih_awal > 0
        ? ` (lebih awal ${checkoutEval.menit_lebih_awal} mnt)`
        : '';

    return successResponse(c, {
        id,
        waktu_selesai: waktuSelesai,
        durasi_menit: durasiMenit,
        keterangan_selesai: checkoutEval.keterangan_selesai,
        menit_lebih_awal: checkoutEval.menit_lebih_awal,
    }, `Absen selesai dicatat pukul ${waktuSelesai} WIB${earlyTag}`);
});

// DELETE /api/absensi-guru/:id
absensiGuru.delete('/:id', authMiddleware, requirePermission('absensi', 'admin'), async (c) => {
    const id = Number(c.req.param('id'));
    await c.env.DB.prepare('DELETE FROM absensi_guru WHERE id = ?').bind(id).run();
    return successResponse(c, null, 'Catatan absensi guru berhasil dihapus');
});

export default absensiGuru;
