import { Hono } from 'hono';
import type { Env } from '../types/env.d';
import { authMiddleware, requireRole } from '../middleware/auth.middleware';
import { successResponse, errorResponse, paginatedResponse, getPagination } from '../utils/response';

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
absensi.post('/', authMiddleware, requireRole('admin', 'guru'), async (c) => {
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
absensi.get('/rekap', authMiddleware, requireRole('admin', 'guru'), async (c) => {
    const query = c.req.query();
    const bulan = query.bulan; // format: YYYY-MM
    const kelas_id = query.kelas_id;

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

    const results = await c.env.DB.prepare(
        `SELECT s.id, s.nama,
     SUM(CASE WHEN a.status = 'hadir' THEN 1 ELSE 0 END) as hadir,
     SUM(CASE WHEN a.status = 'izin' THEN 1 ELSE 0 END) as izin,
     SUM(CASE WHEN a.status = 'sakit' THEN 1 ELSE 0 END) as sakit,
     SUM(CASE WHEN a.status = 'alfa' THEN 1 ELSE 0 END) as alfa,
     COUNT(a.id) as total
     FROM santri s 
     LEFT JOIN absensi a ON s.id = a.santri_id AND ${where.replace('WHERE 1=1 AND', '1=1 AND').replace('WHERE 1=1', '1=1')}
     WHERE s.status = 'aktif'
     GROUP BY s.id ORDER BY s.nama ASC`
    ).bind(...params).all();

    return successResponse(c, results.results);
});

// GET /api/absensi/heatmap - Matriks kehadiran santri x sesi & data atensi
absensi.get('/heatmap', authMiddleware, requireRole('admin', 'guru'), async (c) => {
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
        total: number;
    }>();

    const map = new Map<number, {
        id: number;
        nama: string;
        hadir: number;
        izin: number;
        sakit: number;
        alfa: number;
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

// POST /api/absensi/rfid-tap - Record attendance via RFID card UID
absensi.post('/rfid-tap', authMiddleware, requireRole('admin', 'guru'), async (c) => {
    const { rfid_uid, kelas_id, sesi_id, tanggal, status = 'hadir' } = await c.req.json();
    const cleanUid = String(rfid_uid || '').trim();

    if (!cleanUid || !kelas_id || !sesi_id || !tanggal) {
        return errorResponse(c, 'Validation Error', 'RFID UID, kelas, sesi, dan tanggal wajib diisi', 422);
    }

    const santri = await c.env.DB.prepare(
        'SELECT id, nama, daerah, desa, profil_lengkap, rfid_uid FROM santri WHERE TRIM(LOWER(rfid_uid)) = TRIM(LOWER(?))'
    ).bind(cleanUid).first<any>();

    if (!santri) {
        return errorResponse(c, 'Not Found', `Kartu RFID "${cleanUid}" belum terdaftar pada santri`, 404);
    }

    const now = new Date();
    const waktuAbsen = now.toLocaleTimeString('id-ID', {
        timeZone: 'Asia/Jakarta',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
    }).replace(/\./g, ':');

    await c.env.DB.prepare(
        'INSERT OR REPLACE INTO absensi (santri_id, kelas_id, sesi_id, tanggal, status, waktu_absen) VALUES (?, ?, ?, ?, ?, ?)'
    ).bind(santri.id, Number(kelas_id), Number(sesi_id), tanggal, status, waktuAbsen).run();

    return successResponse(c, {
        santri,
        status,
        tanggal,
        waktu_absen: waktuAbsen,
        sesi_id: Number(sesi_id),
        kelas_id: Number(kelas_id),
        tapped_at: now.toISOString()
    }, `Selamat Datang, ${santri.nama}`);
});

// POST /api/absensi/pair-rfid - Quick pair RFID UID to a santri
absensi.post('/pair-rfid', authMiddleware, requireRole('admin', 'guru'), async (c) => {
    const { santri_id, rfid_uid } = await c.req.json();
    const cleanUid = String(rfid_uid || '').trim();
    if (!santri_id || !cleanUid) {
        return errorResponse(c, 'Validation Error', 'santri_id dan rfid_uid wajib diisi', 422);
    }

    const conflict = await c.env.DB.prepare(
        'SELECT id, nama FROM santri WHERE TRIM(LOWER(rfid_uid)) = TRIM(LOWER(?)) AND id != ?'
    ).bind(cleanUid, Number(santri_id)).first<{ id: number; nama: string }>();
    if (conflict) {
        return errorResponse(c, 'Conflict', `Kartu RFID sudah dipakai oleh ${conflict.nama}`, 409);
    }

    await c.env.DB.prepare('UPDATE santri SET rfid_uid = ?, updated_at = datetime("now") WHERE id = ?')
        .bind(cleanUid, Number(santri_id)).run();

    return successResponse(c, { santri_id: Number(santri_id), rfid_uid: cleanUid }, 'Kartu RFID berhasil dipasangkan');
});

export default absensi;
