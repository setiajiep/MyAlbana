import { Hono } from 'hono';
import type { Env } from '../types/env.d';
import { authMiddleware, requireRole, isLimitedAdmin } from '../middleware/auth.middleware';
import { successResponse, errorResponse } from '../utils/response';

const kegiatan = new Hono<{ Bindings: Env }>();

// GET /api/kegiatan - Admin, Guru (list based on filter), Santri (their own class)
kegiatan.get('/', authMiddleware, async (c) => {
    const user = c.get('user');
    const query = c.req.query();
    const { tanggal, kelas_id, guru_id, periode_id } = query;

    let where = 'WHERE 1=1';
    const params: any[] = [];

    if (periode_id && periode_id !== 'all') {
        const parsedPeriodeId = Number(periode_id);
        if (Number.isNaN(parsedPeriodeId) || parsedPeriodeId <= 0) {
            return errorResponse(c, 'Validation Error', 'periode_id tidak valid', 400);
        }
        const periode = await c.env.DB.prepare(
            'SELECT kelas_id, kitab_id, start_date, target_date FROM kelas_kitab WHERE id = ?'
        ).bind(parsedPeriodeId).first<{ kelas_id: number; kitab_id: number; start_date: string | null; target_date: string | null }>();
        if (!periode) {
            return successResponse(c, []);
        }
        where += ' AND k.kelas_id = ? AND k.kitab_id = ?';
        params.push(periode.kelas_id, periode.kitab_id);
        if (periode.start_date) { where += ' AND k.tanggal >= ?'; params.push(periode.start_date); }
        if (periode.target_date) { where += ' AND k.tanggal <= ?'; params.push(periode.target_date); }
    }

    if (user.role === 'santri') {
        where += " AND k.kelas_id IN (SELECT kelas_id FROM kelas_santri WHERE santri_id = (SELECT id FROM santri WHERE user_id = ?) AND status = 'aktif')";
        params.push(user.userId);
    } else if (user.role === 'guru') {
        // Guru can see all or specific
        if (kelas_id) { where += ' AND k.kelas_id = ?'; params.push(kelas_id); }
        if (guru_id) { where += ' AND k.guru_id = ?'; params.push(guru_id); }
    } else {
        // Admin
        if (kelas_id) { where += ' AND k.kelas_id = ?'; params.push(kelas_id); }
        if (guru_id) { where += ' AND k.guru_id = ?'; params.push(guru_id); }
    }

    if (tanggal) { where += ' AND k.tanggal = ?'; params.push(tanggal); }

    const results = await c.env.DB.prepare(`
        SELECT k.*, kl.nama_kelas, s.nama_sesi, g.nama as nama_guru, g.user_id as guru_user_id, kt.nama_kitab
        FROM kegiatan k
        LEFT JOIN kelas kl ON k.kelas_id = kl.id
        LEFT JOIN sesi s ON k.sesi_id = s.id
        LEFT JOIN guru g ON k.guru_id = g.id
        LEFT JOIN kitab kt ON k.kitab_id = kt.id
        ${where}
        ORDER BY k.tanggal DESC, s.jam_mulai DESC, k.id DESC
    `).bind(...params).all();

    return successResponse(c, results.results);
});

function parseOptionalPositiveInt(value: unknown): { ok: true; value: number | null } | { ok: false } {
    if (value === undefined || value === null || String(value).trim() === '') {
        return { ok: true, value: null };
    }
    const raw = String(value).trim();
    if (!/^\d+$/.test(raw)) return { ok: false };
    const n = Number(raw);
    if (!Number.isSafeInteger(n) || n < 1) return { ok: false };
    return { ok: true, value: n };
}

function parseOptionalAudioFields(body: Record<string, unknown>): {
    error?: string;
    audio_url: string | null;
    audio_name: string | null;
    audio_duration: number | null;
} {
    const rawUrl = typeof body.audio_url === 'string' ? body.audio_url.trim() : '';
    if (rawUrl && !/^(\/api\/upload\/|https?:\/\/)/i.test(rawUrl)) {
        return {
            error: 'URL rekaman harus hasil unggahan atau tautan http/https yang valid',
            audio_url: null,
            audio_name: null,
            audio_duration: null,
        };
    }
    const rawName = typeof body.audio_name === 'string' ? body.audio_name.trim().slice(0, 200) : '';
    let duration: number | null = null;
    if (body.audio_duration !== undefined && body.audio_duration !== null && String(body.audio_duration).trim() !== '') {
        const d = Number(body.audio_duration);
        if (Number.isFinite(d) && d >= 0) {
            duration = Math.round(d);
        }
    }
    return {
        audio_url: rawUrl || null,
        audio_name: rawUrl ? (rawName || null) : null,
        audio_duration: rawUrl ? duration : null,
    };
}

