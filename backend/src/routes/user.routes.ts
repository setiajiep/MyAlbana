import { Hono } from 'hono';
import type { Env } from '../types/env.d';
import { authMiddleware, requireRole } from '../middleware/auth.middleware';
import { successResponse, errorResponse, paginatedResponse, getPagination } from '../utils/response';

const users = new Hono<{ Bindings: Env }>();

// GET /api/users - Admin only
users.get('/', authMiddleware, requireRole('admin'), async (c) => {
    const query = c.req.query();
    const { page, limit, offset } = getPagination(query);
    const search = query.search || '';
    const role = query.role || '';

    let where = 'WHERE 1=1';
    const params: unknown[] = [];
    if (search) { where += ' AND (u.name LIKE ? OR u.email LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }
    if (role) { where += ' AND u.role = ?'; params.push(role); }

    const total = await c.env.DB.prepare(`SELECT COUNT(*) as count FROM users u ${where}`)
        .bind(...params).first<{ count: number }>();

    const results = await c.env.DB.prepare(
        `SELECT id, email, name, role, status, created_at, updated_at FROM users u ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`
    ).bind(...params, limit, offset).all();

    return paginatedResponse(c, results.results, page, limit, total?.count || 0);
});

// PUT /api/users/:id
users.put('/:id', authMiddleware, requireRole('admin'), async (c) => {
    const id = parseInt(c.req.param('id'));
    const { name, email, role, status } = await c.req.json();

    const existing = await c.env.DB.prepare('SELECT id FROM users WHERE id = ?').bind(id).first();
    if (!existing) return errorResponse(c, 'Not Found', 'User tidak ditemukan', 404);

    await c.env.DB.prepare(
        "UPDATE users SET name=?, email=?, role=?, status=?, updated_at=datetime('now') WHERE id=?"
    ).bind(name, email, role, status, id).run();

    const updated = await c.env.DB.prepare('SELECT id, email, name, role, status FROM users WHERE id = ?').bind(id).first();
    return successResponse(c, updated, 'User berhasil diperbarui');
});

// DELETE /api/users/:id - Soft delete
users.delete('/:id', authMiddleware, requireRole('admin'), async (c) => {
    const id = parseInt(c.req.param('id'));
    const existing = await c.env.DB.prepare('SELECT id FROM users WHERE id = ?').bind(id).first();
    if (!existing) return errorResponse(c, 'Not Found', 'User tidak ditemukan', 404);

    await c.env.DB.prepare("UPDATE users SET status='inactive', updated_at=datetime('now') WHERE id=?").bind(id).run();
    return successResponse(c, null, 'User berhasil dinonaktifkan');
});

export default users;
