import { Hono } from 'hono';
import type { Env } from '../types/env.d';
import { authMiddleware, requireRole, requirePermission } from '../middleware/auth.middleware';
import { successResponse, errorResponse, paginatedResponse, getPagination } from '../utils/response';
import { hashPassword } from '../utils/password';

const guru = new Hono<{ Bindings: Env }>();

// GET /api/guru
guru.get('/', authMiddleware, requirePermission('terobosan', 'admin', 'guru'), async (c) => {
    const query = c.req.query();
    const { page, limit, offset } = getPagination(query);
    const search = query.search || '';

    let where = 'WHERE 1=1';
    const params: unknown[] = [];
    if (search) { where += ' AND g.nama LIKE ?'; params.push(`%${search}%`); }

    const total = await c.env.DB.prepare(`SELECT COUNT(*) as count FROM guru g ${where}`)
        .bind(...params).first<{ count: number }>();

    const results = await c.env.DB.prepare(
        `SELECT g.*, u.email FROM guru g LEFT JOIN users u ON g.user_id = u.id ${where} ORDER BY g.created_at DESC LIMIT ? OFFSET ?`
    ).bind(...params, limit, offset).all();

    // Attach kitab assignments
    const guruList = results.results as Array<{ id: number } & Record<string, unknown>>;
    const enrichedList = await Promise.all(guruList.map(async (g) => {
        const kitabs = await c.env.DB.prepare(
            `SELECT gk.*, k.nama_kitab, kj.nomor_jilid FROM guru_kitab gk
       JOIN kitab k ON gk.kitab_id = k.id
       LEFT JOIN kitab_jilid kj ON gk.jilid_id = kj.id
       WHERE gk.guru_id = ?`
        ).bind(g.id).all();
        return { ...g, kitab_assignments: kitabs.results };
    }));

    return paginatedResponse(c, enrichedList, page, limit, total?.count || 0);
});

// POST /api/guru
guru.post('/', authMiddleware, requireRole('admin'), async (c) => {
    const body = await c.req.json();
    const { nama, email, password, nomor_whatsapp, kitab_assignments = [] } = body;

    if (!nama || !email || !password) {
        return errorResponse(c, 'Validation Error', 'Nama, email, dan password wajib diisi', 422);
    }

    const existing = await c.env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
    if (existing) return errorResponse(c, 'Email exists', 'Email sudah terdaftar', 400);

    const password_hash = await hashPassword(password);

    const userResult = await c.env.DB.prepare(
        "INSERT INTO users (email, password_hash, name, role, status) VALUES (?, ?, ?, 'guru', 'active') RETURNING id"
    ).bind(email, password_hash, nama).first<{ id: number }>();

    if (!userResult) return errorResponse(c, 'DB Error', 'Gagal membuat akun guru', 500);

    const guruResult = await c.env.DB.prepare(
        "INSERT INTO guru (user_id, nama, nomor_whatsapp) VALUES (?, ?, ?) RETURNING id"
    ).bind(userResult.id, nama, nomor_whatsapp || null).first<{ id: number }>();

    if (!guruResult) return errorResponse(c, 'DB Error', 'Gagal membuat profil guru', 500);

    // Insert kitab assignments
    for (const ka of kitab_assignments) {
        await c.env.DB.prepare(
            'INSERT INTO guru_kitab (guru_id, kitab_id, jilid_id, halaman_awal, halaman_akhir) VALUES (?, ?, ?, ?, ?)'
        ).bind(guruResult.id, ka.kitab_id, ka.jilid_id || null, ka.halaman_awal || null, ka.halaman_akhir || null).run();
    }

    return successResponse(c, { guru_id: guruResult.id }, 'Guru berhasil ditambahkan', 201);
});

// GET /api/guru/:id
guru.get('/:id', authMiddleware, async (c) => {
    const id = parseInt(c.req.param('id'));
    const result = await c.env.DB.prepare(
        'SELECT g.*, u.email FROM guru g LEFT JOIN users u ON g.user_id = u.id WHERE g.id = ?'
    ).bind(id).first();

    if (!result) return errorResponse(c, 'Not Found', 'Guru tidak ditemukan', 404);

    const kitabs = await c.env.DB.prepare(
        `SELECT gk.*, k.nama_kitab, kj.nomor_jilid FROM guru_kitab gk 
     JOIN kitab k ON gk.kitab_id = k.id LEFT JOIN kitab_jilid kj ON gk.jilid_id = kj.id
     WHERE gk.guru_id = ?`
    ).bind(id).all();

    return successResponse(c, { ...result, kitab_assignments: kitabs.results });
});

// PUT /api/guru/:id
guru.put('/:id', authMiddleware, requireRole('admin'), async (c) => {
    const id = parseInt(c.req.param('id'));
    const body = await c.req.json();
    const { nama, nomor_whatsapp, kitab_assignments = [] } = body;

    const existing = await c.env.DB.prepare('SELECT id, user_id FROM guru WHERE id = ?').bind(id).first<{ id: number; user_id: number }>();
    if (!existing) return errorResponse(c, 'Not Found', 'Guru tidak ditemukan', 404);

    await c.env.DB.prepare("UPDATE guru SET nama=?, nomor_whatsapp=?, updated_at=datetime('now') WHERE id=?")
        .bind(nama, nomor_whatsapp || null, id).run();

    // Update user name too
    if (existing.user_id) {
        await c.env.DB.prepare("UPDATE users SET name=?, updated_at=datetime('now') WHERE id=?")
            .bind(nama, existing.user_id).run();
    }

    // Replace kitab assignments
    await c.env.DB.prepare('DELETE FROM guru_kitab WHERE guru_id = ?').bind(id).run();
    for (const ka of kitab_assignments) {
        await c.env.DB.prepare(
            'INSERT INTO guru_kitab (guru_id, kitab_id, jilid_id, halaman_awal, halaman_akhir) VALUES (?, ?, ?, ?, ?)'
        ).bind(id, ka.kitab_id, ka.jilid_id || null, ka.halaman_awal || null, ka.halaman_akhir || null).run();
    }

    return successResponse(c, null, 'Data guru berhasil diperbarui');
});

// DELETE /api/guru/:id
guru.delete('/:id', authMiddleware, requireRole('admin'), async (c) => {
    const id = parseInt(c.req.param('id'));
    const guruData = await c.env.DB.prepare('SELECT id, user_id FROM guru WHERE id = ?').bind(id).first<{ id: number; user_id: number }>();
    if (!guruData) return errorResponse(c, 'Not Found', 'Guru tidak ditemukan', 404);

    if (guruData.user_id) {
        await c.env.DB.prepare("UPDATE users SET status='inactive', updated_at=datetime('now') WHERE id=?").bind(guruData.user_id).run();
    }

    return successResponse(c, null, 'Guru berhasil dihapus');
});

export default guru;
