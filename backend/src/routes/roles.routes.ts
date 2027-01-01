import { Hono } from 'hono';
import type { Env } from '../types/env.d';
import { authMiddleware, requireRole, parsePermissions } from '../middleware/auth.middleware';
import { successResponse, errorResponse } from '../utils/response';

const roles = new Hono<{ Bindings: Env }>();

export const ALLOWED_PERMISSION_KEYS = [
    'keuangan',
    'keuangan_view',
    'absensi',
    'terobosan',
    'pengajuan',
] as const;

type PermissionKey = typeof ALLOWED_PERMISSION_KEYS[number];

export function sanitizePermissions(raw: unknown): string[] | null {
    const parsed = parsePermissions(raw);
    if (!parsed) return null;
    const filtered = Array.from(
        new Set(parsed.filter((p): p is PermissionKey => (ALLOWED_PERMISSION_KEYS as readonly string[]).includes(p)))
    );
    // Mutual exclusion: 'keuangan' (write) supersedes 'keuangan_view' (read-only)
    const normalized = filtered.includes('keuangan')
        ? filtered.filter((p) => p !== 'keuangan_view')
        : filtered;
    return normalized.length > 0 ? normalized : null;
}

function slugifyRoleKey(input: string): string {
    return input
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 40);
}

// GET /api/roles - Admin Utama only
roles.get('/', authMiddleware, requireRole('admin'), async (c) => {
    const results = await c.env.DB.prepare(
        `SELECT r.key, r.label, r.description, r.base_role, r.permissions, r.is_system,
                r.created_at, r.updated_at,
                (SELECT COUNT(*) FROM users u WHERE
                    u.role_key = r.key
                    OR (u.role_key IS NULL AND u.role = r.key AND (u.permissions IS NULL OR u.permissions = ''))
                ) AS user_count
         FROM roles r
         ORDER BY r.is_system DESC,
                  CASE r.key WHEN 'admin' THEN 1 WHEN 'guru' THEN 2 WHEN 'santri' THEN 3 ELSE 4 END,
                  r.label ASC`
    ).all<any>();

    const mapped = (results.results || []).map((row) => ({
        ...row,
        is_system: Boolean(row.is_system),
        permissions: parsePermissions(row.permissions),
        user_count: Number(row.user_count || 0),
    }));

    return successResponse(c, mapped);
});

// POST /api/roles - Create custom role
roles.post('/', authMiddleware, requireRole('admin'), async (c) => {
    try {
        const body = await c.req.json();
        const label = String(body.label || '').trim();
        const rawKey = String(body.key || label).trim();
        const key = slugifyRoleKey(rawKey);
        const description = String(body.description || '').trim();
        const baseRole = body.base_role === 'guru' || body.base_role === 'santri' ? body.base_role : 'admin';

        if (!label || !key) {
            return errorResponse(c, 'Validation Error', 'Nama role wajib diisi', 422);
        }

        const existing = await c.env.DB.prepare('SELECT key FROM roles WHERE key = ?').bind(key).first();
        if (existing) {
            return errorResponse(c, 'Conflict', `Kode role "${key}" sudah ada`, 409);
        }

        // Custom admin roles must have at least 1 permission so they don't accidentally become full admin
        const perms = baseRole === 'admin' ? sanitizePermissions(body.permissions) : null;
        if (baseRole === 'admin' && (!perms || perms.length === 0)) {
            return errorResponse(
                c,
                'Validation Error',
                'Pilih minimal 1 modul izin untuk role pengurus/admin khusus',
                422
            );
        }

        const permsJson = perms ? JSON.stringify(perms) : null;
        await c.env.DB.prepare(
            `INSERT INTO roles (key, label, description, base_role, permissions, is_system, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, 0, datetime('now'), datetime('now'))`
        ).bind(key, label, description, baseRole, permsJson).run();

        const created = await c.env.DB.prepare('SELECT * FROM roles WHERE key = ?').bind(key).first<any>();
        return successResponse(
            c,
            created ? { ...created, is_system: false, permissions: parsePermissions(created.permissions), user_count: 0 } : null,
            `Role "${label}" berhasil ditambahkan`,
            201
        );
    } catch (err) {
        console.error('Create role error:', err);
        return errorResponse(c, 'Server Error', 'Gagal membuat role baru', 500);
    }
});

