import { Hono } from 'hono';
import type { Env } from '../types/env.d';
import { authMiddleware, requireRole, requirePermission } from '../middleware/auth.middleware';
import { successResponse, errorResponse, paginatedResponse, getPagination } from '../utils/response';
import { buildRfidCandidates } from '../utils/rfid';

const absensi = new Hono<{ Bindings: Env }>();

// GET /api/absensi
absensi.get('/', authMiddleware, async (c) => {
    const query = c.req.query();
    const { page, offset: defaultOffset } = getPagination(query);
    const limit = Math.min(1000, Math.max(1, parseInt(query.limit || '10', 10) || 10));
    const offset = (page - 1) * limit;
    void defaultOffset;
    const user = c.get('user');

    let where = 'WHERE 1=1';
    const params: unknown[] = [];

    if (query.tanggal) { where += ' AND a.tanggal = ?'; params.push(query.tanggal); }
    if (query.sesi_id) { where += ' AND a.sesi_id = ?'; params.push(query.sesi_id); }
    if (query.kelas_id) { where += ' AND a.kelas_id = ?'; params.push(query.kelas_id); }
    if (query.periode_id && query.periode_id !== 'all') {
        const periode = await c.env.DB.prepare(
            'SELECT kelas_id, start_date, target_date FROM kelas_kitab WHERE id = ?'
        ).bind(Number(query.periode_id)).first<{ kelas_id: number; start_date: string | null; target_date: string | null }>();
        if (periode) {
            where += ' AND a.kelas_id = ?';
            params.push(periode.kelas_id);
            if (periode.start_date) { where += ' AND a.tanggal >= ?'; params.push(periode.start_date); }
            if (periode.target_date) { where += ' AND a.tanggal <= ?'; params.push(periode.target_date); }
        }
    }

    // Role-based filtering
    if (user.role === 'santri') {
        const santriData = await c.env.DB.prepare('SELECT id FROM santri WHERE user_id = ?')
            .bind(user.userId).first<{ id: number }>();
        if (!santriData) return paginatedResponse(c, [], page, limit, 0);
        where += ' AND a.santri_id = ?';
        params.push(santriData.id);
    }

    const total = await c.env.DB.prepare(
        `SELECT COUNT(*) as count FROM absensi a JOIN santri s ON a.santri_id = s.id ${where}`
    ).bind(...params).first<{ count: number }>();

    const results = await c.env.DB.prepare(
        `SELECT a.*, s.nama as santri_nama, s.foto as santri_foto, kl.nama_kelas, ses.nama_sesi
     FROM absensi a 
     JOIN santri s ON a.santri_id = s.id 
     JOIN kelas kl ON a.kelas_id = kl.id
     JOIN sesi ses ON a.sesi_id = ses.id
     ${where} ORDER BY a.tanggal DESC, a.created_at DESC LIMIT ? OFFSET ?`
    ).bind(...params, limit, offset).all();

    return paginatedResponse(c, results.results, page, limit, total?.count || 0);
});

// POST /api/absensi - Batch insert
absensi.post('/', authMiddleware, requirePermission('absensi', 'admin', 'guru'), async (c) => {
    const body = await c.req.json();
    const { tanggal, sesi_id, kelas_id, records = [] } = body;

    if (!tanggal || !sesi_id || !kelas_id || records.length === 0) {
        return errorResponse(c, 'Validation Error', 'Tanggal, sessi_id, kelas_id, dan records wajib diisi', 422);
    }

    const statements = records.map((record: any) =>
        c.env.DB.prepare(
            'INSERT OR REPLACE INTO absensi (santri_id, kelas_id, sesi_id, tanggal, status) VALUES (?, ?, ?, ?, ?)'
        ).bind(record.santri_id, kelas_id, sesi_id, tanggal, record.status)
    );

    try {
        await c.env.DB.batch(statements);
        return successResponse(c, { saved: records.length }, `${records.length} absensi berhasil disimpan`, 201);
    } catch (err: any) {
        return errorResponse(c, 'Database Error', err.message);
    }
});

// GET /api/absensi/rekap
absensi.get('/rekap', authMiddleware, requireRole('admin', 'guru', 'santri'), async (c) => {
    const query = c.req.query();
    const bulan = query.bulan; // format: YYYY-MM
    const kelas_id = query.kelas_id;
    const user = c.get('user');

    let where = 'WHERE 1=1';
    const params: unknown[] = [];

    if (bulan) {
        where += ' AND strftime(\'%Y-%m\', a.tanggal) = ?';
        params.push(bulan);
    }
    if (kelas_id) {
        where += ' AND a.kelas_id = ?';
        params.push(kelas_id);
    }

    let santriWhere = "WHERE s.status = 'aktif'";
    if (user.role === 'santri') {
        santriWhere += ' AND s.user_id = ?';
        params.push(user.userId);
    }

    const results = await c.env.DB.prepare(
        `SELECT s.id, s.nama,
     SUM(CASE WHEN a.status = 'hadir' THEN 1 ELSE 0 END) as hadir,
     SUM(CASE WHEN a.status = 'izin' THEN 1 ELSE 0 END) as izin,
     SUM(CASE WHEN a.status = 'sakit' THEN 1 ELSE 0 END) as sakit,
     SUM(CASE WHEN a.status = 'alfa' THEN 1 ELSE 0 END) as alfa,
     SUM(CASE WHEN a.status = 'cuti' THEN 1 ELSE 0 END) as cuti,
     COUNT(a.id) as total
     FROM santri s 
     LEFT JOIN absensi a ON s.id = a.santri_id AND ${where.replace('WHERE 1=1 AND', '1=1 AND').replace('WHERE 1=1', '1=1')}
     ${santriWhere}
     GROUP BY s.id ORDER BY s.nama ASC`
    ).bind(...params).all();

    return successResponse(c, results.results);
});

