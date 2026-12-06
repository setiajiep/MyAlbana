import { Hono } from 'hono';
import type { Env } from '../types/env.d';
import { authMiddleware, requireRole } from '../middleware/auth.middleware';
import { successResponse, errorResponse, paginatedResponse, getPagination } from '../utils/response';

const absensi = new Hono<{ Bindings: Env }>();

// GET /api/absensi
absensi.get('/', authMiddleware, async (c) => {
    const query = c.req.query();
    const { page, limit, offset } = getPagination(query);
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
        `SELECT a.*, s.nama as santri_nama, kl.nama_kelas, ses.nama_sesi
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

export default absensi;
