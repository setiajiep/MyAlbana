import { Hono } from 'hono';
import type { Env } from '../types/env.d';
import { authMiddleware, requireRole } from '../middleware/auth.middleware';
import { successResponse, errorResponse } from '../utils/response';

const jadwalTerobosan = new Hono<{ Bindings: Env }>();

// ========================
// JADWAL MENGAJAR
// ========================

// GET /api/kelas/:id/jadwal-mengajar
jadwalTerobosan.get('/:id/jadwal-mengajar', authMiddleware, async (c) => {
    const kelas_id = parseInt(c.req.param('id'));
    const { periode_id, guru_id, tanggal_mulai, tanggal_selesai } = c.req.query();

    let where = 'WHERE jm.kelas_id = ?';
    const params: any[] = [kelas_id];

    if (periode_id && periode_id !== 'all' && !isNaN(Number(periode_id))) {
        where += ' AND jm.periode_id = ?';
        params.push(Number(periode_id));
    }
    if (guru_id && !isNaN(Number(guru_id))) {
        where += ' AND jm.guru_id = ?';
        params.push(Number(guru_id));
    }
    if (tanggal_mulai) {
        where += ' AND jm.tanggal >= ?';
        params.push(tanggal_mulai);
    }
    if (tanggal_selesai) {
        where += ' AND jm.tanggal <= ?';
        params.push(tanggal_selesai);
    }

    const results = await c.env.DB.prepare(
        `SELECT jm.*, g.nama as nama_guru, s.nama_sesi, s.urutan as sesi_urutan
         FROM jadwal_mengajar jm
         JOIN guru g ON jm.guru_id = g.id
         JOIN sesi s ON jm.sesi_id = s.id
         ${where}
         ORDER BY jm.tanggal ASC, s.urutan ASC`
    ).bind(...params).all();

    return successResponse(c, results.results);
});

// POST /api/kelas/:id/jadwal-mengajar
jadwalTerobosan.post('/:id/jadwal-mengajar', authMiddleware, requireRole('admin'), async (c) => {
    const kelas_id = parseInt(c.req.param('id'));
    const { periode_id, tanggal, sesi_id, guru_id, target_halaman, catatan } = await c.req.json();

    if (!tanggal || !sesi_id || !guru_id) {
        return errorResponse(c, 'Validation Error', 'Tanggal, sesi, dan guru wajib diisi', 422);
    }

    let resolvedPeriodeId = periode_id ? Number(periode_id) : null;
    if (!resolvedPeriodeId) {
        const active = await c.env.DB.prepare(
            "SELECT id FROM kelas_kitab WHERE kelas_id = ? ORDER BY CASE WHEN status = 'aktif' THEN 0 ELSE 1 END, tahun DESC, start_date DESC LIMIT 1"
        ).bind(kelas_id).first<{ id: number }>();
        resolvedPeriodeId = active?.id || null;
    }

    await c.env.DB.prepare(
        `INSERT INTO jadwal_mengajar (kelas_id, periode_id, tanggal, sesi_id, guru_id, target_halaman, catatan)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(kelas_id, periode_id, tanggal, sesi_id)
         DO UPDATE SET guru_id = excluded.guru_id, target_halaman = excluded.target_halaman, catatan = excluded.catatan`
    ).bind(
        kelas_id, resolvedPeriodeId, tanggal, Number(sesi_id), Number(guru_id),
        Number(target_halaman) || 0, catatan || null
    ).run();

    return successResponse(c, null, 'Jadwal mengajar berhasil disimpan', 201);
});

// DELETE /api/kelas/:id/jadwal-mengajar/:item_id
jadwalTerobosan.delete('/:id/jadwal-mengajar/:item_id', authMiddleware, requireRole('admin'), async (c) => {
    const item_id = parseInt(c.req.param('item_id'));
    await c.env.DB.prepare('DELETE FROM jadwal_mengajar WHERE id = ?').bind(item_id).run();
    return successResponse(c, null, 'Jadwal mengajar dihapus');
});

