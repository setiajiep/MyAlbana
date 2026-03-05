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

export function requireRole(...roles: Array<'admin' | 'guru' | 'santri'>) {
    return createMiddleware<{ Bindings: Env }>(async (c, next) => {
        const user = c.get('user');
        if (!user || !roles.includes(user.role)) {
            return c.json({ success: false, error: 'Forbidden', message: 'Insufficient permissions' }, 403);
        }
        await next();
    });
}
