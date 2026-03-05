import { Hono } from 'hono';
import type { Env } from '../types/env.d';
import { authMiddleware } from '../middleware/auth.middleware';
import { successResponse } from '../utils/response';

const dashboard = new Hono<{ Bindings: Env }>();

// GET /api/dashboard/stats
dashboard.get('/stats', authMiddleware, async (c) => {
    const user = c.get('user');
    const today = new Date().toISOString().split('T')[0];

    if (user.role === 'admin') {
        const [totalSantri, santriPending, totalGuru, totalKitab, absensiHariIni, jurnalHariIni] = await Promise.all([
            c.env.DB.prepare("SELECT COUNT(*) as count FROM santri WHERE status = 'aktif'").first<{ count: number }>(),
            c.env.DB.prepare("SELECT COUNT(*) as count FROM santri WHERE status = 'pending'").first<{ count: number }>(),
            c.env.DB.prepare("SELECT COUNT(*) as count FROM guru g JOIN users u ON g.user_id = u.id WHERE u.status = 'active'").first<{ count: number }>(),
            c.env.DB.prepare('SELECT COUNT(*) as count FROM kitab').first<{ count: number }>(),
            c.env.DB.prepare('SELECT COUNT(*) as count FROM absensi WHERE tanggal = ?').bind(today).first<{ count: number }>(),
            c.env.DB.prepare('SELECT COUNT(*) as count FROM jurnal_pengajian WHERE tanggal = ?').bind(today).first<{ count: number }>(),
        ]);

        // Absensi breakdown today
        const absensiBreakdown = await c.env.DB.prepare(
            `SELECT sesi, status, COUNT(*) as count FROM absensi WHERE tanggal = ? GROUP BY sesi, status`
        ).bind(today).all();

        return successResponse(c, {
            total_santri: totalSantri?.count || 0,
            santri_pending: santriPending?.count || 0,
            total_guru: totalGuru?.count || 0,
            total_kitab: totalKitab?.count || 0,
            absensi_hari_ini: absensiHariIni?.count || 0,
            jurnal_hari_ini: jurnalHariIni?.count || 0,
            absensi_breakdown: absensiBreakdown.results,
        });
    }

    if (user.role === 'guru') {
        const guruData = await c.env.DB.prepare('SELECT id FROM guru WHERE user_id = ?')
            .bind(user.userId).first<{ id: number }>();

        if (!guruData) return successResponse(c, {});

        const [totalSantriDiajar, absensiHariIni, jurnalSaya, kitabDiajar] = await Promise.all([
            c.env.DB.prepare("SELECT COUNT(DISTINCT s.id) as count FROM santri s WHERE s.status = 'aktif'").first<{ count: number }>(),
            c.env.DB.prepare('SELECT COUNT(*) as count FROM absensi WHERE guru_id = ? AND tanggal = ?').bind(guruData.id, today).first<{ count: number }>(),
            c.env.DB.prepare('SELECT COUNT(*) as count FROM jurnal_pengajian WHERE guru_id = ?').bind(guruData.id).first<{ count: number }>(),
            c.env.DB.prepare(`SELECT gk.*, k.nama_kitab FROM guru_kitab gk JOIN kitab k ON gk.kitab_id = k.id WHERE gk.guru_id = ?`).bind(guruData.id).all(),
        ]);

        const recentJurnal = await c.env.DB.prepare(
            `SELECT j.*, k.nama_kitab FROM jurnal_pengajian j LEFT JOIN kitab k ON j.kitab_id = k.id
       WHERE j.guru_id = ? ORDER BY j.created_at DESC LIMIT 5`
        ).bind(guruData.id).all();

        return successResponse(c, {
            total_santri_diajar: totalSantriDiajar?.count || 0,
            absensi_hari_ini: absensiHariIni?.count || 0,
            jurnal_saya: jurnalSaya?.count || 0,
            kitab_diajar: kitabDiajar.results,
            recent_jurnal: recentJurnal.results,
        });
    }

    if (user.role === 'santri') {
        const santriData = await c.env.DB.prepare('SELECT id FROM santri WHERE user_id = ?')
            .bind(user.userId).first<{ id: number }>();

        if (!santriData) return successResponse(c, {});

        const rekapAbsensi = await c.env.DB.prepare(
            `SELECT 
        SUM(CASE WHEN status = 'hadir' THEN 1 ELSE 0 END) as hadir,
        SUM(CASE WHEN status = 'izin' THEN 1 ELSE 0 END) as izin,
        SUM(CASE WHEN status = 'sakit' THEN 1 ELSE 0 END) as sakit,
        SUM(CASE WHEN status = 'alfa' THEN 1 ELSE 0 END) as alfa
       FROM absensi WHERE santri_id = ?`
        ).bind(santriData.id).first();

        const jurnalTerbaru = await c.env.DB.prepare(
            `SELECT j.*, g.nama as guru_nama, k.nama_kitab FROM jurnal_pengajian j
       LEFT JOIN guru g ON j.guru_id = g.id LEFT JOIN kitab k ON j.kitab_id = k.id
       ORDER BY j.created_at DESC LIMIT 5`
        ).all();

        return successResponse(c, {
            rekap_absensi: rekapAbsensi || { hadir: 0, izin: 0, sakit: 0, alfa: 0 },
            jurnal_terbaru: jurnalTerbaru.results,
        });
    }

    return successResponse(c, {});
});

export default dashboard;