// ========================
// LEMBAR TEROBOSAN
// ========================

// GET /api/kelas/:id/terobosan
jadwalTerobosan.get('/:id/terobosan', authMiddleware, async (c) => {
    const kelas_id = parseInt(c.req.param('id'));
    const { periode_id, guru_id } = c.req.query();

    let where = 'WHERE lt.kelas_id = ?';
    const params: any[] = [kelas_id];

    if (periode_id && periode_id !== 'all' && !isNaN(Number(periode_id))) {
        where += ' AND lt.periode_id = ?';
        params.push(Number(periode_id));
    }
    if (guru_id && !isNaN(Number(guru_id))) {
        where += ' AND lt.guru_id = ?';
        params.push(Number(guru_id));
    }

    const results = await c.env.DB.prepare(
        `SELECT lt.*, g.nama as nama_guru, g.nomor_whatsapp as guru_whatsapp, s.nama_sesi, s.urutan as sesi_urutan
         FROM lembar_terobosan lt
         JOIN guru g ON lt.guru_id = g.id
         JOIN sesi s ON lt.sesi_id = s.id
         ${where}
         ORDER BY lt.tanggal DESC, s.urutan DESC, lt.id DESC`
    ).bind(...params).all();

    return successResponse(c, results.results);
});

// POST /api/kelas/:id/terobosan
jadwalTerobosan.post('/:id/terobosan', authMiddleware, requireRole('admin', 'guru'), async (c) => {
    const kelas_id = parseInt(c.req.param('id'));
    const user = c.get('user');
    const body = await c.req.json();
    const { periode_id, tanggal, sesi_id, jilid, hadits_dari, hadits_sampai, keterangan } = body;
    let { guru_id } = body;

    if (user.role === 'guru') {
        const g = await c.env.DB.prepare('SELECT id FROM guru WHERE user_id = ?').bind(user.userId).first<{ id: number }>();
        if (!g) return errorResponse(c, 'Not Found', 'Profil guru tidak ditemukan', 404);
        guru_id = g.id;
    }

    if (!tanggal || !sesi_id || !guru_id || !hadits_dari || !hadits_sampai) {
        return errorResponse(c, 'Validation Error', 'Tanggal, sesi, guru, dan nomor hadits wajib diisi', 422);
    }

    let resolvedPeriodeId = periode_id ? Number(periode_id) : null;
    if (!resolvedPeriodeId) {
        const active = await c.env.DB.prepare(
            "SELECT id FROM kelas_kitab WHERE kelas_id = ? ORDER BY CASE WHEN status = 'aktif' THEN 0 ELSE 1 END, tahun DESC, start_date DESC LIMIT 1"
        ).bind(kelas_id).first<{ id: number }>();
        resolvedPeriodeId = active?.id || null;
    }

    await c.env.DB.prepare(
        `INSERT INTO lembar_terobosan (kelas_id, periode_id, tanggal, sesi_id, guru_id, jilid, hadits_dari, hadits_sampai, keterangan)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
        kelas_id, resolvedPeriodeId, tanggal, Number(sesi_id), Number(guru_id),
        Number(jilid) || 1, Number(hadits_dari), Number(hadits_sampai), keterangan || null
    ).run();

    return successResponse(c, null, 'Lembar terobosan berhasil disimpan', 201);
});

// DELETE /api/kelas/:id/terobosan/:item_id
jadwalTerobosan.delete('/:id/terobosan/:item_id', authMiddleware, requireRole('admin', 'guru'), async (c) => {
    const item_id = parseInt(c.req.param('item_id'));
    await c.env.DB.prepare('DELETE FROM lembar_terobosan WHERE id = ?').bind(item_id).run();
    return successResponse(c, null, 'Catatan terobosan dihapus');
});

export default jadwalTerobosan;
