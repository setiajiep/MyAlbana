import { Hono } from 'hono';
import type { Env } from '../types/env.d';
import { authMiddleware, requireRole, requirePermission } from '../middleware/auth.middleware';
import { successResponse, errorResponse } from '../utils/response';

const pengajuan = new Hono<{ Bindings: Env }>();

// GET /api/pengajuan-kembali - Admin (full/pengajuan permission) sees all, Santri (alumni) sees own
pengajuan.get('/', authMiddleware, requirePermission('pengajuan', 'admin', 'santri'), async (c) => {
    const user = c.get('user');

    let query = `
        SELECT p.*, s.nama, a.tahun_lulus 
        FROM pengajuan_kembali p
        JOIN alumni a ON p.alumni_id = a.id
        JOIN santri s ON a.santri_id = s.id
    `;
    const params: any[] = [];

    if (user.role === 'santri') {
        const alumniRecord = await c.env.DB.prepare(
            'SELECT id FROM alumni WHERE santri_id = (SELECT id FROM santri WHERE user_id = ?)'
        ).bind(user.userId).first<{ id: number }>();

        if (!alumniRecord) return successResponse(c, []); // Not an alumni

        query += ' WHERE p.alumni_id = ?';
        params.push(alumniRecord.id);
    }

    const results = await c.env.DB.prepare(query + ' ORDER BY p.created_at DESC').bind(...params).all();
    return successResponse(c, results.results);
});

// POST /api/pengajuan-kembali - Santri (as Alumni) only
pengajuan.post('/', authMiddleware, requireRole('santri'), async (c) => {
    const user = c.get('user');
    const { alasan } = await c.req.json();

    if (!alasan) return errorResponse(c, 'Validation Error', 'Alasan harus diisi', 422);

    const alumniRecord = await c.env.DB.prepare(
        'SELECT id FROM alumni WHERE santri_id = (SELECT id FROM santri WHERE user_id = ?)'
    ).bind(user.userId).first<{ id: number }>();

    if (!alumniRecord) return errorResponse(c, 'Forbidden', 'Hanya alumni yang dapat melakukan pengajuan ini');

    const result = await c.env.DB.prepare(
        'INSERT INTO pengajuan_kembali (alumni_id, alasan) VALUES (?, ?)'
    ).bind(alumniRecord.id, alasan).run();

    return successResponse(c, { id: result.meta.last_row_id }, 'Pengajuan berhasil dikirim');
});

// PUT /api/pengajuan-kembali/:id - Admin (full or 'pengajuan' permission) only (Process application)
pengajuan.put('/:id', authMiddleware, requirePermission('pengajuan', 'admin'), async (c) => {
    const id = parseInt(c.req.param('id'));
    const { status } = await c.req.json(); // 'diterima' or 'ditolak'

    if (!['diterima', 'ditolak'].includes(status)) {
        return errorResponse(c, 'Validation Error', 'Status tidak valid', 422);
    }

    const pengajuan = await c.env.DB.prepare(
        'SELECT p.*, a.santri_id FROM pengajuan_kembali p JOIN alumni a ON p.alumni_id = a.id WHERE p.id = ?'
    ).bind(id).first<{ id: number, santri_id: number, status: string }>();

    if (!pengajuan) return errorResponse(c, 'Not Found', 'Pengajuan tidak ditemukan', 404);

    if (status === 'diterima') {
        // If accepted: 
        // 1. Update santri status back to 'aktif'
        // 2. Remove from alumni table
        // 3. Update pengajuan status
        const statements = [
            c.env.DB.prepare("UPDATE santri SET status = 'aktif', updated_at = datetime('now') WHERE id = ?").bind(pengajuan.santri_id),
            c.env.DB.prepare("DELETE FROM alumni WHERE santri_id = ?").bind(pengajuan.santri_id),
            c.env.DB.prepare("UPDATE pengajuan_kembali SET status = 'diterima', reviewed_at = datetime('now') WHERE id = ?").bind(id)
        ];
        await c.env.DB.batch(statements);
    } else {
        await c.env.DB.prepare("UPDATE pengajuan_kembali SET status = 'ditolak', reviewed_at = datetime('now') WHERE id = ?").bind(id).run();
    }

    return successResponse(c, null, `Pengajuan berhasil ${status}`);
});

export default pengajuan;
