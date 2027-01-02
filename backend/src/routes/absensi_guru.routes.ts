import { Hono } from 'hono';
import type { Env } from '../types/env.d';
import { authMiddleware, requirePermission } from '../middleware/auth.middleware';
import { successResponse, errorResponse } from '../utils/response';
import { buildRfidCandidates } from '../utils/rfid';
import { getWibDateParts, evaluateTimingForSession, type SesiTimingRow } from './absensi.routes';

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

    const { isoDate, waktuAbsen, nowMinutes } = getWibDateParts(new Date());
    let keteranganWaktu: string | null = body.keterangan_waktu || null;
    let menitTerlambat: number | null = body.menit_terlambat !== undefined ? Number(body.menit_terlambat) : null;

    if (status === 'hadir' && !keteranganWaktu && tanggal === isoDate) {
        const sesiRow = await c.env.DB.prepare('SELECT * FROM sesi WHERE id = ? LIMIT 1')
            .bind(sesiId).first<SesiTimingRow>();
        if (sesiRow) {
            const evalRes = evaluateTimingForSession(sesiRow, nowMinutes);
            if (evalRes) {
                keteranganWaktu = evalRes.keterangan_waktu;
                menitTerlambat = evalRes.menit_terlambat;
            }
        }
    }

    const existing = await c.env.DB.prepare(
        'SELECT id FROM absensi_guru WHERE guru_id = ? AND sesi_id = ? AND tanggal = ? LIMIT 1'
    ).bind(guruId, sesiId, tanggal).first<{ id: number }>();

    if (existing) {
        await c.env.DB.prepare(
            `UPDATE absensi_guru
             SET status = ?, waktu_absen = COALESCE(?, waktu_absen),
                 keterangan_waktu = ?, menit_terlambat = ?, sesuai_jadwal = ?, catatan = ?
             WHERE id = ?`
        ).bind(status, status === 'hadir' ? waktuAbsen : null, status === 'hadir' ? keteranganWaktu : null, status === 'hadir' ? menitTerlambat : null, sesuaiJadwal, catatan, existing.id).run();
        return successResponse(c, { id: existing.id }, 'Absensi guru berhasil diperbarui');
    }

    const result = await c.env.DB.prepare(
        `INSERT INTO absensi_guru (guru_id, sesi_id, tanggal, status, waktu_absen, keterangan_waktu, menit_terlambat, sesuai_jadwal, catatan)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
        guruId, sesiId, tanggal, status,
        status === 'hadir' ? waktuAbsen : null,
        status === 'hadir' ? keteranganWaktu : null,
        status === 'hadir' ? menitTerlambat : null,
        sesuaiJadwal,
        catatan
    ).run();

    return successResponse(c, { id: result.meta.last_row_id }, 'Absensi guru berhasil dicatat', 201);
});

// DELETE /api/absensi-guru/:id
absensiGuru.delete('/:id', authMiddleware, requirePermission('absensi', 'admin'), async (c) => {
    const id = Number(c.req.param('id'));
    await c.env.DB.prepare('DELETE FROM absensi_guru WHERE id = ?').bind(id).run();
    return successResponse(c, null, 'Catatan absensi guru berhasil dihapus');
});

export default absensiGuru;
