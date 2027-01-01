import { Hono } from 'hono';
import { authMiddleware, requireRole, isLimitedAdmin } from '../middleware/auth.middleware';
import { errorResponse, successResponse } from '../utils/response';
import type { Env } from '../types/env.d';

const upload = new Hono<{ Bindings: Env }>();

const AUDIO_CONTENT_TYPES: Record<string, string> = {
    mp3: 'audio/mpeg',
    m4a: 'audio/mp4',
    mp4: 'audio/mp4',
    aac: 'audio/aac',
    wav: 'audio/wav',
    ogg: 'audio/ogg',
    opus: 'audio/opus',
    webm: 'audio/webm',
    flac: 'audio/flac',
    '3gp': 'audio/3gpp',
};

function parseRangeHeader(rangeHeader: string, totalSize: number): { offset: number; length: number; end: number } | null {
    const match = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim());
    if (!match) return null;
    const [, startStr, endStr] = match;
    if (!startStr && !endStr) return null;

    let start: number;
    let end: number;

    if (!startStr) {
        const suffix = parseInt(endStr, 10);
        if (Number.isNaN(suffix) || suffix <= 0) return null;
        start = Math.max(0, totalSize - suffix);
        end = totalSize - 1;
    } else {
        start = parseInt(startStr, 10);
        end = endStr ? parseInt(endStr, 10) : totalSize - 1;
        if (Number.isNaN(start) || Number.isNaN(end) || start < 0 || start >= totalSize || end < start) {
            return null;
        }
        end = Math.min(end, totalSize - 1);
    }

    return { offset: start, length: end - start + 1, end };
}

// HEAD /api/upload/:key - Probe metadata & range support
upload.on('HEAD', '/:key', async (c) => {
    const key = c.req.param('key');
    const object = await c.env.R2.head(key);
    if (!object) {
        return new Response(null, { status: 404 });
    }
    const headers = new Headers();
    object.writeHttpMetadata(headers);
    headers.set('etag', object.httpEtag);
    headers.set('Accept-Ranges', 'bytes');
    headers.set('Content-Length', String(object.size));
    headers.set('Cache-Control', 'public, max-age=31536000');
    return new Response(null, { status: 200, headers });
});

// GET /api/upload/:key - Serve file from R2 with HTTP Range support for audio seeking
upload.get('/:key', async (c) => {
    const key = c.req.param('key');
    const rangeHeader = c.req.header('range');

    if (rangeHeader) {
        const meta = await c.env.R2.head(key);
        if (!meta) {
            return errorResponse(c, 'Not Found', 'File tidak ditemukan', 404);
        }
        const parsed = parseRangeHeader(rangeHeader, meta.size);
        if (!parsed) {
            return new Response(null, {
                status: 416,
                headers: {
                    'Content-Range': `bytes */${meta.size}`,
                    'Accept-Ranges': 'bytes',
                },
            });
        }
        const object = await c.env.R2.get(key, {
            range: { offset: parsed.offset, length: parsed.length },
        });
        if (!object) {
            return errorResponse(c, 'Not Found', 'File tidak ditemukan', 404);
        }
        const headers = new Headers();
        object.writeHttpMetadata(headers);
        headers.set('etag', object.httpEtag);
        headers.set('Accept-Ranges', 'bytes');
        headers.set('Content-Range', `bytes ${parsed.offset}-${parsed.end}/${meta.size}`);
        headers.set('Content-Length', String(parsed.length));
        headers.set('Cache-Control', 'public, max-age=31536000');
        return new Response(object.body, { status: 206, headers });
    }

    const object = await c.env.R2.get(key);

    if (!object) {
        return errorResponse(c, 'Not Found', 'File tidak ditemukan', 404);
    }

    const headers = new Headers();
    object.writeHttpMetadata(headers);
    headers.set('etag', object.httpEtag);
    headers.set('Accept-Ranges', 'bytes');
    headers.set('Content-Length', String(object.size));
    headers.set('Cache-Control', 'public, max-age=31536000'); // 1 year cache

    return new Response(object.body, { headers });
});

// POST /api/upload/audio - Upload kajian audio recording (Admin penuh/Guru, max 80MB)
upload.post('/audio', authMiddleware, requireRole('admin', 'guru'), async (c) => {
    if (isLimitedAdmin(c.get('user'))) {
        return errorResponse(c, 'Forbidden', 'Akses admin terbatas tidak mencakup unggah rekaman kajian', 403);
    }
    const body = await c.req.parseBody();
    const file = body.file;

    if (!(file instanceof File)) {
        return errorResponse(c, 'Bad Request', 'File rekaman audio tidak ditemukan dalam form', 400);
    }

    const MAX_BYTES = 80 * 1024 * 1024;
    if (file.size > MAX_BYTES) {
        return errorResponse(c, 'Payload Too Large', 'Ukuran rekaman maksimal 80 MB', 413);
    }

    const dotIndex = file.name.lastIndexOf('.');
    const extension = dotIndex > 0 ? file.name.slice(dotIndex + 1).toLowerCase().replace(/[^a-z0-9]/g, '') : '';
    const isAllowedExt = extension in AUDIO_CONTENT_TYPES;
    const isAllowedMime =
        file.type.startsWith('audio/') ||
        file.type === 'video/mp4' ||
        file.type === 'video/webm' ||
        file.type === 'application/octet-stream';

    if (!isAllowedExt && (!file.type || !file.type.startsWith('audio/'))) {
        return errorResponse(c, 'Bad Request', 'Format audio harus MP3, M4A, AAC, WAV, OGG, OPUS, WebM, atau FLAC', 400);
    }
    if (file.type && !isAllowedMime && !isAllowedExt) {
        return errorResponse(c, 'Bad Request', 'Tipe file tidak didukung sebagai rekaman audio', 400);
    }

    const safeExt = isAllowedExt ? extension : 'mp3';
    const contentType = file.type && file.type.startsWith('audio/')
        ? file.type
        : AUDIO_CONTENT_TYPES[safeExt] || 'audio/mpeg';
    const key = `audio-${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${safeExt}`;

    await c.env.R2.put(key, file, {
        httpMetadata: { contentType },
    });

    const url = `/api/upload/${key}`;
    return successResponse(
        c,
        { key, url, name: file.name, size: file.size, contentType },
        'Rekaman kajian berhasil diunggah'
    );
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
