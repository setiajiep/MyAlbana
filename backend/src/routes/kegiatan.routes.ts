import { Hono } from 'hono';
import type { Env } from '../types/env.d';
import { authMiddleware, requireRole } from '../middleware/auth.middleware';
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
        const periode = await c.env.DB.prepare(
            'SELECT kelas_id, kitab_id, start_date, target_date FROM kelas_kitab WHERE id = ?'
        ).bind(Number(periode_id)).first<{ kelas_id: number; kitab_id: number; start_date: string | null; target_date: string | null }>();
        if (periode) {
            where += ' AND k.kelas_id = ? AND k.kitab_id = ?';
            params.push(periode.kelas_id, periode.kitab_id);
            if (periode.start_date) { where += ' AND k.tanggal >= ?'; params.push(periode.start_date); }
            if (periode.target_date) { where += ' AND k.tanggal <= ?'; params.push(periode.target_date); }
        }
    }

    if (user.role === 'santri') {
        where += ' AND k.kelas_id IN (SELECT kelas_id FROM kelas_santri WHERE santri_id = (SELECT id FROM santri WHERE user_id = ?) AND status = "aktif")';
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
        SELECT k.*, kl.nama_kelas, s.nama_sesi, g.nama as nama_guru, kt.nama_kitab
        FROM kegiatan k
        JOIN kelas kl ON k.kelas_id = kl.id
        JOIN sesi s ON k.sesi_id = s.id
        JOIN guru g ON k.guru_id = g.id
        JOIN kitab kt ON k.kitab_id = kt.id
        ${where}
        ORDER BY k.tanggal DESC, s.jam_mulai DESC
    `).bind(...params).all();

    return successResponse(c, results.results);
});

// POST /api/kegiatan - Admin, Guru
kegiatan.post('/', authMiddleware, requireRole('admin', 'guru'), async (c) => {
    const user = c.get('user');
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

    const result = await c.env.DB.prepare(
        `INSERT INTO kegiatan (tanggal, kelas_id, sesi_id, guru_id, kitab_id, jilid, halaman, catatan) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(tanggal, kelas_id, sesi_id, guru_id, kitab_id, jilid, halaman, catatan || null).run();

    return successResponse(c, { id: result.meta.last_row_id }, 'Jurnal kegiatan berhasil dicatat');
});

export default kegiatan;
