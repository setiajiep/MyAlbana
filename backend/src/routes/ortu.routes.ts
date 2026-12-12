import { Hono } from 'hono';
import type { Env } from '../types/env.d';
import { successResponse, errorResponse } from '../utils/response';

const ortu = new Hono<{ Bindings: Env }>();

// POST /api/ortu/lookup - Portal Orang Tua (read-only via kode akses anak)
ortu.post('/lookup', async (c) => {
    const body = await c.req.json().catch(() => ({}));
    const kode = String(body.kode_akses || '').trim().toUpperCase();
    const bulan = String(body.bulan || new Date().toISOString().substring(0, 7)).trim();

    if (!kode) {
        return errorResponse(c, 'Validation Error', 'Kode akses anak wajib diisi', 422);
    }

    const santri = await c.env.DB.prepare(
        `SELECT s.id, s.nama, s.wali, s.desa, s.daerah, s.kode_akses,
                kl.nama_kelas, kl.gedung
         FROM santri s
         LEFT JOIN kelas_santri ks ON s.id = ks.santri_id AND ks.status = 'aktif'
         LEFT JOIN kelas kl ON ks.kelas_id = kl.id
         WHERE UPPER(TRIM(s.kode_akses)) = ? AND s.status = 'aktif'
         LIMIT 1`
    ).bind(kode).first<any>();

    if (!santri) {
        return errorResponse(c, 'Not Found', 'Kode akses tidak ditemukan atau santri belum aktif', 404);
    }

    const summary = await c.env.DB.prepare(
        `SELECT
            SUM(CASE WHEN status = 'hadir' THEN 1 ELSE 0 END) as hadir,
            SUM(CASE WHEN status = 'izin' THEN 1 ELSE 0 END) as izin,
            SUM(CASE WHEN status = 'sakit' THEN 1 ELSE 0 END) as sakit,
            SUM(CASE WHEN status = 'alfa' THEN 1 ELSE 0 END) as alfa,
            SUM(CASE WHEN status = 'cuti' THEN 1 ELSE 0 END) as cuti,
            COUNT(id) as total
         FROM absensi
         WHERE santri_id = ? AND strftime('%Y-%m', tanggal) = ?`
    ).bind(santri.id, bulan).first<any>();

    const riwayat = await c.env.DB.prepare(
        `SELECT a.tanggal, a.status, a.waktu_absen, ses.nama_sesi, kl.nama_kelas
         FROM absensi a
         JOIN sesi ses ON a.sesi_id = ses.id
         JOIN kelas kl ON a.kelas_id = kl.id
         WHERE a.santri_id = ? AND strftime('%Y-%m', a.tanggal) = ?
         ORDER BY a.tanggal DESC, a.sesi_id ASC
         LIMIT 120`
    ).bind(santri.id, bulan).all();

    const izin = await c.env.DB.prepare(
        `SELECT id, jenis, tanggal_mulai, tanggal_selesai, keterangan
         FROM izin_santri
         WHERE santri_id = ?
         ORDER BY tanggal_mulai DESC
         LIMIT 20`
    ).bind(santri.id).all();

    const h = Number(summary?.hadir || 0);
    const t = Number(summary?.total || 0);

    return successResponse(c, {
        santri,
        bulan,
        summary: {
            hadir: h,
            izin: Number(summary?.izin || 0),
            sakit: Number(summary?.sakit || 0),
            alfa: Number(summary?.alfa || 0),
            cuti: Number(summary?.cuti || 0),
            total: t,
            pct: t > 0 ? Math.round((h / t) * 100) : 0,
        },
        riwayat: riwayat.results,
        izin: izin.results,
    });
});

export default ortu;
