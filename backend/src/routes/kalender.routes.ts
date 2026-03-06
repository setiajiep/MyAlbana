import { Hono } from 'hono';
import type { Env } from '../types/env.d';
import { authMiddleware, requireRole } from '../middleware/auth.middleware';
import { successResponse, errorResponse } from '../utils/response';

const kalender = new Hono<{ Bindings: Env }>();

// GET /api/kalender - Get calendar exceptions
kalender.get('/', authMiddleware, async (c) => {
    const start = c.req.query('start');
    const end = c.req.query('end');

    let query = 'SELECT k.*, s.nama_sesi FROM kalender_kegiatan k LEFT JOIN sesi s ON k.sesi_id = s.id';
    const params: any[] = [];

    if (start && end) {
        query += ' WHERE tanggal BETWEEN ? AND ?';
        params.push(start, end);
    }

    query += ' ORDER BY tanggal ASC, (SELECT urutan FROM sesi WHERE id = k.sesi_id) ASC';

    const results = await c.env.DB.prepare(query).bind(...params).all();
    return successResponse(c, results.results);
});

// POST /api/kalender - Admin only
kalender.post('/', authMiddleware, requireRole('admin'), async (c) => {
    const { tanggal, sesi_id, status, keterangan } = await c.req.json();

    if (!tanggal || !status) {
        return errorResponse(c, 'Validation Error', 'Tanggal dan status wajib diisi', 422);
    }

    try {
        const result = await c.env.DB.prepare(
            'INSERT INTO kalender_kegiatan (tanggal, sesi_id, status, keterangan) VALUES (?, ?, ?, ?)'
        ).bind(tanggal, sesi_id || null, status, keterangan || null).run();

        return successResponse(c, { id: result.meta.last_row_id }, 'Agenda berhasil disimpan');
    } catch (err: any) {
        if (err.message.includes('UNIQUE')) {
            return errorResponse(c, 'Bad Request', 'Agenda untuk tanggal dan sesi ini sudah ada');
        }
        throw err;
    }
});

// DELETE /api/kalender/:id - Admin only
kalender.delete('/:id', authMiddleware, requireRole('admin'), async (c) => {
    const id = parseInt(c.req.param('id'));
    await c.env.DB.prepare('DELETE FROM kalender_kegiatan WHERE id = ?').bind(id).run();
    return successResponse(c, null, 'Agenda berhasil dihapus');
});

export default kalender;
