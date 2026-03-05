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
    if (query.sesi) { where += ' AND a.sesi = ?'; params.push(query.sesi); }
    if (query.kelompok) { where += ' AND s.kelompok = ?'; params.push(query.kelompok); }

    // Role-based filtering
    if (user.role === 'santri') {
        // Find santri_id for this user
        const santriData = await c.env.DB.prepare('SELECT id FROM santri WHERE user_id = ?')
            .bind(user.userId).first<{ id: number }>();
        if (!santriData) return paginatedResponse(c, [], page, limit, 0);
        where += ' AND a.santri_id = ?';
        params.push(santriData.id);
    } else if (user.role === 'guru') {
        const guruData = await c.env.DB.prepare('SELECT id FROM guru WHERE user_id = ?')
            .bind(user.userId).first<{ id: number }>();
        if (guruData) {
            where += ' AND a.guru_id = ?';
            params.push(guruData.id);
        }
    }

    const total = await c.env.DB.prepare(
        `SELECT COUNT(*) as count FROM absensi a JOIN santri s ON a.santri_id = s.id ${where}`
    ).bind(...params).first<{ count: number }>();

    const results = await c.env.DB.prepare(
        `SELECT a.*, s.nama as santri_nama, s.kelompok, g.nama as guru_nama
     FROM absensi a JOIN santri s ON a.santri_id = s.id LEFT JOIN guru g ON a.guru_id = g.id
     ${where} ORDER BY a.tanggal DESC, a.created_at DESC LIMIT ? OFFSET ?`
    ).bind(...params, limit, offset).all();

    return paginatedResponse(c, results.results, page, limit, total?.count || 0);
});

// POST /api/absensi - Batch insert
absensi.post('/', authMiddleware, requireRole('admin', 'guru'), async (c) => {
    const body = await c.req.json();
    const { tanggal, sesi, records = [] } = body;
    const user = c.get('user');

    if (!tanggal || !sesi || records.length === 0) {
        return errorResponse(c, 'Validation Error', 'Tanggal, sesi, dan records wajib diisi', 422);
    }

    // Get guru_id from user
    let guru_id: number | null = null;
    if (user.role === 'guru') {
        const guruData = await c.env.DB.prepare('SELECT id FROM guru WHERE user_id = ?')
            .bind(user.userId).first<{ id: number }>();
        guru_id = guruData?.id || null;
    }

    const results = [];
    let successCount = 0;

    for (const record of records) {
        try {
            await c.env.DB.prepare(
                'INSERT OR REPLACE INTO absensi (santri_id, guru_id, tanggal, sesi, status, catatan) VALUES (?, ?, ?, ?, ?, ?)'
            ).bind(record.santri_id, guru_id, tanggal, sesi, record.status, record.catatan || null).run();
            successCount++;
        } catch (err) {
            results.push({ santri_id: record.santri_id, error: 'Duplicate entry' });
        }
    }

    return successResponse(c, { saved: successCount }, `${successCount} absensi berhasil disimpan`, 201);
});

// PUT /api/absensi/:id
absensi.put('/:id', authMiddleware, requireRole('admin', 'guru'), async (c) => {
    const id = parseInt(c.req.param('id'));
    const { status, catatan } = await c.req.json();

    const existing = await c.env.DB.prepare('SELECT id FROM absensi WHERE id = ?').bind(id).first();
    if (!existing) return errorResponse(c, 'Not Found', 'Absensi tidak ditemukan', 404);

    await c.env.DB.prepare('UPDATE absensi SET status = ?, catatan = ? WHERE id = ?')
        .bind(status, catatan || null, id).run();

    return successResponse(c, null, 'Absensi berhasil diperbarui');
});

// GET /api/absensi/rekap
absensi.get('/rekap', authMiddleware, requireRole('admin', 'guru'), async (c) => {
    const query = c.req.query();
    const bulan = query.bulan; // format: YYYY-MM
    const kelompok = query.kelompok;

    let where = 'WHERE 1=1';
    const params: unknown[] = [];

    if (bulan) {
        where += ' AND strftime(\'%Y-%m\', a.tanggal) = ?';
        params.push(bulan);
    }
    if (kelompok) {
        where += ' AND s.kelompok = ?';
        params.push(kelompok);
    }

    const results = await c.env.DB.prepare(
        `SELECT s.id, s.nama, s.kelompok,
     SUM(CASE WHEN a.status = 'hadir' THEN 1 ELSE 0 END) as hadir,
     SUM(CASE WHEN a.status = 'izin' THEN 1 ELSE 0 END) as izin,
     SUM(CASE WHEN a.status = 'sakit' THEN 1 ELSE 0 END) as sakit,
     SUM(CASE WHEN a.status = 'alfa' THEN 1 ELSE 0 END) as alfa,
     COUNT(a.id) as total
     FROM santri s LEFT JOIN absensi a ON s.id = a.santri_id AND ${where.replace('WHERE 1=1 AND', '1=1 AND').replace('WHERE 1=1', '1=1')}
     WHERE s.status = 'aktif'
     GROUP BY s.id ORDER BY s.nama ASC`
    ).bind(...params).all();

    return successResponse(c, results.results);
});

export default absensi;
