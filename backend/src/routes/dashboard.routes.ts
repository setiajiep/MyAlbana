import { Hono } from 'hono';
import type { Env } from '../types/env.d';
import { authMiddleware } from '../middleware/auth.middleware';
import { successResponse, errorResponse } from '../utils/response';

const dashboard = new Hono<{ Bindings: Env }>();

// GET /api/dashboard/stats
dashboard.get('/stats', authMiddleware, async (c) => {
    try {
        const user = c.get('user');
        const today = new Date().toISOString().split('T')[0];
        const now = new Date();
        const currentTime = now.getHours().toString().padStart(2, '0') + ':' + now.getMinutes().toString().padStart(2, '0');

        // Helper: Get sessions safely
        const sessionsData = await c.env.DB.prepare('SELECT * FROM sesi WHERE aktif = 1 ORDER BY urutan').all();
        const sessions = sessionsData.results || [];
        const currentSession = sessions.find((s: any) => currentTime >= s.jam_mulai && currentTime <= s.jam_selesai);

        if (user.role === 'admin') {
            const [q1, q2, q3, q4, q5, q6, q7] = await Promise.all([
                c.env.DB.prepare("SELECT COUNT(*) as count FROM santri WHERE status = 'aktif'").first<{ count: number }>(),
                c.env.DB.prepare("SELECT COUNT(*) as count FROM santri WHERE status = 'pending'").first<{ count: number }>(),
                c.env.DB.prepare("SELECT COUNT(*) as count FROM guru g JOIN users u ON g.user_id = u.id WHERE u.status = 'active'").first<{ count: number }>(),
                c.env.DB.prepare('SELECT COUNT(*) as count FROM kitab').first<{ count: number }>(),
                c.env.DB.prepare('SELECT COUNT(*) as count FROM kelas').first<{ count: number }>(),
                c.env.DB.prepare('SELECT COUNT(*) as count FROM absensi WHERE tanggal = ?').bind(today).first<{ count: number }>(),
                c.env.DB.prepare('SELECT COUNT(*) as count FROM kegiatan WHERE tanggal = ?').bind(today).first<{ count: number }>(),
            ]);

            const recentActivitiesData = await c.env.DB.prepare(`
                SELECT k.*, kl.nama_kelas, ki.nama_kitab, g.nama as guru_nama
                FROM kegiatan k
                JOIN kelas kl ON k.kelas_id = kl.id
                JOIN kitab ki ON k.kitab_id = ki.id
                JOIN guru g ON k.guru_id = g.id
                ORDER BY k.created_at DESC LIMIT 5
            `).all();

            return successResponse(c, {
                total_santri: q1?.count || 0,
                santri_pending: q2?.count || 0,
                total_guru: q3?.count || 0,
                total_kitab: q4?.count || 0,
                total_kelas: q5?.count || 0,
                absensi_hari_ini: q6?.count || 0,
                jurnal_hari_ini: q7?.count || 0,
                recent_activities: recentActivitiesData.results || [],
                current_session: currentSession,
                sessions: sessions
            });
        }

        if (user.role === 'guru') {
            const guruData = await c.env.DB.prepare('SELECT id FROM guru WHERE user_id = ?')
                .bind(user.userId).first<{ id: number }>();

            if (!guruData) {
                return successResponse(c, {
                    total_santri_diajar: 0,
                    absensi_hari_ini: 0,
                    jurnal_saya: 0,
                    my_classes: [],
                    recent_activities: [],
                    current_session: currentSession,
                    sessions: sessions
                });
            }

            const [q1, q2, q3, myClassesData] = await Promise.all([
                c.env.DB.prepare("SELECT COUNT(DISTINCT s.id) as count FROM santri s JOIN kelas_santri ks ON s.id = ks.santri_id JOIN kelas_guru kg ON ks.kelas_id = kg.kelas_id WHERE kg.guru_id = ? AND s.status = 'aktif'").bind(guruData.id).first<{ count: number }>(),
                c.env.DB.prepare('SELECT COUNT(*) as count FROM absensi WHERE tanggal = ? AND kelas_id IN (SELECT kelas_id FROM kelas_guru WHERE guru_id = ?)').bind(today, guruData.id).first<{ count: number }>(),
                c.env.DB.prepare('SELECT COUNT(*) as count FROM kegiatan WHERE guru_id = ?').bind(guruData.id).first<{ count: number }>(),
                c.env.DB.prepare(`
                    SELECT kg.*, k.nama_kelas, ki.nama_kitab 
                    FROM kelas_guru kg 
                    JOIN kelas k ON kg.kelas_id = k.id 
                    LEFT JOIN kitab ki ON kg.kitab_id = ki.id
                    WHERE kg.guru_id = ?
                `).bind(guruData.id).all(),
            ]);

            const recentActivitiesData = await c.env.DB.prepare(`
                SELECT k.*, ki.nama_kitab, kl.nama_kelas 
                FROM kegiatan k 
                JOIN kitab ki ON k.kitab_id = ki.id
                JOIN kelas kl ON k.kelas_id = kl.id
                WHERE k.guru_id = ? ORDER BY k.created_at DESC LIMIT 5
            `).bind(guruData.id).all();

            return successResponse(c, {
                total_santri_diajar: q1?.count || 0,
                absensi_hari_ini: q2?.count || 0,
                jurnal_saya: q3?.count || 0,
                my_classes: myClassesData.results || [],
                recent_activities: recentActivitiesData.results || [],
                current_session: currentSession,
                sessions: sessions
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
            SUM(CASE WHEN status = 'alfa' THEN 1 ELSE 0 END) as alfa,
            SUM(CASE WHEN status = 'cuti' THEN 1 ELSE 0 END) as cuti
           FROM absensi WHERE santri_id = ?`
            ).bind(santriData.id).first();

            const recentActivitiesData = await c.env.DB.prepare(`
                SELECT k.*, kl.nama_kelas, ki.nama_kitab, g.nama as guru_nama
                FROM kegiatan k
                JOIN kelas kl ON k.kelas_id = kl.id
                JOIN kitab ki ON k.kitab_id = ki.id
                JOIN guru g ON k.guru_id = g.id
                WHERE k.kelas_id IN (SELECT kelas_id FROM kelas_santri WHERE santri_id = ? AND status = 'aktif')
                ORDER BY k.created_at DESC LIMIT 5
            `).bind(santriData.id).all();

            return successResponse(c, {
                rekap_absensi: rekapAbsensi || { hadir: 0, izin: 0, sakit: 0, alfa: 0, cuti: 0 },
                recent_activities: recentActivitiesData.results || [],
                jurnal_terbaru: recentActivitiesData.results || [],
                current_session: currentSession,
                sessions: sessions
            });
        }

        return successResponse(c, {});
    } catch (err: any) {
        console.error('Dashboard Stats Error:', err);
        return errorResponse(c, 'INTERNAL_ERROR', err.message, 500);
    }
});

export default dashboard;
