import type { Context } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';

export function successResponse(c: Context, data: unknown, message = 'Success', status: ContentfulStatusCode = 200) {
    return c.json({ success: true, data, message }, status);
}

export function paginatedResponse(
    c: Context,
    data: unknown[],
    page: number,
    limit: number,
    total: number,
    message = 'Success'
) {
    return c.json({
        success: true,
        data,
        message,
        meta: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    });
}

export function errorResponse(c: Context, error: string, message: string, status: ContentfulStatusCode = 400) {
    return c.json({ success: false, error, message }, status);
}

export function getPagination(query: Record<string, string | undefined>) {
    const page = Math.max(1, parseInt(query.page || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(query.limit || '10', 10)));
    const offset = (page - 1) * limit;
    return { page, limit, offset };
}