// PUT /api/roles/:key - Update role & sync permissions to assigned users
roles.put('/:key', authMiddleware, requireRole('admin'), async (c) => {
    try {
        const key = c.req.param('key');
        const body = await c.req.json();

        const existing = await c.env.DB.prepare('SELECT * FROM roles WHERE key = ?').bind(key).first<any>();
        if (!existing) {
            return errorResponse(c, 'Not Found', 'Role tidak ditemukan', 404);
        }

        const label = body.label !== undefined ? String(body.label).trim() : existing.label;
        const description = body.description !== undefined ? String(body.description).trim() : existing.description;

        if (!label) {
            return errorResponse(c, 'Validation Error', 'Nama role wajib diisi', 422);
        }

        if (key === 'admin') {
            // Admin Utama stays locked to full access so admin cannot lock themselves out
            await c.env.DB.prepare(
                `UPDATE roles SET label = ?, description = ?, updated_at = datetime('now') WHERE key = ?`
            ).bind(label, description, key).run();
            const updated = await c.env.DB.prepare('SELECT * FROM roles WHERE key = ?').bind(key).first<any>();
            return successResponse(c, { ...updated, is_system: true, permissions: null, affected_users: 0 }, 'Informasi Admin Utama diperbarui');
        }

        let permsJson: string | null = existing.permissions;
        if (!existing.is_system && existing.base_role === 'admin' && body.permissions !== undefined) {
            const perms = sanitizePermissions(body.permissions);
            if (!perms || perms.length === 0) {
                return errorResponse(
                    c,
                    'Validation Error',
                    'Pilih minimal 1 modul izin agar role ini tidak otomatis menjadi Admin Utama penuh',
                    422
                );
            }
            permsJson = JSON.stringify(perms);
        }

        await c.env.DB.prepare(
            `UPDATE roles SET label = ?, description = ?, permissions = ?, updated_at = datetime('now') WHERE key = ?`
        ).bind(label, description, permsJson, key).run();

        let affectedUsers = 0;
        if (!existing.is_system && existing.base_role === 'admin' && body.permissions !== undefined) {
            const syncResult = await c.env.DB.prepare(
                `UPDATE users SET permissions = ?, updated_at = datetime('now') WHERE role_key = ?`
            ).bind(permsJson, key).run();
            affectedUsers = Number(syncResult.meta?.changes || 0);
        }

        const updated = await c.env.DB.prepare('SELECT * FROM roles WHERE key = ?').bind(key).first<any>();
        return successResponse(
            c,
            {
                ...updated,
                is_system: Boolean(updated.is_system),
                permissions: parsePermissions(updated.permissions),
                affected_users: affectedUsers,
            },
            affectedUsers > 0
                ? `Role "${label}" diperbarui & disinkronkan ke ${affectedUsers} user`
                : `Role "${label}" berhasil diperbarui`
        );
    } catch (err) {
        console.error('Update role error:', err);
        return errorResponse(c, 'Server Error', 'Gagal memperbarui role', 500);
    }
});

// DELETE /api/roles/:key - Delete custom role (only when no users are assigned)
roles.delete('/:key', authMiddleware, requireRole('admin'), async (c) => {
    try {
        const key = c.req.param('key');
        const existing = await c.env.DB.prepare('SELECT key, label, is_system FROM roles WHERE key = ?').bind(key).first<any>();
        if (!existing) {
            return errorResponse(c, 'Not Found', 'Role tidak ditemukan', 404);
        }
        if (existing.is_system) {
            return errorResponse(c, 'Forbidden', 'Role sistem bawaan tidak dapat dihapus', 403);
        }

        const assigned = await c.env.DB.prepare(
            'SELECT COUNT(*) as count FROM users WHERE role_key = ?'
        ).bind(key).first<{ count: number }>();

        if ((assigned?.count || 0) > 0) {
            return errorResponse(
                c,
                'Conflict',
                `Role "${existing.label}" masih dipakai oleh ${assigned!.count} user. Pindahkan user tersebut ke role lain dulu sebelum menghapus.`,
                409
            );
        }

        await c.env.DB.prepare('DELETE FROM roles WHERE key = ?').bind(key).run();
        return successResponse(c, null, `Role "${existing.label}" berhasil dihapus`);
    } catch (err) {
        console.error('Delete role error:', err);
        return errorResponse(c, 'Server Error', 'Gagal menghapus role', 500);
    }
});

export default roles;
