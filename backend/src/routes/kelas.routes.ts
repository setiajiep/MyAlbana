import { Hono } from 'hono';
import type { Env } from '../types/env.d';
import { authMiddleware, requireRole } from '../middleware/auth.middleware';
import { successResponse, errorResponse } from '../utils/response';

const kelas = new Hono<{ Bindings: Env }>();

// GET /api/kelas - All roles can view (different filtering later)
kelas.get('/', authMiddleware, async (c) => {
    const user = c.get('user');

    if (user.role === 'santri') {
        // Find kelas for this santri
        const myKelas = await c.env.DB.prepare(
            `SELECT k.* FROM kelas k 
             JOIN kelas_santri ks ON k.id = ks.kelas_id 
             WHERE ks.santri_id = (SELECT id FROM santri WHERE user_id = ?) 
             AND ks.status = 'aktif'`
        ).bind(user.userId).all();
        return successResponse(c, myKelas.results);
    }

    const results = await c.env.DB.prepare(
        'SELECT k.*, (SELECT COUNT(*) FROM kelas_santri WHERE kelas_id = k.id AND status = "aktif") as jumlah_santri FROM kelas k ORDER BY k.nama_kelas ASC'
    ).all();
    return successResponse(c, results.results);
});

// POST /api/kelas - Admin only
kelas.post('/', authMiddleware, requireRole('admin'), async (c) => {
    const { nama_kelas, gedung, keterangan } = await c.req.json();
    if (!nama_kelas) return errorResponse(c, 'Validation Error', 'Nama kelas wajib diisi', 422);

    const result = await c.env.DB.prepare(
        'INSERT INTO kelas (nama_kelas, gedung, keterangan) VALUES (?, ?, ?)'
    ).bind(nama_kelas, gedung || null, keterangan || null).run();

    if (result.success) {
        return successResponse(c, { id: result.meta.last_row_id }, 'Kelas berhasil dibuat', 201);
    }
    return errorResponse(c, 'Database Error', 'Gagal membuat kelas');
});

// GET /api/kelas/:id - Admin, Guru
kelas.get('/:id', authMiddleware, requireRole('admin', 'guru'), async (c) => {
    const id = parseInt(c.req.param('id'));
    const result = await c.env.DB.prepare('SELECT * FROM kelas WHERE id = ?').bind(id).first();
    if (!result) return errorResponse(c, 'Not Found', 'Kelas tidak ditemukan', 404);
    return successResponse(c, result);
});

// PUT /api/kelas/:id - Admin only
kelas.put('/:id', authMiddleware, requireRole('admin'), async (c) => {
    const id = parseInt(c.req.param('id'));
    const { nama_kelas, gedung, keterangan } = await c.req.json();

    await c.env.DB.prepare(
        'UPDATE kelas SET nama_kelas = ?, gedung = ?, keterangan = ? WHERE id = ?'
    ).bind(nama_kelas, gedung || null, keterangan || null, id).run();

    return successResponse(c, null, 'Kelas berhasil diperbarui');
});

// DELETE /api/kelas/:id - Admin only
kelas.delete('/:id', authMiddleware, requireRole('admin'), async (c) => {
    const id = parseInt(c.req.param('id'));

    // Check if contains students
    const santriCount = await c.env.DB.prepare('SELECT COUNT(*) as count FROM kelas_santri WHERE kelas_id = ?').bind(id).first<{ count: number }>();
    if (santriCount?.count && santriCount.count > 0) {
        return errorResponse(c, 'Bad Request', 'Tidak bisa menghapus kelas yang masih memiliki santri');
    }

    await c.env.DB.prepare('DELETE FROM kelas WHERE id = ?').bind(id).run();
    return successResponse(c, null, 'Kelas berhasil dihapus');
});

// GET /api/kelas/:id/santri - Admin, Guru
kelas.get('/:id/santri', authMiddleware, requireRole('admin', 'guru'), async (c) => {
    const id = parseInt(c.req.param('id'));
    const results = await c.env.DB.prepare(
        `SELECT s.id, s.nama, s.daerah, ks.status, ks.created_at as bergabung_pada 
         FROM santri s 
         JOIN kelas_santri ks ON s.id = ks.santri_id 
         WHERE ks.kelas_id = ? 
         ORDER BY s.nama ASC`
    ).bind(id).all();
    return successResponse(c, results.results);
});

// POST /api/kelas/:id/santri - Admin only
kelas.post('/:id/santri', authMiddleware, requireRole('admin'), async (c) => {
    const kelas_id = parseInt(c.req.param('id'));
    const { santri_ids } = await c.req.json(); // Array of santri_id

    if (!Array.isArray(santri_ids)) return errorResponse(c, 'Validation Error', 'santri_ids harus berupa array', 422);

    for (const santri_id of santri_ids) {
        // Ensure not already in an active kelas or this kelas
        await c.env.DB.prepare(
            "INSERT OR REPLACE INTO kelas_santri (kelas_id, santri_id, status) VALUES (?, ?, 'aktif')"
        ).bind(kelas_id, santri_id).run();
    }

    return successResponse(c, null, 'Santri berhasil dimasukkan ke kelas');
});

