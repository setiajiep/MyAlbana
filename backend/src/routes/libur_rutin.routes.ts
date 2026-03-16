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
    try {
        const body = await c.req.json();
        const { hari, minggu_ke, sesi_ids, status, keterangan } = body;

        console.log('Libur Rutin POST payload:', body);

        if (hari === undefined || hari === null) {
            return errorResponse(c, 'Validation Error', 'Hari wajib diisi (0-6)', 422);
        }

        const h = Number(hari);
        const mk = Number(minggu_ke || 0);
        const st = status || 'libur';
        const ket = keterangan || null;

        // Determine session IDs to insert
        let targetSesiIds: (number | null)[] = [null];
        if (Array.isArray(sesi_ids) && sesi_ids.length > 0) {
            targetSesiIds = sesi_ids.map(id => (id !== null && id !== undefined) ? Number(id) : null);
        } else if (body.sesi_id !== undefined && body.sesi_id !== null && body.sesi_id !== '') {
            targetSesiIds = [Number(body.sesi_id)];
        }

        console.log('Processing Libur Rutin for sessions:', targetSesiIds);

        // Use batch to perform multiple inserts efficiently
        const statements = targetSesiIds.map(sId => 
            c.env.DB.prepare(
                'INSERT INTO libur_rutin (hari, minggu_ke, sesi_id, status, keterangan) VALUES (?, ?, ?, ?, ?)'
            ).bind(h, mk, sId, st, ket)
        );

        await c.env.DB.batch(statements);

        return successResponse(c, null, 'Libur rutin berhasil disimpan');
    } catch (err: any) {
        console.error('CRITICAL: Error saving libur_rutin:', err);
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