// POST /api/kegiatan - Admin (full), Guru
kegiatan.post('/', authMiddleware, requireRole('admin', 'guru'), async (c) => {
    const user = c.get('user');
    if (isLimitedAdmin(user)) {
        return errorResponse(c, 'Forbidden', 'Akses admin terbatas tidak mencakup modul jurnal kegiatan', 403);
    }
    const body = await c.req.json();
    const { tanggal, kelas_id, sesi_id, kitab_id, jilid, halaman, catatan } = body;
    let { guru_id } = body;

    // If guru is posting, use their own ID
    if (user.role === 'guru') {
        const guruRecord = await c.env.DB.prepare('SELECT id FROM guru WHERE user_id = ?').bind(user.userId).first<{ id: number }>();
        if (!guruRecord) return errorResponse(c, 'Forbidden', 'Data guru tidak ditemukan');
        guru_id = guruRecord.id;
    }

    if (!tanggal || !kelas_id || !sesi_id || !guru_id || !kitab_id || !jilid || !halaman) {
        return errorResponse(c, 'Validation Error', 'Field wajib (tanggal, kelas, sesi, guru, kitab, jilid, halaman) harus diisi', 422);
    }
    const halamanStr = String(halaman).trim();
    if (!/^\d+$/.test(halamanStr) || Number(halamanStr) < 1) {
        return errorResponse(c, 'Validation Error', 'Halaman harus berupa 1 angka halaman terakhir yang dikaji (contoh: 45), bukan rentang', 422);
    }

    const hDari = parseOptionalPositiveInt(body.hadits_dari);
    const hSampai = parseOptionalPositiveInt(body.hadits_sampai);
    if (!hDari.ok || !hSampai.ok) {
        return errorResponse(c, 'Validation Error', 'Nomor hadits harus berupa angka bulat positif', 422);
    }
    if (hDari.value !== null && hSampai.value !== null && hSampai.value < hDari.value) {
        return errorResponse(c, 'Validation Error', 'No. Hadits akhir tidak boleh lebih kecil dari No. Hadits awal', 422);
    }

    const audio = parseOptionalAudioFields(body);
    if (audio.error) {
        return errorResponse(c, 'Validation Error', audio.error, 422);
    }

    const dup = await c.env.DB.prepare(
        `SELECT id FROM kegiatan
         WHERE tanggal = ? AND kelas_id = ? AND sesi_id = ? AND kitab_id = ? AND jilid = ?`
    ).bind(tanggal, kelas_id, sesi_id, kitab_id, jilid).first<{ id: number }>();
    if (dup) {
        return errorResponse(c, 'Conflict', 'Jurnal untuk tanggal, kelas, sesi, kitab, dan jilid tersebut sudah tercatat', 409);
    }

    const result = await c.env.DB.prepare(
        `INSERT INTO kegiatan (tanggal, kelas_id, sesi_id, guru_id, kitab_id, jilid, halaman, hadits_dari, hadits_sampai, audio_url, audio_name, audio_duration, catatan) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
        tanggal, kelas_id, sesi_id, guru_id, kitab_id, jilid, halamanStr,
        hDari.value, hSampai.value, audio.audio_url, audio.audio_name, audio.audio_duration,
        catatan ? String(catatan).trim() : null
    ).run();

    return successResponse(c, { id: result.meta.last_row_id }, 'Jurnal kegiatan berhasil dicatat');
});

async function authorizeKegiatanOwner(
    db: Env['DB'],
    user: { userId: number; role: string },
    guruId: number
): Promise<string | null> {
    if (user.role !== 'guru') return null;
    const guruRecord = await db.prepare('SELECT id FROM guru WHERE user_id = ?').bind(user.userId).first<{ id: number }>();
    if (!guruRecord || guruRecord.id !== guruId) {
        return 'Anda hanya dapat mengubah atau menghapus jurnal milik sendiri';
    }
    return null;
}

// PUT /api/kegiatan/:id - Admin (full), Guru (own)
kegiatan.put('/:id', authMiddleware, requireRole('admin', 'guru'), async (c) => {
    const id = parseInt(c.req.param('id'), 10);
    if (Number.isNaN(id)) return errorResponse(c, 'Validation Error', 'ID jurnal tidak valid', 400);

    const user = c.get('user');
    if (isLimitedAdmin(user)) {
        return errorResponse(c, 'Forbidden', 'Akses admin terbatas tidak mencakup modul jurnal kegiatan', 403);
    }

    const existing = await c.env.DB.prepare('SELECT id, guru_id FROM kegiatan WHERE id = ?')
        .bind(id).first<{ id: number; guru_id: number }>();
    if (!existing) return errorResponse(c, 'Not Found', 'Jurnal kegiatan tidak ditemukan', 404);

    const authErr = await authorizeKegiatanOwner(c.env.DB, user, existing.guru_id);
    if (authErr) return errorResponse(c, 'Forbidden', authErr, 403);

    const body = await c.req.json();
    const { tanggal, kelas_id, sesi_id, kitab_id, jilid, halaman, catatan } = body;
    const guru_id = user.role === 'admin' && body.guru_id ? body.guru_id : existing.guru_id;

    if (!tanggal || !kelas_id || !sesi_id || !guru_id || !kitab_id || !jilid || !halaman) {
        return errorResponse(c, 'Validation Error', 'Field wajib (tanggal, kelas, sesi, guru, kitab, jilid, halaman) harus diisi', 422);
    }
    const halamanStr = String(halaman).trim();
    if (!/^\d+$/.test(halamanStr) || Number(halamanStr) < 1) {
        return errorResponse(c, 'Validation Error', 'Halaman harus berupa 1 angka halaman terakhir yang dikaji (contoh: 45), bukan rentang', 422);
    }

    const hDari = parseOptionalPositiveInt(body.hadits_dari);
    const hSampai = parseOptionalPositiveInt(body.hadits_sampai);
    if (!hDari.ok || !hSampai.ok) {
        return errorResponse(c, 'Validation Error', 'Nomor hadits harus berupa angka bulat positif', 422);
    }
    if (hDari.value !== null && hSampai.value !== null && hSampai.value < hDari.value) {
        return errorResponse(c, 'Validation Error', 'No. Hadits akhir tidak boleh lebih kecil dari No. Hadits awal', 422);
    }

    const audio = parseOptionalAudioFields(body);
    if (audio.error) {
        return errorResponse(c, 'Validation Error', audio.error, 422);
    }

    const dup = await c.env.DB.prepare(
        `SELECT id FROM kegiatan
         WHERE tanggal = ? AND kelas_id = ? AND sesi_id = ? AND kitab_id = ? AND jilid = ? AND id != ?`
    ).bind(tanggal, kelas_id, sesi_id, kitab_id, jilid, id).first<{ id: number }>();
    if (dup) {
        return errorResponse(c, 'Conflict', 'Jurnal lain dengan tanggal, kelas, sesi, kitab, dan jilid yang sama sudah ada', 409);
    }

    await c.env.DB.prepare(
        `UPDATE kegiatan
         SET tanggal = ?, kelas_id = ?, sesi_id = ?, guru_id = ?, kitab_id = ?, jilid = ?, halaman = ?,
             hadits_dari = ?, hadits_sampai = ?, audio_url = ?, audio_name = ?, audio_duration = ?, catatan = ?
         WHERE id = ?`
    ).bind(
        tanggal, kelas_id, sesi_id, guru_id, kitab_id, jilid, halamanStr,
        hDari.value, hSampai.value, audio.audio_url, audio.audio_name, audio.audio_duration,
        catatan ? String(catatan).trim() : null, id
    ).run();

    return successResponse(c, null, 'Jurnal kegiatan berhasil diperbarui');
});

// DELETE /api/kegiatan/:id - Admin (full), Guru (own)
kegiatan.delete('/:id', authMiddleware, requireRole('admin', 'guru'), async (c) => {
    const id = parseInt(c.req.param('id'), 10);
    if (Number.isNaN(id)) return errorResponse(c, 'Validation Error', 'ID jurnal tidak valid', 400);

    const user = c.get('user');
    if (isLimitedAdmin(user)) {
        return errorResponse(c, 'Forbidden', 'Akses admin terbatas tidak mencakup modul jurnal kegiatan', 403);
    }

    const existing = await c.env.DB.prepare('SELECT id, guru_id FROM kegiatan WHERE id = ?')
        .bind(id).first<{ id: number; guru_id: number }>();
    if (!existing) return errorResponse(c, 'Not Found', 'Jurnal kegiatan tidak ditemukan', 404);

    const authErr = await authorizeKegiatanOwner(c.env.DB, user, existing.guru_id);
    if (authErr) return errorResponse(c, 'Forbidden', authErr, 403);

    await c.env.DB.prepare('DELETE FROM kegiatan WHERE id = ?').bind(id).run();
    return successResponse(c, null, 'Jurnal kegiatan berhasil dihapus');
});

export default kegiatan;
