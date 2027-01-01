import { Hono } from 'hono';
import type { Env } from '../types/env.d';
import { authMiddleware, requireRole, requirePermission } from '../middleware/auth.middleware';
import { successResponse, errorResponse, paginatedResponse, getPagination } from '../utils/response';

const santri = new Hono<{ Bindings: Env }>();

// GET /api/santri - Admin (full or 'absensi' permission), Guru
santri.get('/', authMiddleware, requirePermission('absensi', 'admin', 'guru'), async (c) => {
    const query = c.req.query();
    const { page, limit, offset } = getPagination(query);
    const search = query.search || '';
    const status = query.status || '';
    const kelompok = query.kelompok || '';

    let where = 'WHERE 1=1';
    const params: unknown[] = [];

    if (search) { where += ' AND s.nama LIKE ?'; params.push(`%${search}%`); }
    if (status) { where += ' AND s.status = ?'; params.push(status); }
    if (kelompok) { where += ' AND s.kelompok = ?'; params.push(kelompok); }

    const total = await c.env.DB.prepare(`SELECT COUNT(*) as count FROM santri s ${where}`)
        .bind(...params).first<{ count: number }>();

    const results = await c.env.DB.prepare(
        `SELECT s.*, u.email FROM santri s LEFT JOIN users u ON s.user_id = u.id ${where} ORDER BY s.created_at DESC LIMIT ? OFFSET ?`
    ).bind(...params, limit, offset).all();

    return paginatedResponse(c, results.results, page, limit, total?.count || 0);
});

// GET /api/santri/pending - Admin only
santri.get('/pending', authMiddleware, requireRole('admin'), async (c) => {
    const results = await c.env.DB.prepare(
        'SELECT s.*, u.email FROM santri s LEFT JOIN users u ON s.user_id = u.id WHERE s.status = ? ORDER BY s.created_at DESC'
    ).bind('pending').all();

    return successResponse(c, results.results);
});

// GET /api/santri/:id - Admin, Guru, Santri (own)
santri.get('/:id', authMiddleware, async (c) => {
    const id = parseInt(c.req.param('id'));
    const user = c.get('user');

    const result = await c.env.DB.prepare(
        'SELECT s.*, u.email FROM santri s LEFT JOIN users u ON s.user_id = u.id WHERE s.id = ?'
    ).bind(id).first<{ id: number; user_id: number } & Record<string, unknown>>();

    if (!result) return errorResponse(c, 'Not Found', 'Santri tidak ditemukan', 404);

    // Santri can only view their own data
    if (user.role === 'santri' && result.user_id !== user.userId) {
        return errorResponse(c, 'Forbidden', 'Tidak bisa melihat data santri lain', 403);
    }

    return successResponse(c, result);
});

// PUT /api/santri/:id - Admin only
santri.put('/:id', authMiddleware, requireRole('admin'), async (c) => {
    const id = parseInt(c.req.param('id'));
    const body = await c.req.json();
    const { nama, tanggal_lahir, alamat, daerah, desa, kelompok, wali, nomor_whatsapp, no_hp_santri, no_hp_wali, profil_lengkap, rfid_uid } = body;

    const existing = await c.env.DB.prepare('SELECT id, profil_lengkap, no_hp_santri, no_hp_wali, rfid_uid FROM santri WHERE id = ?')
        .bind(id).first<{ id: number; profil_lengkap?: string; no_hp_santri?: string; no_hp_wali?: string; rfid_uid?: string }>();
    if (!existing) return errorResponse(c, 'Not Found', 'Santri tidak ditemukan', 404);

    const nextProfil = profil_lengkap !== undefined
        ? (typeof profil_lengkap === 'string' ? profil_lengkap : JSON.stringify(profil_lengkap))
        : (existing.profil_lengkap ?? null);
    const nextRfid = rfid_uid !== undefined
        ? (String(rfid_uid).trim() || null)
        : (existing.rfid_uid ?? null);

    await c.env.DB.prepare(
        `UPDATE santri SET nama=?, tanggal_lahir=?, alamat=?, daerah=?, desa=?, kelompok=?, wali=?, nomor_whatsapp=?, no_hp_santri=?, no_hp_wali=?, profil_lengkap=?, rfid_uid=?, updated_at=datetime('now') WHERE id=?`
    ).bind(
        nama, tanggal_lahir || '-', alamat || '-', daerah || '-', desa || '-', kelompok || '-', wali || '-',
        nomor_whatsapp || '-',
        no_hp_santri !== undefined ? no_hp_santri : (existing.no_hp_santri ?? null),
        no_hp_wali !== undefined ? no_hp_wali : (existing.no_hp_wali ?? null),
        nextProfil, nextRfid, id
    ).run();

    const updated = await c.env.DB.prepare('SELECT s.*, u.email FROM santri s LEFT JOIN users u ON s.user_id = u.id WHERE s.id = ?').bind(id).first();
    return successResponse(c, updated, 'Data santri berhasil diperbarui');
});

