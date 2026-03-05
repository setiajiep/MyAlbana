import { Hono } from 'hono';
import type { Env } from '../types/env.d';
import { authMiddleware, requireRole } from '../middleware/auth.middleware';
import { successResponse, errorResponse, paginatedResponse, getPagination } from '../utils/response';

const kitab = new Hono<{ Bindings: Env }>();

// GET /api/kitab
kitab.get('/', authMiddleware, async (c) => {
    const query = c.req.query();
    const { page, limit, offset } = getPagination(query);
    const search = query.search || '';

    let where = 'WHERE 1=1';
    const params: unknown[] = [];
    if (search) { where += ' AND k.nama_kitab LIKE ?'; params.push(`%${search}%`); }

    const total = await c.env.DB.prepare(`SELECT COUNT(*) as count FROM kitab k ${where}`)
        .bind(...params).first<{ count: number }>();

    const results = await c.env.DB.prepare(
        `SELECT * FROM kitab k ${where} ORDER BY k.nama_kitab ASC LIMIT ? OFFSET ?`
    ).bind(...params, limit, offset).all();

    // Attach jilid
    const kitabList = results.results as Array<{ id: number } & Record<string, unknown>>;
    const enriched = await Promise.all(kitabList.map(async (k) => {
        const jilids = await c.env.DB.prepare(
            'SELECT * FROM kitab_jilid WHERE kitab_id = ? ORDER BY nomor_jilid ASC'
        ).bind(k.id).all();
        return { ...k, jilid: jilids.results };
    }));

    return paginatedResponse(c, enriched, page, limit, total?.count || 0);
});

// GET /api/kitab/:id
kitab.get('/:id', authMiddleware, async (c) => {
    const id = parseInt(c.req.param('id'));
    const result = await c.env.DB.prepare('SELECT * FROM kitab WHERE id = ?').bind(id).first<{ id: number } & Record<string, unknown>>();
    if (!result) return errorResponse(c, 'Not Found', 'Kitab tidak ditemukan', 404);

    const jilids = await c.env.DB.prepare('SELECT * FROM kitab_jilid WHERE kitab_id = ? ORDER BY nomor_jilid ASC').bind(id).all();
    return successResponse(c, { ...result, jilid: jilids.results });
});

// POST /api/kitab
kitab.post('/', authMiddleware, requireRole('admin'), async (c) => {
    const { nama_kitab, jumlah_jilid = 1, jilid = [] } = await c.req.json();

    if (!nama_kitab) return errorResponse(c, 'Validation Error', 'Nama kitab wajib diisi', 422);

    const existing = await c.env.DB.prepare('SELECT id FROM kitab WHERE nama_kitab = ?').bind(nama_kitab).first();
    if (existing) return errorResponse(c, 'Duplicate', 'Nama kitab sudah ada', 400);

    const kitabResult = await c.env.DB.prepare(
        'INSERT INTO kitab (nama_kitab, jumlah_jilid) VALUES (?, ?) RETURNING id'
    ).bind(nama_kitab, jumlah_jilid).first<{ id: number }>();

    if (!kitabResult) return errorResponse(c, 'DB Error', 'Gagal menambahkan kitab', 500);

    for (const j of jilid) {
        await c.env.DB.prepare(
            'INSERT INTO kitab_jilid (kitab_id, nomor_jilid, halaman_awal, halaman_akhir) VALUES (?, ?, ?, ?)'
        ).bind(kitabResult.id, j.nomor_jilid, j.halaman_awal, j.halaman_akhir).run();
    }

    return successResponse(c, { kitab_id: kitabResult.id }, 'Kitab berhasil ditambahkan', 201);
});

// PUT /api/kitab/:id
kitab.put('/:id', authMiddleware, requireRole('admin'), async (c) => {
    const id = parseInt(c.req.param('id'));
    const { nama_kitab, jumlah_jilid, jilid = [] } = await c.req.json();

    const existing = await c.env.DB.prepare('SELECT id FROM kitab WHERE id = ?').bind(id).first();
    if (!existing) return errorResponse(c, 'Not Found', 'Kitab tidak ditemukan', 404);

    await c.env.DB.prepare("UPDATE kitab SET nama_kitab=?, jumlah_jilid=?, updated_at=datetime('now') WHERE id=?")
        .bind(nama_kitab, jumlah_jilid, id).run();

    // Replace jilid
    await c.env.DB.prepare('DELETE FROM kitab_jilid WHERE kitab_id = ?').bind(id).run();
    for (const j of jilid) {
        await c.env.DB.prepare(
            'INSERT INTO kitab_jilid (kitab_id, nomor_jilid, halaman_awal, halaman_akhir) VALUES (?, ?, ?, ?)'
        ).bind(id, j.nomor_jilid, j.halaman_awal, j.halaman_akhir).run();
    }

    return successResponse(c, null, 'Kitab berhasil diperbarui');
});

// DELETE /api/kitab/:id
kitab.delete('/:id', authMiddleware, requireRole('admin'), async (c) => {
    const id = parseInt(c.req.param('id'));
    const existing = await c.env.DB.prepare('SELECT id FROM kitab WHERE id = ?').bind(id).first();
    if (!existing) return errorResponse(c, 'Not Found', 'Kitab tidak ditemukan', 404);

    await c.env.DB.prepare('DELETE FROM kitab WHERE id = ?').bind(id).run();
    return successResponse(c, null, 'Kitab berhasil dihapus');
});

export default kitab;
