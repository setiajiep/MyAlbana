import { Hono } from 'hono';
import type { Env } from '../types/env.d';
import { authMiddleware, requireRole, parsePermissions } from '../middleware/auth.middleware';
import { successResponse, errorResponse, paginatedResponse, getPagination } from '../utils/response';
import { hashPassword } from '../utils/password';
import { sanitizePermissions } from './roles.routes';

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
    if (role) {
        where += ' AND (u.role_key = ? OR (u.role_key IS NULL AND u.role = ? AND (u.permissions IS NULL OR u.permissions = \'\')))';
        params.push(role, role);
    }

    const total = await c.env.DB.prepare(`SELECT COUNT(*) as count FROM users u ${where}`)
        .bind(...params).first<{ count: number }>();

    const results = await c.env.DB.prepare(
        `SELECT u.id, u.email, u.name, u.role, u.role_key, r.label as role_label, u.permissions, u.status, u.created_at, u.updated_at
         FROM users u
         LEFT JOIN roles r ON r.key = u.role_key
         ${where}
         ORDER BY u.created_at DESC
         LIMIT ? OFFSET ?`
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
        const { name, email, password, role, role_key, status, permissions } = await c.req.json();

        if (!name || !email || !password || (!role && !role_key)) {
            return errorResponse(c, 'Validation Error', 'Field wajib diisi', 422);
        }

        // Check if email exists
        const existing = await c.env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
        if (existing) {
            return errorResponse(c, 'Conflict', 'Email sudah terdaftar', 409);
        }

        let resolvedRole: string = role || 'santri';
        let resolvedRoleKey: string | null = role_key ? String(role_key) : null;
        let normalizedPerms: string[] | null = null;

        if (resolvedRoleKey) {
            const roleRow = await c.env.DB.prepare('SELECT key, base_role, permissions FROM roles WHERE key = ?')
                .bind(resolvedRoleKey).first<{ key: string; base_role: string; permissions: string | null }>();
            if (!roleRow) {
                return errorResponse(c, 'Validation Error', `Role "${resolvedRoleKey}" tidak ditemukan`, 422);
            }
            resolvedRole = roleRow.base_role;
            resolvedRoleKey = roleRow.key;
            normalizedPerms = resolvedRole === 'admin' ? parsePermissions(roleRow.permissions) : null;
        } else {
            normalizedPerms = resolvedRole === 'admin' ? sanitizePermissions(permissions) : null;
            resolvedRoleKey = resolvedRole === 'admin' && normalizedPerms ? null : resolvedRole;
        }

        const hashedPassword = await hashPassword(password);
        const permsJson = normalizedPerms ? JSON.stringify(normalizedPerms) : null;

        const result = await c.env.DB.prepare(
            "INSERT INTO users (name, email, password_hash, role, role_key, permissions, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))"
        ).bind(name, email, hashedPassword, resolvedRole, resolvedRoleKey, permsJson, status || 'active').run();

        const newUser = await c.env.DB.prepare(
            `SELECT u.id, u.name, u.email, u.role, u.role_key, r.label as role_label, u.permissions, u.status
             FROM users u LEFT JOIN roles r ON r.key = u.role_key WHERE u.id = ?`
        ).bind(result.meta.last_row_id).first<any>();

        return successResponse(c, newUser ? { ...newUser, permissions: parsePermissions(newUser.permissions) } : null, 'User baru berhasil ditambahkan', 201);
    } catch (err) {
        console.error('Create user error:', err);
        return errorResponse(c, 'Server Error', 'Gagal menambahkan user', 500);
    }
});

// PUT /api/users/:id
users.put('/:id', authMiddleware, requireRole('admin'), async (c) => {
    const id = parseInt(c.req.param('id'));
    const currentUser = c.get('user');
    const { name, email, role, role_key, status, permissions, password } = await c.req.json();

    const existing = await c.env.DB.prepare(
        'SELECT id, name, email, role, role_key, permissions, status FROM users WHERE id = ?'
    ).bind(id).first<{ id: number; name: string; email: string; role: string; role_key: string | null; permissions: string | null; status: string }>();
    if (!existing) return errorResponse(c, 'Not Found', 'User tidak ditemukan', 404);

    let nextRole = role ?? existing.role;
    let nextRoleKey: string | null = role_key !== undefined ? (role_key ? String(role_key) : null) : existing.role_key;
    let permsJson: string | null = existing.permissions;

    if (role_key !== undefined && role_key) {
        const roleRow = await c.env.DB.prepare('SELECT key, base_role, permissions FROM roles WHERE key = ?')
            .bind(String(role_key)).first<{ key: string; base_role: string; permissions: string | null }>();
        if (!roleRow) {
            return errorResponse(c, 'Validation Error', `Role "${role_key}" tidak ditemukan`, 422);
        }
        nextRole = roleRow.base_role;
        nextRoleKey = roleRow.key;
        const normalized = nextRole === 'admin' ? parsePermissions(roleRow.permissions) : null;
        permsJson = normalized ? JSON.stringify(normalized) : null;
    } else if (nextRole !== 'admin') {
        permsJson = null;
        nextRoleKey = nextRole;
    } else if (permissions !== undefined) {
        const normalized = sanitizePermissions(permissions);
        permsJson = normalized ? JSON.stringify(normalized) : null;
        nextRoleKey = normalized ? null : 'admin';
    }

    // Prevent current full admin from accidentally locking themselves out
    if (id === currentUser.userId && (nextRole !== 'admin' || (permsJson !== null && permsJson !== ''))) {
        return errorResponse(c, 'Forbidden', 'Tidak dapat menurunkan hak akses akun Anda sendiri', 403);
    }

    const nextName = name !== undefined ? name : existing.name;
    const nextEmail = email !== undefined ? email : existing.email;
    const nextStatus = status !== undefined ? status : existing.status;

    if (password && String(password).trim().length >= 8) {
        const hashedPassword = await hashPassword(String(password));
        await c.env.DB.prepare(
            "UPDATE users SET name=?, email=?, password_hash=?, role=?, role_key=?, permissions=?, status=?, updated_at=datetime('now') WHERE id=?"
        ).bind(nextName, nextEmail, hashedPassword, nextRole, nextRoleKey, permsJson, nextStatus, id).run();
    } else {
        await c.env.DB.prepare(
            "UPDATE users SET name=?, email=?, role=?, role_key=?, permissions=?, status=?, updated_at=datetime('now') WHERE id=?"
        ).bind(nextName, nextEmail, nextRole, nextRoleKey, permsJson, nextStatus, id).run();
    }

    const updated = await c.env.DB.prepare(
        `SELECT u.id, u.email, u.name, u.role, u.role_key, r.label as role_label, u.permissions, u.status
         FROM users u LEFT JOIN roles r ON r.key = u.role_key WHERE u.id = ?`
    ).bind(id).first<any>();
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