// DELETE /api/santri/:id - Admin only
santri.delete('/:id', authMiddleware, requireRole('admin'), async (c) => {
    const id = parseInt(c.req.param('id'));

    const santriData = await c.env.DB.prepare('SELECT id, user_id FROM santri WHERE id = ?').bind(id).first<{ id: number; user_id: number }>();
    if (!santriData) return errorResponse(c, 'Not Found', 'Santri tidak ditemukan', 404);

    // Soft delete: set user status to inactive
    if (santriData.user_id) {
        await c.env.DB.prepare('UPDATE users SET status = ? WHERE id = ?').bind('inactive', santriData.user_id).run();
    }

    return successResponse(c, null, 'Santri berhasil dinonaktifkan');
});

// DELETE /api/santri/:id/permanent - Admin only
santri.delete('/:id/permanent', authMiddleware, requireRole('admin'), async (c) => {
    const id = parseInt(c.req.param('id'));

    const santriData = await c.env.DB.prepare('SELECT id, user_id FROM santri WHERE id = ?').bind(id).first<{ id: number; user_id: number }>();
    if (!santriData) return errorResponse(c, 'Not Found', 'Santri tidak ditemukan', 404);

    try {
        // Delete from santri table
        await c.env.DB.prepare('DELETE FROM santri WHERE id = ?').bind(id).run();
        
        // Delete from users table if exists
        if (santriData.user_id) {
            await c.env.DB.prepare('DELETE FROM users WHERE id = ?').bind(santriData.user_id).run();
        }

        return successResponse(c, null, 'Santri dan akun berhasil dihapus permanen');
    } catch (err) {
        console.error('Permanent delete error:', err);
        return errorResponse(c, 'Server Error', 'Gagal menghapus data secara permanen', 500);
    }
});

// PUT /api/santri/:id/validate - Admin only
santri.put('/:id/validate', authMiddleware, requireRole('admin'), async (c) => {
    const id = parseInt(c.req.param('id'));
    const { action, kelompok } = await c.req.json();

    if (!['terima', 'tolak'].includes(action)) {
        return errorResponse(c, 'Validation Error', 'Action harus "terima" atau "tolak"', 422);
    }

    const santriData = await c.env.DB.prepare('SELECT id, user_id FROM santri WHERE id = ? AND status = ?')
        .bind(id, 'pending').first<{ id: number; user_id: number }>();

    if (!santriData) return errorResponse(c, 'Not Found', 'Santri pending tidak ditemukan', 404);

    if (action === 'terima') {
        await c.env.DB.prepare(`UPDATE santri SET status = 'aktif', kelompok = ?, updated_at = datetime('now') WHERE id = ?`)
            .bind(kelompok || null, id).run();

        if (santriData.user_id) {
            await c.env.DB.prepare("UPDATE users SET status = 'active', updated_at = datetime('now') WHERE id = ?")
                .bind(santriData.user_id).run();
        }

        return successResponse(c, null, 'Santri berhasil diterima');
    } else {
        await c.env.DB.prepare(`UPDATE santri SET status = 'ditolak', updated_at = datetime('now') WHERE id = ?`).bind(id).run();
        return successResponse(c, null, 'Santri ditolak');
    }
});

export default santri;
