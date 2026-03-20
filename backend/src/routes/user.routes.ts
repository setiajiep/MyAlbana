import { Hono } from 'hono';
import type { Env } from '../types/env.d';
import { authMiddleware, requireRole } from '../middleware/auth.middleware';
import { successResponse, errorResponse, paginatedResponse, getPagination } from '../utils/response';
import { hashPassword } from '../utils/password';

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

// POST /api/users - Admin only (Create new user)
users.post('/', authMiddleware, requireRole('admin'), async (c) => {
    try {
        const { name, email, password, role, status } = await c.req.json();

        if (!name || !email || !password || !role) {
            return errorResponse(c, 'Validation Error', 'Field wajib diisi', 422);
        }

        // Check if email exists
        const existing = await c.env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
        if (existing) {
            return errorResponse(c, 'Conflict', 'Email sudah terdaftar', 409);
        }

        const hashedPassword = await hashPassword(password);
        
        const result = await c.env.DB.prepare(
            "INSERT INTO users (name, email, password_hash, role, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, datetime('now'), datetime('now'))"
        ).bind(name, email, hashedPassword, role, status || 'active').run();

        const newUser = await c.env.DB.prepare('SELECT id, name, email, role, status FROM users WHERE id = ?')
            .bind(result.meta.last_row_id).first();

        return successResponse(c, newUser, 'User baru berhasil ditambahkan', 201);
    } catch (err) {
        console.error('Create user error:', err);
        return errorResponse(c, 'Server Error', 'Gagal menambahkan user', 500);
    }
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

// DELETE /api/users/:id/permanent - Admin only
users.delete('/:id/permanent', authMiddleware, requireRole('admin'), async (c) => {
    const id = parseInt(c.req.param('id'));
    const user = c.get('user');

    // Prevent self-deletion
    if (id === user.userId) {
        return errorResponse(c, 'Forbidden', 'Tidak bisa menghapus akun sendiri secara permanen', 403);
    }

    const existing = await c.env.DB.prepare('SELECT id, role FROM users WHERE id = ?').bind(id).first<{ id: number; role: string }>();
    if (!existing) return errorResponse(c, 'Not Found', 'User tidak ditemukan', 404);

    try {
        // If it's a santri, delete their record first to avoid foreign key issues
        if (existing.role === 'santri') {
            await c.env.DB.prepare('DELETE FROM santri WHERE user_id = ?').bind(id).run();
        } else if (existing.role === 'guru') {
            await c.env.DB.prepare('DELETE FROM guru WHERE user_id = ?').bind(id).run();
        }

        await c.env.DB.prepare('DELETE FROM users WHERE id = ?').bind(id).run();
        return successResponse(c, null, 'User berhasil dihapus permanen');
    } catch (err) {
        console.error('User permanent delete error:', err);
        return errorResponse(c, 'Server Error', 'Gagal menghapus user secara permanen', 500);
    }
});

export default users;