// GET /api/absensi/rekap-harian - Rekap kehadiran harian per santri x sesi
absensi.get('/rekap-harian', authMiddleware, requireRole('admin', 'guru', 'santri'), async (c) => {
    const query = c.req.query();
    const wibToday = new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().split('T')[0];
    const tanggal = query.tanggal || wibToday;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) {
        return errorResponse(c, 'Validation Error', 'Format tanggal harus YYYY-MM-DD', 422);
    }

    const kelasId = query.kelas_id ? Number(query.kelas_id) : null;
    if (query.kelas_id && (!Number.isInteger(kelasId) || (kelasId as number) <= 0)) {
        return errorResponse(c, 'Validation Error', 'kelas_id tidak valid', 422);
    }

    const user = c.get('user');
    const sesiRes = await c.env.DB.prepare(
        'SELECT id, nama_sesi, jam_mulai, jam_selesai, jadwal_tipe, jadwal_nilai FROM sesi WHERE aktif = 1 ORDER BY urutan ASC, id ASC'
    ).all<{
        id: number;
        nama_sesi: string;
        jam_mulai: string;
        jam_selesai: string;
        jadwal_tipe: string | null;
        jadwal_nilai: string | null;
    }>();

    let kelasJoin = '';
    const santriParams: unknown[] = [];
    if (kelasId) {
        kelasJoin = "JOIN kelas_santri ks ON s.id = ks.santri_id AND ks.kelas_id = ? AND ks.status = 'aktif'";
        santriParams.push(kelasId);
    }

    let santriWhere = "WHERE s.status = 'aktif'";
    if (user.role === 'santri') {
        santriWhere += ' AND s.user_id = ?';
        santriParams.push(user.userId);
    }

    const santriRes = await c.env.DB.prepare(
        `SELECT s.id, s.nama, s.desa, s.daerah
         FROM santri s
         ${kelasJoin}
         ${santriWhere}
         ORDER BY s.nama ASC`
    ).bind(...santriParams).all<{ id: number; nama: string; desa: string | null; daerah: string | null }>();

    const absenConditions = ['a.tanggal = ?'];
    const absenParams: unknown[] = [tanggal];
    if (kelasId) {
        absenConditions.push('a.kelas_id = ?');
        absenParams.push(kelasId);
    }
    if (user.role === 'santri') {
        absenConditions.push('s.user_id = ?');
        absenParams.push(user.userId);
    }

    const absenRes = await c.env.DB.prepare(
        `SELECT a.id, a.santri_id, a.sesi_id, a.status, a.waktu_absen, a.keterangan_waktu, a.menit_terlambat
         FROM absensi a
         JOIN santri s ON a.santri_id = s.id
         WHERE ${absenConditions.join(' AND ')}
         ORDER BY a.id ASC`
    ).bind(...absenParams).all<{
        id: number;
        santri_id: number;
        sesi_id: number;
        status: 'hadir' | 'izin' | 'sakit' | 'alfa' | 'cuti';
        waktu_absen: string | null;
        keterangan_waktu: string | null;
        menit_terlambat: number | null;
    }>();

    const perSesi: Record<number, { hadir: number; izin: number; sakit: number; alfa: number; cuti: number; total: number }> = {};
    for (const sesi of sesiRes.results) {
        perSesi[sesi.id] = { hadir: 0, izin: 0, sakit: 0, alfa: 0, cuti: 0, total: 0 };
    }

    const rowMap = new Map<number, {
        id: number;
        nama: string;
        desa: string | null;
        daerah: string | null;
        hadir: number;
        izin: number;
        sakit: number;
        alfa: number;
        cuti: number;
        total: number;
        by_sesi: Record<number, {
            status: 'hadir' | 'izin' | 'sakit' | 'alfa' | 'cuti';
            waktu_absen: string | null;
            keterangan_waktu: string | null;
            menit_terlambat: number | null;
        }>;
    }>();

    for (const s of santriRes.results) {
        rowMap.set(s.id, {
            id: s.id,
            nama: s.nama,
            desa: s.desa,
            daerah: s.daerah,
            hadir: 0,
            izin: 0,
            sakit: 0,
            alfa: 0,
            cuti: 0,
            total: 0,
            by_sesi: {},
        });
    }

    for (const a of absenRes.results) {
        const entry = rowMap.get(a.santri_id);
        if (!entry) continue;
        entry.by_sesi[a.sesi_id] = {
            status: a.status,
            waktu_absen: a.waktu_absen,
            keterangan_waktu: a.keterangan_waktu ?? null,
            menit_terlambat: a.menit_terlambat ?? null,
        };
    }

    let totalHadir = 0;
    let totalIzin = 0;
    let totalSakit = 0;
    let totalAlfa = 0;
    let totalCuti = 0;
    let totalTerisi = 0;

    for (const entry of rowMap.values()) {
        for (const [sesiIdStr, cell] of Object.entries(entry.by_sesi)) {
            const sid = Number(sesiIdStr);
            if (!perSesi[sid]) {
                perSesi[sid] = { hadir: 0, izin: 0, sakit: 0, alfa: 0, cuti: 0, total: 0 };
            }
            entry.total += 1;
            totalTerisi += 1;
            perSesi[sid].total += 1;
            if (cell.status === 'hadir') { entry.hadir += 1; totalHadir += 1; perSesi[sid].hadir += 1; }
            else if (cell.status === 'izin') { entry.izin += 1; totalIzin += 1; perSesi[sid].izin += 1; }
            else if (cell.status === 'sakit') { entry.sakit += 1; totalSakit += 1; perSesi[sid].sakit += 1; }
            else if (cell.status === 'alfa') { entry.alfa += 1; totalAlfa += 1; perSesi[sid].alfa += 1; }
            else if (cell.status === 'cuti') { entry.cuti += 1; totalCuti += 1; perSesi[sid].cuti += 1; }
        }
    }

    const activeSesiIds = new Set(sesiRes.results.map((s) => s.id));
    const expectedTotal = rowMap.size * activeSesiIds.size;
    const belumDiabsen = Math.max(0, expectedTotal - totalTerisi);

    return successResponse(c, {
        tanggal,
        kelas_id: kelasId,
        sesi: sesiRes.results,
        summary: {
            total_santri: rowMap.size,
            hadir: totalHadir,
            izin: totalIzin,
            sakit: totalSakit,
            alfa: totalAlfa,
            cuti: totalCuti,
            total_terisi: totalTerisi,
            belum_diabsen: belumDiabsen,
            per_sesi: perSesi,
        },
        rows: Array.from(rowMap.values()),
    });
});

// GET /api/absensi/heatmap - Matriks kehadiran santri x sesi & data atensi
absensi.get('/heatmap', authMiddleware, requirePermission('absensi', 'admin', 'guru'), async (c) => {
    const query = c.req.query();
    const bulan = query.bulan;
    const startDate = query.start_date;
    const endDate = query.end_date;
    const kelasId = query.kelas_id ? Number(query.kelas_id) : null;

    const sesiRes = await c.env.DB.prepare(
        'SELECT id, nama_sesi, jam_mulai, jam_selesai FROM sesi WHERE aktif = 1 ORDER BY id ASC'
    ).all<{ id: number; nama_sesi: string; jam_mulai: string; jam_selesai: string }>();

    const joinConditions: string[] = ['s.id = a.santri_id'];
    const joinParams: unknown[] = [];

    if (startDate && endDate) {
        joinConditions.push('a.tanggal >= ? AND a.tanggal <= ?');
        joinParams.push(startDate, endDate);
    } else if (bulan) {
        joinConditions.push("strftime('%Y-%m', a.tanggal) = ?");
        joinParams.push(bulan);
    }

    let kelasJoin = '';
    const params: unknown[] = [];
    if (kelasId) {
        kelasJoin = "JOIN kelas_santri ks ON s.id = ks.santri_id AND ks.kelas_id = ? AND ks.status = 'aktif'";
        params.push(kelasId);
        joinConditions.push('a.kelas_id = ?');
        joinParams.push(kelasId);
    }
    params.push(...joinParams);

    const raw = await c.env.DB.prepare(
        `SELECT s.id, s.nama, a.sesi_id,
            SUM(CASE WHEN a.status = 'hadir' THEN 1 ELSE 0 END) as hadir,
            SUM(CASE WHEN a.status = 'izin' THEN 1 ELSE 0 END) as izin,
            SUM(CASE WHEN a.status = 'sakit' THEN 1 ELSE 0 END) as sakit,
            SUM(CASE WHEN a.status = 'alfa' THEN 1 ELSE 0 END) as alfa,
            SUM(CASE WHEN a.status = 'cuti' THEN 1 ELSE 0 END) as cuti,
            COUNT(a.id) as total
         FROM santri s
         ${kelasJoin}
         LEFT JOIN absensi a ON ${joinConditions.join(' AND ')}
         WHERE s.status = 'aktif'
         GROUP BY s.id, a.sesi_id
         ORDER BY s.nama ASC`
    ).bind(...params).all<{
        id: number;
        nama: string;
        sesi_id: number | null;
        hadir: number;
        izin: number;
        sakit: number;
        alfa: number;
        cuti: number;
        total: number;
    }>();

    const map = new Map<number, {
        id: number;
        nama: string;
        hadir: number;
        izin: number;
        sakit: number;
        alfa: number;
        cuti: number;
        total: number;
        pct: number;
        by_sesi: Record<number, { hadir: number; total: number; pct: number | null }>;
    }>();

    for (const r of raw.results) {
        let entry = map.get(r.id);
        if (!entry) {
            entry = {
                id: r.id,
                nama: r.nama,
                hadir: 0,
                izin: 0,
                sakit: 0,
                alfa: 0,
                cuti: 0,
                total: 0,
                pct: 0,
                by_sesi: {}
            };
            map.set(r.id, entry);
        }
        if (r.sesi_id != null && r.total > 0) {
            const h = Number(r.hadir || 0);
            const t = Number(r.total || 0);
            entry.hadir += h;
            entry.izin += Number(r.izin || 0);
            entry.sakit += Number(r.sakit || 0);
            entry.alfa += Number(r.alfa || 0);
            entry.cuti += Number(r.cuti || 0);
            entry.total += t;
            entry.by_sesi[r.sesi_id] = {
                hadir: h,
                total: t,
                pct: t > 0 ? Math.round((h / t) * 100) : null
            };
        }
    }

    const rows = Array.from(map.values()).map((entry) => ({
        ...entry,
        pct: entry.total > 0 ? Math.round((entry.hadir / entry.total) * 100) : 0
    }));

    return successResponse(c, {
        sesi: sesiRes.results,
        rows
    });
});

