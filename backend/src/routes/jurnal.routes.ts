import { Hono } from 'hono';
import type { Env } from '../types/env.d';
import { authMiddleware, requireRole, isLimitedAdmin } from '../middleware/auth.middleware';
import { successResponse, errorResponse, paginatedResponse, getPagination } from '../utils/response';

const jurnal = new Hono<{ Bindings: Env }>();

// GET /api/jurnal
jurnal.get('/', authMiddleware, async (c) => {
    const query = c.req.query();
    const { page, limit, offset } = getPagination(query);
    const user = c.get('user');

    let where = 'WHERE 1=1';
    const params: unknown[] = [];

    if (query.tanggal) { where += ' AND j.tanggal = ?'; params.push(query.tanggal); }
    if (query.guru_id) { where += ' AND j.guru_id = ?'; params.push(query.guru_id); }
    if (query.kitab_id) { where += ' AND j.kitab_id = ?'; params.push(query.kitab_id); }
    if (query.sesi) { where += ' AND j.sesi = ?'; params.push(query.sesi); }

    // Role-based filter: Guru only sees own jurnal
    if (user.role === 'guru') {
        const guruData = await c.env.DB.prepare('SELECT id FROM guru WHERE user_id = ?')
            .bind(user.userId).first<{ id: number }>();
        if (guruData) { where += ' AND j.guru_id = ?'; params.push(guruData.id); }
    }

    const total = await c.env.DB.prepare(`SELECT COUNT(*) as count FROM jurnal_pengajian j ${where}`)
        .bind(...params).first<{ count: number }>();

    const results = await c.env.DB.prepare(
        `SELECT j.*, g.nama as guru_nama, k.nama_kitab, kj.nomor_jilid
     FROM jurnal_pengajian j
     LEFT JOIN guru g ON j.guru_id = g.id
     LEFT JOIN kitab k ON j.kitab_id = k.id
     LEFT JOIN kitab_jilid kj ON j.jilid_id = kj.id
     ${where} ORDER BY j.tanggal DESC, j.created_at DESC LIMIT ? OFFSET ?`
    ).bind(...params, limit, offset).all();

    return paginatedResponse(c, results.results, page, limit, total?.count || 0);
});

// POST /api/jurnal
jurnal.post('/', authMiddleware, requireRole('admin', 'guru'), async (c) => {
    const body = await c.req.json();
    const { tanggal, sesi, kitab_id, jilid_id, batas_halaman, catatan } = body;
    const user = c.get('user');

    if (isLimitedAdmin(user)) {
        return errorResponse(c, 'Forbidden', 'Akses admin terbatas tidak mencakup modul jurnal pengajian', 403);
    }

    if (!tanggal || !sesi || !kitab_id || !batas_halaman) {
        return errorResponse(c, 'Validation Error', 'Tanggal, sesi, kitab, dan batas halaman wajib diisi', 422);
    }

    // Get guru_id from user
    let guru_id: number;
    if (user.role === 'admin') {
        // Admin can specify guru_id from body
        guru_id = body.guru_id;
    } else {
        const guruData = await c.env.DB.prepare('SELECT id FROM guru WHERE user_id = ?')
            .bind(user.userId).first<{ id: number }>();
        if (!guruData) return errorResponse(c, 'Not Found', 'Profil guru tidak ditemukan', 404);
        guru_id = guruData.id;
    }

    const result = await c.env.DB.prepare(
        'INSERT INTO jurnal_pengajian (guru_id, kitab_id, jilid_id, tanggal, sesi, batas_halaman, catatan) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id'
    ).bind(guru_id, kitab_id, jilid_id || null, tanggal, sesi, batas_halaman, catatan || null).first<{ id: number }>();

    return successResponse(c, { jurnal_id: result?.id }, 'Jurnal berhasil ditambahkan', 201);
});

// PUT /api/jurnal/:id
jurnal.put('/:id', authMiddleware, requireRole('admin', 'guru'), async (c) => {
    const id = parseInt(c.req.param('id'));
    const user = c.get('user');
    if (isLimitedAdmin(user)) {
        return errorResponse(c, 'Forbidden', 'Akses admin terbatas tidak mencakup modul jurnal pengajian', 403);
    }
    const { tanggal, sesi, kitab_id, jilid_id, batas_halaman, catatan } = await c.req.json();

    const existing = await c.env.DB.prepare('SELECT id, guru_id FROM jurnal_pengajian WHERE id = ?')
        .bind(id).first<{ id: number; guru_id: number }>();
    if (!existing) return errorResponse(c, 'Not Found', 'Jurnal tidak ditemukan', 404);

    // Guru can only edit own jurnal
    if (user.role === 'guru') {
        const guruData = await c.env.DB.prepare('SELECT id FROM guru WHERE user_id = ?')
            .bind(user.userId).first<{ id: number }>();
        if (guruData?.id !== existing.guru_id) {
            return errorResponse(c, 'Forbidden', 'Anda hanya bisa mengedit jurnal sendiri', 403);
        }
    }

    await c.env.DB.prepare(
        'UPDATE jurnal_pengajian SET tanggal=?, sesi=?, kitab_id=?, jilid_id=?, batas_halaman=?, catatan=? WHERE id=?'
    ).bind(tanggal, sesi, kitab_id, jilid_id || null, batas_halaman, catatan || null, id).run();

    return successResponse(c, null, 'Jurnal berhasil diperbarui');
});

// DELETE /api/jurnal/:id
jurnal.delete('/:id', authMiddleware, requireRole('admin'), async (c) => {
    const id = parseInt(c.req.param('id'));
    const existing = await c.env.DB.prepare('SELECT id FROM jurnal_pengajian WHERE id = ?').bind(id).first();
    if (!existing) return errorResponse(c, 'Not Found', 'Jurnal tidak ditemukan', 404);

    await c.env.DB.prepare('DELETE FROM jurnal_pengajian WHERE id = ?').bind(id).run();
    return successResponse(c, null, 'Jurnal berhasil dihapus');
});

export default jurnal;