// GET /api/kelas/:id/guru - Admin, Guru
kelas.get('/:id/guru', authMiddleware, requireRole('admin', 'guru'), async (c) => {
    const id = parseInt(c.req.param('id'));
    const results = await c.env.DB.prepare(
        `SELECT kg.id, g.nama, kt.nama_kitab, kg.start_page, kg.end_page, kg.target_label, kg.guru_id, kg.kitab_id 
         FROM kelas_guru kg
         JOIN guru g ON kg.guru_id = g.id 
         LEFT JOIN kitab kt ON kg.kitab_id = kt.id
         WHERE kg.kelas_id = ? 
         ORDER BY g.nama ASC`
    ).bind(id).all();
    return successResponse(c, results.results);
});

// POST /api/kelas/:id/guru - Admin only
kelas.post('/:id/guru', authMiddleware, requireRole('admin'), async (c) => {
    const kelas_id = parseInt(c.req.param('id'));
    const { guru_id, kitab_id, start_page, end_page, target_label } = await c.req.json();

    if (!guru_id) return errorResponse(c, 'Validation Error', 'Guru wajib dipilih', 422);

    await c.env.DB.prepare(
        'INSERT INTO kelas_guru (kelas_id, guru_id, kitab_id, start_page, end_page, target_label) VALUES (?, ?, ?, ?, ?, ?)'
    ).bind(kelas_id, guru_id, kitab_id || null, start_page || null, end_page || null, target_label || null).run();

    return successResponse(c, null, 'Target guru berhasil dikonfigurasi', 201);
});

// DELETE /api/kelas/:id/guru/:mapping_id - Admin only
kelas.delete('/:id/guru/:mapping_id', authMiddleware, requireRole('admin'), async (c) => {
    const mapping_id = parseInt(c.req.param('mapping_id'));
    await c.env.DB.prepare('DELETE FROM kelas_guru WHERE id = ?').bind(mapping_id).run();
    return successResponse(c, null, 'Target guru berhasil dihapus');
});

// GET /api/kelas/:id/kitab - Admin, Guru
kelas.get('/:id/kitab', authMiddleware, requireRole('admin', 'guru'), async (c) => {
    const id = parseInt(c.req.param('id'));
    const results = await c.env.DB.prepare(
        `SELECT kk.id, kt.nama_kitab, kt.pengarang, kk.total_halaman, kk.keterangan, kk.kitab_id 
         FROM kelas_kitab kk
         JOIN kitab kt ON kk.kitab_id = kt.id
         WHERE kk.kelas_id = ? 
         ORDER BY kt.nama_kitab ASC`
    ).bind(id).all();
    return successResponse(c, results.results);
});

// POST /api/kelas/:id/kitab - Admin only
kelas.post('/:id/kitab', authMiddleware, requireRole('admin'), async (c) => {
    const kelas_id = parseInt(c.req.param('id'));
    const { kitab_id, total_halaman, keterangan } = await c.req.json();
    if (!kitab_id) return errorResponse(c, 'Validation Error', 'Kitab wajib dipilih', 422);

    await c.env.DB.prepare(
        'INSERT OR REPLACE INTO kelas_kitab (kelas_id, kitab_id, total_halaman, keterangan) VALUES (?, ?, ?, ?)'
    ).bind(kelas_id, kitab_id, total_halaman || null, keterangan || null).run();

    return successResponse(c, null, 'Kompetensi materi berhasil ditambahkan');
});

// DELETE /api/kelas/:id/kitab/:mapping_id - Admin only
kelas.delete('/:id/kitab/:mapping_id', authMiddleware, requireRole('admin'), async (c) => {
    const mapping_id = parseInt(c.req.param('mapping_id'));
    await c.env.DB.prepare('DELETE FROM kelas_kitab WHERE id = ?').bind(mapping_id).run();
    return successResponse(c, null, 'Materi berhasil dihapus dari kelas');
});

// GET /api/kelas/:id/progress - Admin, Guru
kelas.get('/:id/progress', authMiddleware, requireRole('admin', 'guru'), async (c) => {
    const id = parseInt(c.req.param('id'));

    // Guru Progress
    const guruProgress = await c.env.DB.prepare(`
        SELECT 
            kg.id, g.nama as nama_guru, kt.nama_kitab, kg.start_page, kg.end_page, kg.target_label,
            (SELECT MAX(CAST(halaman AS INTEGER)) FROM kegiatan 
             WHERE kelas_id = kg.kelas_id AND guru_id = kg.guru_id AND kitab_id = kg.kitab_id) as last_page
        FROM kelas_guru kg
        JOIN guru g ON kg.guru_id = g.id
        LEFT JOIN kitab kt ON kg.kitab_id = kt.id
        WHERE kg.kelas_id = ?
    `).bind(id).all();

    // Kitab Progress
    const kitabProgress = await c.env.DB.prepare(`
        SELECT 
            kk.id, kt.nama_kitab, kk.total_halaman,
            (SELECT MAX(CAST(halaman AS INTEGER)) FROM kegiatan 
             WHERE kelas_id = kk.kelas_id AND kitab_id = kk.kitab_id) as current_page
        FROM kelas_kitab kk
        JOIN kitab kt ON kk.kitab_id = kt.id
        WHERE kk.kelas_id = ?
    `).bind(id).all();

    return successResponse(c, {
        guru: guruProgress.results,
        kitab: kitabProgress.results
    });
});

export default kelas;
