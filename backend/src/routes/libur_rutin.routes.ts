import { Hono } from 'hono';
import type { Env } from '../types/env.d';
import { authMiddleware, requireRole } from '../middleware/auth.middleware';
import { successResponse, errorResponse } from '../utils/response';

const liburRutin = new Hono<{ Bindings: Env }>();

// GET /api/libur-rutin - Get all routine holidays
liburRutin.get('/', authMiddleware, async (c) => {
    // Order by day (hari) and session order
    const results = await c.env.DB.prepare(`
        SELECT l.*, s.nama_sesi 
        FROM libur_rutin l 
        LEFT JOIN sesi s ON l.sesi_id = s.id 
        ORDER BY l.hari ASC, l.minggu_ke ASC, (SELECT urutan FROM sesi WHERE id = l.sesi_id) ASC
    `).all();
    return successResponse(c, results.results);
});

// POST /api/libur-rutin - Admin only
liburRutin.post('/', authMiddleware, requireRole('admin'), async (c) => {
    const { hari, minggu_ke, sesi_id, sesi_ids, status, keterangan } = await c.req.json();

    // hari: 0-6
    if (hari === undefined || hari === null) {
        return errorResponse(c, 'Validation Error', 'Hari wajib diisi (0-6)', 422);
    }

    try {
        // Support multiple sessions in one request
        const targetSesiIds = sesi_ids && Array.isArray(sesi_ids) && sesi_ids.length > 0 
            ? sesi_ids 
            : [sesi_id || null];

        const statements = targetSesiIds.map(sId => {
            return c.env.DB.prepare(
                'INSERT INTO libur_rutin (hari, minggu_ke, sesi_id, status, keterangan) VALUES (?, ?, ?, ?, ?)'
            ).bind(
                hari, 
                minggu_ke !== undefined ? minggu_ke : 0, 
                sId ? parseInt(sId as any) : null, 
                status || 'libur', 
                keterangan || null
            );
        });

        await c.env.DB.batch(statements);

        return successResponse(c, null, 'Libur rutin berhasil disimpan');
    } catch (err: any) {
        return errorResponse(c, 'Internal Server Error', err.message);
    }
});

// DELETE /api/libur-rutin/:id - Admin only
liburRutin.delete('/:id', authMiddleware, requireRole('admin'), async (c) => {
    const id = parseInt(c.req.param('id'));
    await c.env.DB.prepare('DELETE FROM libur_rutin WHERE id = ?').bind(id).run();
    return successResponse(c, null, 'Libur rutin berhasil dihapus');
});

export default liburRutin;
