import { Hono } from 'hono';
import type { Env } from '../types/env.d';
import { authMiddleware, requireRole } from '../middleware/auth.middleware';
import { successResponse, errorResponse } from '../utils/response';

const landing = new Hono<{ Bindings: Env }>();

// GET /api/landing - Public
landing.get('/', async (c) => {
    const results = await c.env.DB.prepare(
        'SELECT * FROM landing_content WHERE is_active = 1 ORDER BY sort_order ASC'
    ).all();
    return successResponse(c, results.results);
});

// GET /api/landing/all - Admin (including inactive)
landing.get('/all', authMiddleware, requireRole('admin'), async (c) => {
    const results = await c.env.DB.prepare(
        'SELECT * FROM landing_content ORDER BY sort_order ASC'
    ).all();
    return successResponse(c, results.results);
});

// GET /api/landing/:section_key
landing.get('/:section_key', async (c) => {
    const section_key = c.req.param('section_key');
    const result = await c.env.DB.prepare('SELECT * FROM landing_content WHERE section_key = ?')
        .bind(section_key).first();
    if (!result) return errorResponse(c, 'Not Found', 'Section tidak ditemukan', 404);
    return successResponse(c, result);
});

// PUT /api/landing/:section_key - Admin only
landing.put('/:section_key', authMiddleware, requireRole('admin'), async (c) => {
    const section_key = c.req.param('section_key');
    const user = c.get('user');
    const { title, content, image_url, is_active, sort_order } = await c.req.json();

    const existing = await c.env.DB.prepare('SELECT id FROM landing_content WHERE section_key = ?')
        .bind(section_key).first();

    if (existing) {
        await c.env.DB.prepare(
            `UPDATE landing_content SET title=?, content=?, image_url=?, is_active=?, sort_order=?, updated_at=datetime('now'), updated_by=? WHERE section_key=?`
        ).bind(title, content, image_url || null, is_active ?? 1, sort_order ?? 0, user.userId, section_key).run();
    } else {
        await c.env.DB.prepare(
            'INSERT INTO landing_content (section_key, title, content, image_url, is_active, sort_order, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?)'
        ).bind(section_key, title, content, image_url || null, is_active ?? 1, sort_order ?? 0, user.userId).run();
    }

    const result = await c.env.DB.prepare('SELECT * FROM landing_content WHERE section_key = ?').bind(section_key).first();
    return successResponse(c, result, 'Konten berhasil diperbarui');
});

export default landing;
