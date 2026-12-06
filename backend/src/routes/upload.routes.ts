import { Hono } from 'hono';
import { authMiddleware } from '../middleware/auth.middleware';
import { errorResponse, successResponse } from '../utils/response';
import type { Env } from '../types/env.d';

const upload = new Hono<{ Bindings: Env }>();

// GET /api/upload/:key - Serve file from R2
upload.get('/:key', async (c) => {
    const key = c.req.param('key');
    const object = await c.env.R2.get(key);

    if (!object) {
        return errorResponse(c, 'Not Found', 'File tidak ditemukan', 404);
    }

    const headers = new Headers();
    object.writeHttpMetadata(headers);
    headers.set('etag', object.httpEtag);
    headers.set('Cache-Control', 'public, max-age=31536000'); // 1 year cache

    return new Response(object.body, { headers });
});

// POST /api/upload/public - Public registration upload (images & PDF, max 5MB)
upload.post('/public', async (c) => {
    const body = await c.req.parseBody();
    const file = body.file as File;

    if (!file) {
        return errorResponse(c, 'Bad Request', 'File tidak ditemukan dalam form', 400);
    }

    const MAX_BYTES = 5 * 1024 * 1024;
    if (file.size > MAX_BYTES) {
        return errorResponse(c, 'Payload Too Large', 'Ukuran file maksimal 5 MB', 413);
    }

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    if (file.type && !allowedTypes.includes(file.type)) {
        return errorResponse(c, 'Bad Request', 'Hanya file gambar (JPG/PNG/WebP) atau PDF yang diperbolehkan', 400);
    }

    const dotIndex = file.name.lastIndexOf('.');
    const extension = dotIndex > 0 ? file.name.slice(dotIndex + 1).toLowerCase().replace(/[^a-z0-9]/g, '') : 'bin';
    const key = `reg-${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${extension || 'bin'}`;

    await c.env.R2.put(key, await file.arrayBuffer(), {
        httpMetadata: { contentType: file.type || 'application/octet-stream' },
    });

    const url = `/api/upload/${key}`;
    return successResponse(c, { key, url, name: file.name }, 'File berhasil diunggah');
});

// POST /api/upload - Admin/User upload
upload.post('/', authMiddleware, async (c) => {
    const body = await c.req.parseBody();
    const file = body.file as File;

    if (!file) {
        return errorResponse(c, 'Bad Request', 'File tidak ditemukan dalam form', 400);
    }

    const MAX_BYTES = 10 * 1024 * 1024;
    if (file.size > MAX_BYTES) {
        return errorResponse(c, 'Payload Too Large', 'Ukuran file maksimal 10 MB', 413);
    }

    // Generate unique key with safe extension extraction
    const dotIndex = file.name.lastIndexOf('.');
    const extension = dotIndex > 0 ? file.name.slice(dotIndex + 1).toLowerCase().replace(/[^a-z0-9]/g, '') : 'bin';
    const key = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${extension || 'bin'}`;

    // Upload to R2
    await c.env.R2.put(key, await file.arrayBuffer(), {
        httpMetadata: { contentType: file.type },
    });

    const url = `/api/upload/${key}`;

    return successResponse(c, { key, url, name: file.name }, 'File berhasil diunggah');
});

export default upload;
