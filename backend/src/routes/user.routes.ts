import { Hono } from 'hono';
import type { Env } from '../types/env.d';
import { authMiddleware, requireRole, parsePermissions } from '../middleware/auth.middleware';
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
        `SELECT id, email, name, role, permissions, status, created_at, updated_at FROM users u ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`
    ).bind(...params, limit, offset).all();

    const mapped = (results.results || []).map((row: any) => ({
        ...row,
        permissions: parsePermissions(row.permissions),
    }));

    return paginatedResponse(c, mapped, page, limit, total?.count || 0);
});

// POST /api/users - Admin only (Create new user)
users.post('/', authMiddleware, requireRole('admin'), async (c) => {
    try {
        const { name, email, password, role, status, permissions } = await c.req.json();

        if (!name || !email || !password || !role) {
            return errorResponse(c, 'Validation Error', 'Field wajib diisi', 422);
        }

        // Check if email exists
        const existing = await c.env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
        if (existing) {
            return errorResponse(c, 'Conflict', 'Email sudah terdaftar', 409);
        }

        const hashedPassword = await hashPassword(password);
        
        const normalizedPerms = role === 'admin' ? parsePermissions(permissions) : null;
        const permsJson = normalizedPerms ? JSON.stringify(normalizedPerms) : null;

        const result = await c.env.DB.prepare(
            "INSERT INTO users (name, email, password_hash, role, permissions, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))"
        ).bind(name, email, hashedPassword, role, permsJson, status || 'active').run();

        const newUser = await c.env.DB.prepare('SELECT id, name, email, role, permissions, status FROM users WHERE id = ?')
            .bind(result.meta.last_row_id).first<any>();

        return successResponse(c, newUser ? { ...newUser, permissions: parsePermissions(newUser.permissions) } : null, 'User baru berhasil ditambahkan', 201);
    } catch (err) {
        console.error('Create user error:', err);
        return errorResponse(c, 'Server Error', 'Gagal menambahkan user', 500);
    }
});

// PUT /api/users/:id
users.put('/:id', authMiddleware, requireRole('admin'), async (c) => {
    const id = parseInt(c.req.param('id'));
    const { name, email, role, status, permissions } = await c.req.json();

    const existing = await c.env.DB.prepare('SELECT id, permissions FROM users WHERE id = ?').bind(id).first<{ id: number; permissions: string | null }>();
    if (!existing) return errorResponse(c, 'Not Found', 'User tidak ditemukan', 404);

    let permsJson = existing.permissions;
    if (role !== 'admin') {
        permsJson = null;
    } else if (permissions !== undefined) {
        const normalized = parsePermissions(permissions);
        permsJson = normalized ? JSON.stringify(normalized) : null;
    }

    await c.env.DB.prepare(
        "UPDATE users SET name=?, email=?, role=?, permissions=?, status=?, updated_at=datetime('now') WHERE id=?"
    ).bind(name, email, role, permsJson, status, id).run();

    const updated = await c.env.DB.prepare('SELECT id, email, name, role, permissions, status FROM users WHERE id = ?').bind(id).first<any>();
    return successResponse(c, updated ? { ...updated, permissions: parsePermissions(updated.permissions) } : null, 'User berhasil diperbarui');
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