// ==================== AUTO RFID TIMING & HOLIDAY HELPERS ====================

export interface SesiTimingRow {
    id: number;
    nama_sesi: string;
    jam_mulai: string;
    jam_selesai: string;
    urutan: number;
    jadwal_tipe?: string | null;
    jadwal_nilai?: string | null;
    absen_mulai?: string | null;
    absen_batas_tepat?: string | null;
}

export const GURU_CHECKOUT_MIN_GAP_MIN = 10;
export const GURU_CHECKOUT_GRACE_MIN = 30;

export function parseHHMM(value: string | null | undefined): number | null {
    if (!value) return null;
    const match = String(value).trim().match(/^(\d{1,2}):(\d{2})/);
    if (!match) return null;
    const h = Number(match[1]);
    const m = Number(match[2]);
    if (h < 0 || h > 23 || m < 0 || m > 59) return null;
    return h * 60 + m;
}

export function normalizeTimeValue(value: string | null | undefined): string | null {
    if (!value) return null;
    const trimmed = String(value).trim();
    const match = trimmed.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
    if (!match) return null;
    const h = Number(match[1]);
    const m = Number(match[2]);
    const s = match[3] !== undefined ? Number(match[3]) : 0;
    if (h < 0 || h > 23 || m < 0 || m > 59 || s < 0 || s > 59) return null;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function computeDurationMinutes(
    startTime: string | null | undefined,
    endTime: string | null | undefined
): number | null {
    const startMin = parseHHMM(startTime);
    const endMin = parseHHMM(endTime);
    if (startMin === null || endMin === null || endMin < startMin) return null;
    return endMin - startMin;
}

export function evaluateCheckoutForSession(
    sesi: Pick<SesiTimingRow, 'jam_selesai'>,
    waktuSelesai: string
): { keterangan_selesai: 'tepat_waktu' | 'lebih_awal'; menit_lebih_awal: number } {
    const jamSelesaiMin = parseHHMM(sesi.jam_selesai);
    const endMin = parseHHMM(waktuSelesai);
    if (jamSelesaiMin !== null && endMin !== null && endMin < jamSelesaiMin) {
        return {
            keterangan_selesai: 'lebih_awal',
            menit_lebih_awal: jamSelesaiMin - endMin,
        };
    }
    return { keterangan_selesai: 'tepat_waktu', menit_lebih_awal: 0 };
}

export function getWibDateParts(now: Date) {
    const wib = new Date(now.getTime() + 7 * 60 * 60 * 1000);
    const isoDate = wib.toISOString().slice(0, 10);
    const hours = wib.getUTCHours();
    const minutes = wib.getUTCMinutes();
    const seconds = wib.getUTCSeconds();
    const waktuAbsen = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    const nowMinutes = hours * 60 + minutes;
    const dayOfWeek = wib.getUTCDay(); // 0=Ahad..6=Sabtu
    const dateOfMonth = wib.getUTCDate();
    const weekOfMonth = Math.ceil(dateOfMonth / 7);
    return { isoDate, waktuAbsen, nowMinutes, dayOfWeek, dateOfMonth, weekOfMonth };
}

export function getSesiWindow(sesi: SesiTimingRow): { startMin: number; onTimeEndMin: number; endMin: number; labelRange: string } | null {
    const jamMulai = parseHHMM(sesi.jam_mulai);
    const jamSelesai = parseHHMM(sesi.jam_selesai);
    if (jamMulai === null || jamSelesai === null) return null;

    const customStart = parseHHMM(sesi.absen_mulai);
    const customEnd = parseHHMM(sesi.absen_batas_tepat);
    if (customStart !== null && customEnd !== null) {
        return {
            startMin: customStart,
            onTimeEndMin: customEnd,
            endMin: jamSelesai,
            labelRange: `${sesi.absen_mulai}–${sesi.absen_batas_tepat}`,
        };
    }

    // Default: 30 menit sebelum jam mulai s.d. 1 menit sebelum jam mulai = hadir; >= jam mulai = terlambat
    const startMin = Math.max(0, jamMulai - 30);
    const hh = String(Math.floor(startMin / 60)).padStart(2, '0');
    const mm = String(startMin % 60).padStart(2, '0');
    return {
        startMin,
        onTimeEndMin: jamMulai - 1,
        endMin: jamSelesai,
        labelRange: `${hh}:${mm}–${sesi.jam_mulai}`,
    };
}

export function evaluateTimingForSession(
    sesi: SesiTimingRow,
    nowMinutes: number
): { keterangan_waktu: 'tepat_waktu' | 'terlambat'; menit_terlambat: number; windowLabel: string } | null {
    const win = getSesiWindow(sesi);
    if (!win) return null;

    if (nowMinutes >= win.startMin && nowMinutes <= win.onTimeEndMin) {
        return { keterangan_waktu: 'tepat_waktu', menit_terlambat: 0, windowLabel: win.labelRange };
    }
    if (nowMinutes > win.onTimeEndMin && nowMinutes <= win.endMin) {
        const refMin = sesi.absen_batas_tepat ? win.onTimeEndMin : (parseHHMM(sesi.jam_mulai) ?? win.onTimeEndMin);
        return {
            keterangan_waktu: 'terlambat',
            menit_terlambat: Math.max(0, nowMinutes - refMin),
            windowLabel: win.labelRange,
        };
    }
    return null;
}

export async function checkSessionHoliday(
    db: Env['DB'],
    isoDate: string,
    dayOfWeek: number,
    weekOfMonth: number,
    sesiId: number
): Promise<{ isHoliday: boolean; reason: string | null }> {
    const khusus = await db.prepare(
        `SELECT keterangan FROM kalender_kegiatan
         WHERE tanggal = ? AND (sesi_id IS NULL OR sesi_id = ?) AND status = 'libur'
         LIMIT 1`
    ).bind(isoDate, sesiId).first<{ keterangan: string | null }>();

    if (khusus) {
        return { isHoliday: true, reason: khusus.keterangan || 'Libur kalender' };
    }

    const rutin = await db.prepare(
        `SELECT keterangan FROM libur_rutin
         WHERE hari = ? AND (minggu_ke = 0 OR minggu_ke = ?) AND (sesi_id IS NULL OR sesi_id = ?) AND status = 'libur'
         LIMIT 1`
    ).bind(dayOfWeek, weekOfMonth, sesiId).first<{ keterangan: string | null }>();

    if (rutin) {
        return { isHoliday: true, reason: rutin.keterangan || 'Libur rutin' };
    }

    return { isHoliday: false, reason: null };
}

export function isSesiScheduledOnParts(sesi: SesiTimingRow, dayOfWeek: number, dateOfMonth: number): boolean {
    const tipe = sesi.jadwal_tipe || 'harian';
    if (tipe === 'harian' || !sesi.jadwal_nilai) return true;
    const nums = String(sesi.jadwal_nilai).split(',').map((s) => Number(s.trim())).filter((n) => !Number.isNaN(n));
    if (nums.length === 0) return true;
    if (tipe === 'mingguan') return nums.includes(dayOfWeek);
    if (tipe === 'bulanan') return nums.includes(dateOfMonth);
    return true;
}

// POST /api/absensi/rfid-auto - Auto-detect guru/santri, sesi, holiday, and tepat waktu/terlambat from global RFID scan
absensi.post('/rfid-auto', authMiddleware, requirePermission('absensi', 'admin', 'guru'), async (c) => {
    const body = await c.req.json().catch(() => ({}));
    const cleanUid = String(body?.rfid_uid || '').trim();
    if (!cleanUid) {
        return errorResponse(c, 'Validation Error', 'RFID UID wajib diisi', 422);
    }

    const candidates = buildRfidCandidates(cleanUid);
    const placeholders = candidates.map(() => '?').join(', ');

    // 1. Cek kartu guru terlebih dahulu (1 alat RFID bisa untuk guru & santri sekaligus)
    const guruMatch = await c.env.DB.prepare(
        `SELECT id, nama, nomor_whatsapp, rfid_uid
         FROM guru
         WHERE TRIM(LOWER(rfid_uid)) IN (${placeholders})
         LIMIT 1`
    ).bind(...candidates).first<{ id: number; nama: string; nomor_whatsapp: string | null; rfid_uid: string | null }>();

    const santri = guruMatch ? null : await c.env.DB.prepare(
        `SELECT id, nama, daerah, desa, profil_lengkap, rfid_uid
         FROM santri
         WHERE TRIM(LOWER(rfid_uid)) IN (${placeholders})
         LIMIT 1`
    ).bind(...candidates).first<any>();

    if (!guruMatch && !santri) {
        return errorResponse(c, 'Not Found', `Kartu RFID "${cleanUid}" belum terdaftar pada guru maupun santri`, 404);
    }

    const personName = guruMatch ? guruMatch.nama : santri.nama;
    const now = new Date();
    const { isoDate, waktuAbsen, nowMinutes, dayOfWeek, dateOfMonth, weekOfMonth } = getWibDateParts(now);

    const sesiRes = await c.env.DB.prepare('SELECT * FROM sesi WHERE aktif = 1 ORDER BY urutan ASC')
        .all<SesiTimingRow>();
    const activeSessions = (sesiRes.results || []).filter((s) => isSesiScheduledOnParts(s, dayOfWeek, dateOfMonth));

    let matchedSesi: SesiTimingRow | null = null;
    let timing: ReturnType<typeof evaluateTimingForSession> = null;
    for (const s of activeSessions) {
        const res = evaluateTimingForSession(s, nowMinutes);
        if (res) {
            matchedSesi = s;
            timing = res;
            break;
        }
    }

    const completeGuruCheckout = async (
        targetSesi: SesiTimingRow,
        existingRow: {
            id: number;
            waktu_absen: string | null;
            sesuai_jadwal: number;
        }
    ) => {
        const startMin = parseHHMM(existingRow.waktu_absen);
        if (startMin !== null) {
            const elapsed = nowMinutes - startMin;
            if (elapsed >= 0 && elapsed < GURU_CHECKOUT_MIN_GAP_MIN) {
                const waitMin = GURU_CHECKOUT_MIN_GAP_MIN - elapsed;
                return successResponse(c, {
                    recorded: false,
                    already_recorded: true,
                    reason: 'too_soon_checkout',
                    tipe: 'guru',
                    guru: guruMatch,
                    sesi: { id: targetSesi.id, nama_sesi: targetSesi.nama_sesi },
                    waktu_absen: existingRow.waktu_absen,
                    menit_tunggu: waitMin,
                    sesuai_jadwal: Boolean(existingRow.sesuai_jadwal),
                    tanggal: isoDate,
                }, `${personName} (Guru) baru tercatat hadir (${existingRow.waktu_absen || '-'}). Tunggu ${waitMin} menit untuk absen selesai`);
            }
        }

        const durasiMenit = computeDurationMinutes(existingRow.waktu_absen, waktuAbsen);
        const checkoutEval = evaluateCheckoutForSession(targetSesi, waktuAbsen);

        await c.env.DB.prepare(
            `UPDATE absensi_guru
             SET waktu_selesai = ?, durasi_menit = ?, keterangan_selesai = ?, menit_lebih_awal = ?
             WHERE id = ?`
        ).bind(
            waktuAbsen,
            durasiMenit,
            checkoutEval.keterangan_selesai,
            checkoutEval.menit_lebih_awal,
            existingRow.id
        ).run();

        const isEarly = checkoutEval.keterangan_selesai === 'lebih_awal';
        const badalTag = existingRow.sesuai_jadwal ? '' : ' (Pengganti)';
        const earlyTag = isEarly && checkoutEval.menit_lebih_awal > 0 ? ` (Lebih awal ${checkoutEval.menit_lebih_awal} mnt)` : '';
        const message = `${personName} (Guru) tercatat Selesai${earlyTag}${badalTag} — Sesi ${targetSesi.nama_sesi}`;

        return successResponse(c, {
            recorded: true,
            already_recorded: false,
            action: 'selesai',
            tipe: 'guru',
            guru: guruMatch,
            sesi: { id: targetSesi.id, nama_sesi: targetSesi.nama_sesi },
            status: 'hadir',
            waktu_absen: existingRow.waktu_absen,
            waktu_selesai: waktuAbsen,
            durasi_menit: durasiMenit,
            keterangan_selesai: checkoutEval.keterangan_selesai,
            menit_lebih_awal: checkoutEval.menit_lebih_awal,
            sesuai_jadwal: Boolean(existingRow.sesuai_jadwal),
            tanggal: isoDate,
        }, message);
    };

    if (!matchedSesi || !timing) {
        // Toleransi tap selesai guru hingga GURU_CHECKOUT_GRACE_MIN menit setelah jam_selesai
        if (guruMatch) {
            const graceSessions = activeSessions
                .filter((s) => {
                    const jamSelesaiMin = parseHHMM(s.jam_selesai);
                    return jamSelesaiMin !== null && nowMinutes > jamSelesaiMin && nowMinutes <= jamSelesaiMin + GURU_CHECKOUT_GRACE_MIN;
                })
                .sort((a, b) => (parseHHMM(b.jam_selesai) ?? 0) - (parseHHMM(a.jam_selesai) ?? 0));

            for (const gs of graceSessions) {
                const openRow = await c.env.DB.prepare(
                    `SELECT id, waktu_absen, sesuai_jadwal
                     FROM absensi_guru
                     WHERE guru_id = ? AND sesi_id = ? AND tanggal = ? AND status = 'hadir' AND waktu_selesai IS NULL
                     LIMIT 1`
                ).bind(guruMatch.id, gs.id, isoDate).first<{
                    id: number;
                    waktu_absen: string | null;
                    sesuai_jadwal: number;
                }>();
                if (openRow) {
                    return completeGuruCheckout(gs, openRow);
                }
            }
        }

        const nextSesi = activeSessions.find((s) => {
            const win = getSesiWindow(s);
            return win !== null && win.startMin > nowMinutes;
        }) || null;
        const nextWin = nextSesi ? getSesiWindow(nextSesi) : null;
        return successResponse(c, {
            recorded: false,
            reason: 'outside_window',
            tipe: guruMatch ? 'guru' : 'santri',
            guru: guruMatch || undefined,
            santri: santri || undefined,
            waktu_absen: waktuAbsen,
            next_sesi: nextSesi ? { id: nextSesi.id, nama_sesi: nextSesi.nama_sesi, absen_mulai: nextWin?.labelRange || nextSesi.jam_mulai } : null,
        }, nextSesi && nextWin
            ? `Di luar jam absensi. Sesi berikutnya: ${nextSesi.nama_sesi} (${nextWin.labelRange} WIB)`
            : 'Di luar jam sesi pengajian hari ini');
    }

    const holiday = await checkSessionHoliday(c.env.DB, isoDate, dayOfWeek, weekOfMonth, matchedSesi.id);
    if (holiday.isHoliday) {
        return successResponse(c, {
            recorded: false,
            reason: 'holiday',
            tipe: guruMatch ? 'guru' : 'santri',
            guru: guruMatch || undefined,
            santri: santri || undefined,
            sesi: { id: matchedSesi.id, nama_sesi: matchedSesi.nama_sesi },
            keterangan_libur: holiday.reason,
            waktu_absen: waktuAbsen,
        }, `Sesi ${matchedSesi.nama_sesi} sedang libur (${holiday.reason})`);
    }

    // Cabang khusus GURU
    if (guruMatch) {
        const existingGuru = await c.env.DB.prepare(
            `SELECT id, status, waktu_absen, waktu_selesai, durasi_menit, keterangan_waktu, menit_terlambat, keterangan_selesai, menit_lebih_awal, sesuai_jadwal
             FROM absensi_guru
             WHERE guru_id = ? AND sesi_id = ? AND tanggal = ?
             LIMIT 1`
        ).bind(guruMatch.id, matchedSesi.id, isoDate).first<{
            id: number;
            status: string;
            waktu_absen: string | null;
            waktu_selesai: string | null;
            durasi_menit: number | null;
            keterangan_waktu: string | null;
            menit_terlambat: number | null;
            keterangan_selesai: string | null;
            menit_lebih_awal: number | null;
            sesuai_jadwal: number;
        }>();

        if (existingGuru) {
            if (existingGuru.status === 'hadir' && !existingGuru.waktu_selesai) {
                return completeGuruCheckout(matchedSesi, existingGuru);
            }

            if (existingGuru.status === 'hadir' && existingGuru.waktu_selesai) {
                return successResponse(c, {
                    recorded: false,
                    already_recorded: true,
                    reason: 'already_completed',
                    tipe: 'guru',
                    guru: guruMatch,
                    sesi: { id: matchedSesi.id, nama_sesi: matchedSesi.nama_sesi },
                    status: existingGuru.status,
                    waktu_absen: existingGuru.waktu_absen,
                    waktu_selesai: existingGuru.waktu_selesai,
                    durasi_menit: existingGuru.durasi_menit,
                    keterangan_selesai: existingGuru.keterangan_selesai,
                    menit_lebih_awal: existingGuru.menit_lebih_awal,
                    sesuai_jadwal: Boolean(existingGuru.sesuai_jadwal),
                    tanggal: isoDate,
                }, `${personName} (Guru) sudah hadir (${existingGuru.waktu_absen || '-'}) & selesai (${existingGuru.waktu_selesai}) di sesi ${matchedSesi.nama_sesi}`);
            }

            return successResponse(c, {
                recorded: false,
                already_recorded: true,
                reason: 'already_recorded',
                tipe: 'guru',
                guru: guruMatch,
                sesi: { id: matchedSesi.id, nama_sesi: matchedSesi.nama_sesi },
                status: existingGuru.status,
                keterangan_waktu: existingGuru.keterangan_waktu,
                menit_terlambat: existingGuru.menit_terlambat,
                sesuai_jadwal: Boolean(existingGuru.sesuai_jadwal),
                waktu_absen: existingGuru.waktu_absen,
                tanggal: isoDate,
            }, `${personName} (Guru) sudah tercatat ${existingGuru.status} di sesi ${matchedSesi.nama_sesi}`);
        }

        const jadwalRow = await c.env.DB.prepare(
            `SELECT id FROM jadwal_mengajar WHERE guru_id = ? AND tanggal = ? AND sesi_id = ? LIMIT 1`
        ).bind(guruMatch.id, isoDate, matchedSesi.id).first<{ id: number }>();

        const sesuaiJadwal = jadwalRow ? 1 : 0;
        const catatan = sesuaiJadwal ? null : 'Pengganti / di luar jadwal';

        await c.env.DB.prepare(
            `INSERT INTO absensi_guru (guru_id, sesi_id, tanggal, status, waktu_absen, keterangan_waktu, menit_terlambat, sesuai_jadwal, catatan)
             VALUES (?, ?, ?, 'hadir', ?, ?, ?, ?, ?)`
        ).bind(
            guruMatch.id,
            matchedSesi.id,
            isoDate,
            waktuAbsen,
            timing.keterangan_waktu,
            timing.menit_terlambat,
            sesuaiJadwal,
            catatan
        ).run();

        const isLate = timing.keterangan_waktu === 'terlambat';
        const badalTag = sesuaiJadwal ? '' : ' (Pengganti)';
        const message = isLate
            ? `${personName} (Guru) tercatat Terlambat${timing.menit_terlambat > 0 ? ` (${timing.menit_terlambat} mnt)` : ''}${badalTag} — Sesi ${matchedSesi.nama_sesi}`
            : `${personName} (Guru) tercatat Hadir${badalTag} — Sesi ${matchedSesi.nama_sesi}`;

        return successResponse(c, {
            recorded: true,
            already_recorded: false,
            action: 'hadir',
            tipe: 'guru',
            guru: guruMatch,
            sesi: { id: matchedSesi.id, nama_sesi: matchedSesi.nama_sesi },
            status: 'hadir',
            keterangan_waktu: timing.keterangan_waktu,
            menit_terlambat: timing.menit_terlambat,
            sesuai_jadwal: Boolean(sesuaiJadwal),
            waktu_absen: waktuAbsen,
            tanggal: isoDate,
        }, message);
    }

    const kelasRes = await c.env.DB.prepare(
        `SELECT DISTINCT ks.kelas_id, k.nama_kelas
         FROM kelas_santri ks
         JOIN kelas k ON ks.kelas_id = k.id
         WHERE ks.santri_id = ? AND ks.status = 'aktif'`
    ).bind(santri.id).all<{ kelas_id: number; nama_kelas: string }>();

    const activeKelas = kelasRes.results || [];
    if (activeKelas.length === 0) {
        return successResponse(c, {
            recorded: false,
            reason: 'no_class',
            tipe: 'santri',
            santri,
            sesi: { id: matchedSesi.id, nama_sesi: matchedSesi.nama_sesi },
        }, `${santri.nama} belum terdaftar di kelas aktif`);
    }

    let insertedCount = 0;
    let existingRecord: { status: string; waktu_absen: string | null; keterangan_waktu: string | null; menit_terlambat: number | null } | null = null;

    for (const kl of activeKelas) {
        const existing = await c.env.DB.prepare(
            'SELECT status, waktu_absen, keterangan_waktu, menit_terlambat FROM absensi WHERE santri_id = ? AND kelas_id = ? AND sesi_id = ? AND tanggal = ? LIMIT 1'
        ).bind(santri.id, kl.kelas_id, matchedSesi.id, isoDate).first<{
            status: string;
            waktu_absen: string | null;
            keterangan_waktu: string | null;
            menit_terlambat: number | null;
        }>();

        if (existing) {
            existingRecord = existing;
            continue;
        }

        await c.env.DB.prepare(
            'INSERT INTO absensi (santri_id, kelas_id, sesi_id, tanggal, status, waktu_absen, keterangan_waktu, menit_terlambat) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        ).bind(
            santri.id,
            kl.kelas_id,
            matchedSesi.id,
            isoDate,
            'hadir',
            waktuAbsen,
            timing.keterangan_waktu,
            timing.menit_terlambat
        ).run();
        insertedCount += 1;
    }

    if (insertedCount === 0 && existingRecord) {
        const ketText = existingRecord.keterangan_waktu === 'terlambat'
            ? `terlambat${existingRecord.menit_terlambat ? ` ${existingRecord.menit_terlambat} mnt` : ''}`
            : existingRecord.status;
        return successResponse(c, {
            recorded: false,
            already_recorded: true,
            reason: 'already_recorded',
            tipe: 'santri',
            santri,
            sesi: { id: matchedSesi.id, nama_sesi: matchedSesi.nama_sesi },
            status: existingRecord.status,
            keterangan_waktu: existingRecord.keterangan_waktu,
            menit_terlambat: existingRecord.menit_terlambat,
            waktu_absen: existingRecord.waktu_absen,
            tanggal: isoDate,
        }, `${santri.nama} sudah tercatat ${ketText} di sesi ${matchedSesi.nama_sesi} (${existingRecord.waktu_absen || '-'})`);
    }

    const activeIzin = await c.env.DB.prepare(
        `SELECT id, tujuan FROM perizinan_keluar WHERE santri_id = ? AND status = 'keluar' ORDER BY id DESC LIMIT 1`
    ).bind(santri.id).first<{ id: number; tujuan: string }>();

    const isLate = timing.keterangan_waktu === 'terlambat';
    const message = isLate
        ? `${santri.nama} tercatat Terlambat${timing.menit_terlambat > 0 ? ` (${timing.menit_terlambat} mnt)` : ''} — Sesi ${matchedSesi.nama_sesi}`
        : `${santri.nama} tercatat Hadir — Sesi ${matchedSesi.nama_sesi}`;

    return successResponse(c, {
        recorded: true,
        already_recorded: false,
        tipe: 'santri',
        santri,
        sesi: { id: matchedSesi.id, nama_sesi: matchedSesi.nama_sesi },
        kelas: activeKelas.map((k) => k.nama_kelas),
        status: 'hadir',
        keterangan_waktu: timing.keterangan_waktu,
        menit_terlambat: timing.menit_terlambat,
        waktu_absen: waktuAbsen,
        tanggal: isoDate,
        warning_izin_keluar: activeIzin ? `Santri tercatat sedang izin keluar (${activeIzin.tujuan})` : null,
    }, message);
});

// POST /api/absensi/rfid-tap - Record attendance via RFID card UID
absensi.post('/rfid-tap', authMiddleware, requirePermission('absensi', 'admin', 'guru'), async (c) => {
    const { rfid_uid, kelas_id, sesi_id, tanggal, status = 'hadir' } = await c.req.json();
    const cleanUid = String(rfid_uid || '').trim();

    if (!cleanUid || !kelas_id || !sesi_id || !tanggal) {
        return errorResponse(c, 'Validation Error', 'RFID UID, kelas, sesi, dan tanggal wajib diisi', 422);
    }

    const candidates = buildRfidCandidates(cleanUid);
    const placeholders = candidates.map(() => '?').join(', ');
    const santri = await c.env.DB.prepare(
        `SELECT id, nama, daerah, desa, profil_lengkap, rfid_uid FROM santri WHERE TRIM(LOWER(rfid_uid)) IN (${placeholders}) LIMIT 1`
    ).bind(...candidates).first<any>();

    if (!santri) {
        return errorResponse(c, 'Not Found', `Kartu RFID "${cleanUid}" belum terdaftar pada santri`, 404);
    }

    const existing = await c.env.DB.prepare(
        'SELECT id, status, waktu_absen, keterangan_waktu, menit_terlambat FROM absensi WHERE santri_id = ? AND kelas_id = ? AND sesi_id = ? AND tanggal = ? LIMIT 1'
    ).bind(santri.id, Number(kelas_id), Number(sesi_id), tanggal).first<{ id: number; status: string; waktu_absen: string | null; keterangan_waktu: string | null; menit_terlambat: number | null }>();

    if (existing) {
        return successResponse(c, {
            santri,
            status: existing.status,
            keterangan_waktu: existing.keterangan_waktu,
            menit_terlambat: existing.menit_terlambat,
            tanggal,
            waktu_absen: existing.waktu_absen,
            sesi_id: Number(sesi_id),
            kelas_id: Number(kelas_id),
            already_recorded: true
        }, `${santri.nama} sudah tercatat absen (${existing.status}) pada pukul ${existing.waktu_absen || '-'}`);
    }

    const now = new Date();
    const { isoDate, waktuAbsen, nowMinutes } = getWibDateParts(now);

    let keteranganWaktu: 'tepat_waktu' | 'terlambat' | null = null;
    let menitTerlambat: number | null = null;

    if (status === 'hadir' && tanggal === isoDate) {
        const sesiRow = await c.env.DB.prepare('SELECT * FROM sesi WHERE id = ? LIMIT 1')
            .bind(Number(sesi_id)).first<SesiTimingRow>();
        if (sesiRow) {
            const evaluated = evaluateTimingForSession(sesiRow, nowMinutes);
            if (evaluated) {
                keteranganWaktu = evaluated.keterangan_waktu;
                menitTerlambat = evaluated.menit_terlambat;
            }
        }
    }

    await c.env.DB.prepare(
        'INSERT INTO absensi (santri_id, kelas_id, sesi_id, tanggal, status, waktu_absen, keterangan_waktu, menit_terlambat) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).bind(santri.id, Number(kelas_id), Number(sesi_id), tanggal, status, waktuAbsen, keteranganWaktu, menitTerlambat).run();

    const greeting = keteranganWaktu === 'terlambat'
        ? `${santri.nama} tercatat Terlambat${menitTerlambat ? ` (${menitTerlambat} mnt)` : ''}`
        : `Selamat Datang, ${santri.nama}`;

    return successResponse(c, {
        santri,
        status,
        keterangan_waktu: keteranganWaktu,
        menit_terlambat: menitTerlambat,
        tanggal,
        waktu_absen: waktuAbsen,
        sesi_id: Number(sesi_id),
        kelas_id: Number(kelas_id),
        already_recorded: false,
        tapped_at: now.toISOString()
    }, greeting);
});

// POST /api/absensi/pair-rfid - Quick pair RFID UID to a santri
absensi.post('/pair-rfid', authMiddleware, requirePermission('absensi', 'admin', 'guru'), async (c) => {
    const { santri_id, rfid_uid } = await c.req.json();
    const cleanUid = String(rfid_uid || '').trim();
    if (!santri_id || !cleanUid) {
        return errorResponse(c, 'Validation Error', 'santri_id dan rfid_uid wajib diisi', 422);
    }

    const candidates = buildRfidCandidates(cleanUid);
    const placeholders = candidates.map(() => '?').join(', ');
    const conflict = await c.env.DB.prepare(
        `SELECT id, nama FROM santri WHERE TRIM(LOWER(rfid_uid)) IN (${placeholders}) AND id != ? LIMIT 1`
    ).bind(...candidates, Number(santri_id)).first<{ id: number; nama: string }>();
    if (conflict) {
        return errorResponse(c, 'Conflict', `Kartu RFID sudah dipakai oleh santri ${conflict.nama}`, 409);
    }

    const guruConflict = await c.env.DB.prepare(
        `SELECT id, nama FROM guru WHERE TRIM(LOWER(rfid_uid)) IN (${placeholders}) LIMIT 1`
    ).bind(...candidates).first<{ id: number; nama: string }>();
    if (guruConflict) {
        return errorResponse(c, 'Conflict', `Kartu RFID sudah dipakai oleh guru ${guruConflict.nama}`, 409);
    }

    await c.env.DB.prepare('UPDATE santri SET rfid_uid = ?, updated_at = datetime("now") WHERE id = ?')
        .bind(cleanUid, Number(santri_id)).run();

    return successResponse(c, { santri_id: Number(santri_id), rfid_uid: cleanUid }, 'Kartu RFID berhasil dipasangkan');
});

// GET /api/absensi/izin - Daftar izin/cuti terjadwal
absensi.get('/izin', authMiddleware, requirePermission('absensi', 'admin', 'guru'), async (c) => {
    const { tanggal, santri_id } = c.req.query();
    let where = 'WHERE 1=1';
    const params: unknown[] = [];

    if (tanggal) {
        where += ' AND i.tanggal_mulai <= ? AND i.tanggal_selesai >= ?';
        params.push(tanggal, tanggal);
    }
    if (santri_id) {
        where += ' AND i.santri_id = ?';
        params.push(Number(santri_id));
    }

    const res = await c.env.DB.prepare(
        `SELECT i.*, s.nama as santri_nama, u.name as created_by_name
         FROM izin_santri i
         JOIN santri s ON i.santri_id = s.id
         LEFT JOIN users u ON i.created_by = u.id
         ${where}
         ORDER BY i.tanggal_mulai DESC, i.id DESC
         LIMIT 200`
    ).bind(...params).all();

    return successResponse(c, res.results);
});

// POST /api/absensi/izin - Tambah izin/cuti terjadwal
absensi.post('/izin', authMiddleware, requirePermission('absensi', 'admin', 'guru'), async (c) => {
    const user = c.get('user');
    const { santri_id, jenis, tanggal_mulai, tanggal_selesai, keterangan = '' } = await c.req.json();

    if (!santri_id || !['izin', 'cuti'].includes(jenis) || !tanggal_mulai || !tanggal_selesai) {
        return errorResponse(c, 'Validation Error', 'santri_id, jenis (izin/cuti), tanggal_mulai, dan tanggal_selesai wajib diisi', 422);
    }
    if (tanggal_mulai > tanggal_selesai) {
        return errorResponse(c, 'Validation Error', 'tanggal_mulai tidak boleh lebih besar dari tanggal_selesai', 422);
    }

    const info = await c.env.DB.prepare(
        'INSERT INTO izin_santri (santri_id, jenis, tanggal_mulai, tanggal_selesai, keterangan, created_by) VALUES (?, ?, ?, ?, ?, ?)'
    ).bind(Number(santri_id), jenis, tanggal_mulai, tanggal_selesai, String(keterangan).trim(), user.userId).run();

    return successResponse(c, { id: info.meta.last_row_id }, 'Izin/cuti terjadwal berhasil ditambahkan', 201);
});

// DELETE /api/absensi/izin/:id - Hapus izin/cuti terjadwal
absensi.delete('/izin/:id', authMiddleware, requirePermission('absensi', 'admin', 'guru'), async (c) => {
    const id = Number(c.req.param('id'));
    await c.env.DB.prepare('DELETE FROM izin_santri WHERE id = ?').bind(id).run();
    return successResponse(c, { id }, 'Izin/cuti berhasil dihapus');
});

// GET /api/absensi/koreksi - Daftar pengajuan koreksi absensi
absensi.get('/koreksi', authMiddleware, requirePermission('absensi', 'admin', 'guru'), async (c) => {
    const { status_approval } = c.req.query();
    let where = 'WHERE 1=1';
    const params: unknown[] = [];

    if (status_approval) {
        where += ' AND k.status_approval = ?';
        params.push(status_approval);
    }

    const res = await c.env.DB.prepare(
        `SELECT k.*, s.nama as santri_nama, kl.nama_kelas, ses.nama_sesi,
                u1.name as diajukan_oleh_nama, u2.name as reviewed_by_nama
         FROM koreksi_absensi k
         JOIN santri s ON k.santri_id = s.id
         JOIN kelas kl ON k.kelas_id = kl.id
         JOIN sesi ses ON k.sesi_id = ses.id
         LEFT JOIN users u1 ON k.diajukan_oleh = u1.id
         LEFT JOIN users u2 ON k.reviewed_by = u2.id
         ${where}
         ORDER BY CASE WHEN k.status_approval = 'pending' THEN 0 ELSE 1 END, k.created_at DESC
         LIMIT 200`
    ).bind(...params).all();

    return successResponse(c, res.results);
});

// POST /api/absensi/koreksi - Ajukan koreksi status absensi
absensi.post('/koreksi', authMiddleware, requirePermission('absensi', 'admin', 'guru'), async (c) => {
    const user = c.get('user');
    const { santri_id, kelas_id, sesi_id, tanggal, status_lama, status_baru, alasan } = await c.req.json();
    const valid = ['hadir', 'izin', 'sakit', 'alfa', 'cuti'];

    if (!santri_id || !kelas_id || !sesi_id || !tanggal || !valid.includes(status_lama) || !valid.includes(status_baru) || !String(alasan || '').trim()) {
        return errorResponse(c, 'Validation Error', 'Semua field koreksi absensi dan alasan wajib diisi', 422);
    }

    const info = await c.env.DB.prepare(
        `INSERT INTO koreksi_absensi (santri_id, kelas_id, sesi_id, tanggal, status_lama, status_baru, alasan, diajukan_oleh)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(Number(santri_id), Number(kelas_id), Number(sesi_id), tanggal, status_lama, status_baru, String(alasan).trim(), user.userId).run();

    return successResponse(c, { id: info.meta.last_row_id }, 'Pengajuan koreksi absensi berhasil dikirim', 201);
});

// PUT /api/absensi/koreksi/:id - Setujui atau tolak koreksi absensi (Admin)
absensi.put('/koreksi/:id', authMiddleware, requirePermission('absensi', 'admin'), async (c) => {
    const id = Number(c.req.param('id'));
    const user = c.get('user');
    const { action } = await c.req.json();

    if (!['disetujui', 'ditolak'].includes(action)) {
        return errorResponse(c, 'Validation Error', 'Action harus disetujui atau ditolak', 422);
    }

    const row = await c.env.DB.prepare('SELECT * FROM koreksi_absensi WHERE id = ?').bind(id).first<any>();
    if (!row) return errorResponse(c, 'Not Found', 'Pengajuan koreksi tidak ditemukan', 404);
    if (row.status_approval !== 'pending') {
        return errorResponse(c, 'Conflict', 'Pengajuan koreksi sudah diproses sebelumnya', 409);
    }

    const stmts = [
        c.env.DB.prepare(
            "UPDATE koreksi_absensi SET status_approval = ?, reviewed_by = ?, reviewed_at = datetime('now') WHERE id = ?"
        ).bind(action, user.userId, id)
    ];

    if (action === 'disetujui') {
        stmts.push(
            c.env.DB.prepare(
                'INSERT OR REPLACE INTO absensi (santri_id, kelas_id, sesi_id, tanggal, status) VALUES (?, ?, ?, ?, ?)'
            ).bind(row.santri_id, row.kelas_id, row.sesi_id, row.tanggal, row.status_baru)
        );
    }

    await c.env.DB.batch(stmts);
    return successResponse(c, { id, status_approval: action }, `Koreksi absensi ${action}`);
});

// GET /api/absensi/my-scopes - Cakupan PJ Absen / Wali Gedung milik user aktif
absensi.get('/my-scopes', authMiddleware, requirePermission('absensi', 'admin', 'guru'), async (c) => {
    const user = c.get('user');
    const res = await c.env.DB.prepare(
        `SELECT sc.*, kl.nama_kelas, kl.gedung as kelas_gedung, ses.nama_sesi
         FROM user_scopes sc
         LEFT JOIN kelas kl ON sc.kelas_id = kl.id
         LEFT JOIN sesi ses ON sc.sesi_id = ses.id
         WHERE sc.user_id = ?
         ORDER BY sc.id ASC`
    ).bind(user.userId).all();
    return successResponse(c, res.results);
});

// GET /api/absensi/scopes - Daftar seluruh penugasan PJ Absen / Wali Gedung (Admin)
absensi.get('/scopes', authMiddleware, requirePermission('absensi', 'admin'), async (c) => {
    const [scopesRes, usersRes] = await Promise.all([
        c.env.DB.prepare(
            `SELECT sc.*, u.name as user_name, u.email as user_email, kl.nama_kelas, ses.nama_sesi
             FROM user_scopes sc
             JOIN users u ON sc.user_id = u.id
             LEFT JOIN kelas kl ON sc.kelas_id = kl.id
             LEFT JOIN sesi ses ON sc.sesi_id = ses.id
             ORDER BY sc.id DESC`
        ).all(),
        c.env.DB.prepare(
            "SELECT id, name, email, role FROM users WHERE role IN ('guru', 'admin') AND status = 'active' ORDER BY name ASC"
        ).all()
    ]);
    return successResponse(c, { scopes: scopesRes.results, staff: usersRes.results });
});

// POST /api/absensi/scopes - Tambah penugasan PJ Absen / Wali Gedung (Admin)
absensi.post('/scopes', authMiddleware, requireRole('admin'), async (c) => {
    const { user_id, scope_type, kelas_id = null, gedung = null, sesi_id = null } = await c.req.json();
    if (!user_id || !['pj_absen', 'wali_gedung'].includes(scope_type)) {
        return errorResponse(c, 'Validation Error', 'user_id dan scope_type (pj_absen / wali_gedung) wajib diisi', 422);
    }
    const info = await c.env.DB.prepare(
        'INSERT INTO user_scopes (user_id, scope_type, kelas_id, gedung, sesi_id) VALUES (?, ?, ?, ?, ?)'
    ).bind(
        Number(user_id),
        scope_type,
        kelas_id ? Number(kelas_id) : null,
        gedung ? String(gedung).trim() : null,
        sesi_id ? Number(sesi_id) : null
    ).run();
    return successResponse(c, { id: info.meta.last_row_id }, 'Penugasan cakupan berhasil disimpan', 201);
});

// DELETE /api/absensi/scopes/:id - Hapus penugasan cakupan (Admin)
absensi.delete('/scopes/:id', authMiddleware, requireRole('admin'), async (c) => {
    const id = Number(c.req.param('id'));
    await c.env.DB.prepare('DELETE FROM user_scopes WHERE id = ?').bind(id).run();
    return successResponse(c, { id }, 'Penugasan cakupan dihapus');
});

// GET /api/absensi/kode-ortu - Daftar kode akses orang tua per santri (Admin)
absensi.get('/kode-ortu', authMiddleware, requirePermission('absensi', 'admin'), async (c) => {
    const res = await c.env.DB.prepare(
        "SELECT id, nama, wali, kode_akses FROM santri WHERE status = 'aktif' ORDER BY nama ASC"
    ).all();
    return successResponse(c, res.results);
});

// POST /api/absensi/generate-kode-ortu - Generate kode akses untuk santri aktif yang belum punya (Admin)
absensi.post('/generate-kode-ortu', authMiddleware, requireRole('admin'), async (c) => {
    const missing = await c.env.DB.prepare(
        "SELECT id FROM santri WHERE status = 'aktif' AND (kode_akses IS NULL OR TRIM(kode_akses) = '')"
    ).all<{ id: number }>();

    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const makeCode = () => {
        let out = 'ALB-';
        for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
        return out;
    };

    if (missing.results.length > 0) {
        const stmts = missing.results.map((s) =>
            c.env.DB.prepare('UPDATE santri SET kode_akses = ? WHERE id = ?').bind(makeCode(), s.id)
        );
        await c.env.DB.batch(stmts);
    }

    const all = await c.env.DB.prepare(
        "SELECT id, nama, wali, kode_akses FROM santri WHERE status = 'aktif' ORDER BY nama ASC"
    ).all();
    return successResponse(c, { generated: missing.results.length, list: all.results }, `${missing.results.length} kode akses baru dibuat`);
});

export default absensi;
