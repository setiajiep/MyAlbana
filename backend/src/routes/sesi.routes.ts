import { Hono } from 'hono';
import type { Env } from '../types/env.d';
import { authMiddleware, requireRole } from '../middleware/auth.middleware';
import { successResponse, errorResponse } from '../utils/response';

const sesi = new Hono<{ Bindings: Env }>();

// GET /api/sesi - Admin, Guru (untuk input jurnal/absensi)
sesi.get('/', authMiddleware, async (c) => {
    const results = await c.env.DB.prepare(
        'SELECT * FROM sesi ORDER BY urutan ASC'
    ).all();
    return successResponse(c, results.results);
});

// POST /api/sesi - Admin only
sesi.post('/', authMiddleware, requireRole('admin'), async (c) => {
    const {
        nama_sesi, jam_mulai, jam_selesai, aktif, urutan,
        jadwal_tipe = 'harian', jadwal_nilai = '',
        absen_mulai = null, absen_batas_tepat = null
    } = await c.req.json();
    if (!nama_sesi || !jam_mulai || !jam_selesai) {
        return errorResponse(c, 'Validation Error', 'Nama sesi, jam mulai, dan jam selesai wajib diisi', 422);
    }

    const result = await c.env.DB.prepare(
        'INSERT INTO sesi (nama_sesi, jam_mulai, jam_selesai, aktif, urutan, jadwal_tipe, jadwal_nilai, absen_mulai, absen_batas_tepat) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).bind(
        nama_sesi, jam_mulai, jam_selesai,
        aktif !== undefined ? aktif : 1, urutan || 0,
        jadwal_tipe, String(jadwal_nilai || ''),
        absen_mulai ? String(absen_mulai).trim() : null,
        absen_batas_tepat ? String(absen_batas_tepat).trim() : null
    ).run();

    return successResponse(c, { id: result.meta.last_row_id }, 'Sesi berhasil dibuat');
});

// PUT /api/sesi/:id - Admin only
sesi.put('/:id', authMiddleware, requireRole('admin'), async (c) => {
    const id = parseInt(c.req.param('id'));
    const {
        nama_sesi, jam_mulai, jam_selesai, aktif, urutan,
        jadwal_tipe = 'harian', jadwal_nilai = '',
        absen_mulai = null, absen_batas_tepat = null
    } = await c.req.json();

    await c.env.DB.prepare(
        'UPDATE sesi SET nama_sesi = ?, jam_mulai = ?, jam_selesai = ?, aktif = ?, urutan = ?, jadwal_tipe = ?, jadwal_nilai = ?, absen_mulai = ?, absen_batas_tepat = ? WHERE id = ?'
    ).bind(
        nama_sesi, jam_mulai, jam_selesai, aktif, urutan || 0,
        jadwal_tipe, String(jadwal_nilai || ''),
        absen_mulai ? String(absen_mulai).trim() : null,
        absen_batas_tepat ? String(absen_batas_tepat).trim() : null,
        id
    ).run();

    return successResponse(c, null, 'Sesi berhasil diperbarui');
});

// DELETE /api/sesi/:id - Admin only
sesi.delete('/:id', authMiddleware, requireRole('admin'), async (c) => {
    const id = parseInt(c.req.param('id'));

    // Check usage in kegiatan or absensi
    const usedInKegiatan = await c.env.DB.prepare('SELECT COUNT(*) as count FROM kegiatan WHERE sesi_id = ?').bind(id).first<{ count: number }>();
    const usedInAbsensi = await c.env.DB.prepare('SELECT COUNT(*) as count FROM absensi WHERE sesi_id = ?').bind(id).first<{ count: number }>();

    if ((usedInKegiatan?.count || 0) > 0 || (usedInAbsensi?.count || 0) > 0) {
        return errorResponse(c, 'Bad Request', 'Sesi sudah digunakan dalam data kegiatan atau absensi');
    }

    await c.env.DB.prepare('DELETE FROM sesi WHERE id = ?').bind(id).run();
    return successResponse(c, null, 'Sesi berhasil dihapus');
});

export default sesi;
