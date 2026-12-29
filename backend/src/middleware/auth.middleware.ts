import { createMiddleware } from 'hono/factory';
import type { Env, JWTPayload } from '../types/env.d';
import { verifyJWT } from '../utils/jwt';
import { errorResponse } from '../utils/response';

export const authMiddleware = createMiddleware<{ Bindings: Env }>(async (c, next) => {
    const authorization = c.req.header('Authorization');

    if (!authorization || !authorization.startsWith('Bearer ')) {
        return c.json({ success: false, error: 'Unauthorized', message: 'No token provided' }, 401);
    }

    const token = authorization.substring(7);

    try {
        const payload = await verifyJWT<JWTPayload>(token, c.env.JWT_SECRET);
        c.set('user', payload);
        await next();
    } catch (err) {
        return c.json({ success: false, error: 'Unauthorized', message: 'Invalid or expired token' }, 401);
    }
});

export function parsePermissions(raw: unknown): string[] | null {
    if (!raw) return null;
    if (Array.isArray(raw)) {
        const list = raw.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
        return list.length > 0 ? list : null;
    }
    if (typeof raw === 'string') {
        try {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
                const list = parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
                return list.length > 0 ? list : null;
            }
        } catch {
            return null;
        }
    }
    return null;
}

export function isLimitedAdmin(user: JWTPayload | undefined): boolean {
    return !!user && user.role === 'admin' && Array.isArray(user.permissions) && user.permissions.length > 0;
}

export function requireRole(...roles: Array<'admin' | 'guru' | 'santri'>) {
    return createMiddleware<{ Bindings: Env }>(async (c, next) => {
        const user = c.get('user');
        if (!user || !roles.includes(user.role)) {
            return c.json({ success: false, error: 'Forbidden', message: 'Insufficient permissions' }, 403);
        }
        // Admin-only routes are reserved for full admins (permissions = null/empty)
        if (isLimitedAdmin(user) && roles.length === 1 && roles[0] === 'admin') {
            return c.json({ success: false, error: 'Forbidden', message: 'Akses admin terbatas tidak mencakup modul ini' }, 403);
        }
        await next();
    });
}

export function requirePermission(permission: string, ...roles: Array<'admin' | 'guru' | 'santri'>) {
    return createMiddleware<{ Bindings: Env }>(async (c, next) => {
        const user = c.get('user');
        if (!user || !roles.includes(user.role)) {
            return c.json({ success: false, error: 'Forbidden', message: 'Insufficient permissions' }, 403);
        }
        if (isLimitedAdmin(user) && !user.permissions!.includes(permission)) {
            return c.json({ success: false, error: 'Forbidden', message: `Akses terbatas: izin '${permission}' diperlukan` }, 403);
        }
        await next();
    });
}
