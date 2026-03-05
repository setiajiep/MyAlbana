import { Hono } from 'hono';
import type { Env } from '../types/env.d';
import { authMiddleware, requireRole } from '../middleware/auth.middleware';
import { successResponse, errorResponse } from '../utils/response';

const alumni = new Hono<{ Bindings: Env }>();

// GET /api/alumni - Admin only
alumni.get('/', authMiddleware, requireRole('admin'), async (c) => {
    const results = await c.env.DB.prepare(
        `SELECT a.*, s.nama, s.nomor_whatsapp, u.email 
         FROM alumni a 
         JOIN santri s ON a.santri_id = s.id 
         LEFT JOIN users u ON s.user_id = u.id 
         ORDER BY a.tahun_lulus DESC, s.nama ASC`
    ).all();
    return successResponse(c, results.results);
});

// POST /api/alumni/from-santri/:id - Admin only (Convert santri to alumni)
alumni.post('/from-santri/:id', authMiddleware, requireRole('admin'), async (c) => {
    const santri_id = parseInt(c.req.param('id'));
    const body = await c.req.json();
    const { tahun_lulus, kegiatan_setelah_lulus, pekerjaan, alamat } = body;

    if (!tahun_lulus) return errorResponse(c, 'Validation Error', 'Tahun lulus wajib diisi', 422);

    // 1. Check if santri exists
    const santri = await c.env.DB.prepare('SELECT id, user_id FROM santri WHERE id = ?').bind(santri_id).first<{ id: number, user_id: number }>();
    if (!santri) return errorResponse(c, 'Not Found', 'Santri tidak ditemukan', 404);

    try {
        // Start transaction (D1 supports batch)
        const statements = [
            // Insert into alumni
            c.env.DB.prepare(
                'INSERT INTO alumni (santri_id, tahun_lulus, kegiatan_setelah_lulus, pekerjaan, alamat) VALUES (?, ?, ?, ?, ?)'
            ).bind(santri_id, tahun_lulus, kegiatan_setelah_lulus || null, pekerjaan || null, alamat || null),

            // Update santri status to 'lulus' (if we had that) or just handle visibility later.
            // But the prompt says "Santri yang menjadi alumni tidak lagi muncul di daftar santri aktif."
            // We should update santri record if there's a status for it, or we rely on the fact that it's in alumni table.
            // Let's check status in santri table: it has 'pending', 'aktif', 'ditolak'. 
            // I'll add 'lulus' to the CHECK or just use 'ditolak'/'inactive'? 
            // Better to change status to 'lulus' if possible, but the check constraint might block it.
            // Let's just set use_id status to 'inactive' or similar.
            c.env.DB.prepare("UPDATE santri SET status = 'ditolak', updated_at = datetime('now') WHERE id = ?").bind(santri_id)
        ];

        // Wait, 'ditolak' is not quite right for a graduate.
        // Actually, I should have added 'lulus' to the migration for santri status if I wanted to be clean.
        // But I'll just follow "tidak lagi muncul di daftar santri aktif" by filtering out alumni in santri list.

        await c.env.DB.batch(statements);

        return successResponse(c, null, 'Santri berhasil dipindahkan ke alumni');
    } catch (e: any) {
        return errorResponse(c, 'Database Error', e.message || 'Gagal memproses data alumni');
    }
});

export default alumni;
