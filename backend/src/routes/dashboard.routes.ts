import { Hono } from 'hono';
import type { Env } from '../types/env.d';
import { authMiddleware } from '../middleware/auth.middleware';
import { successResponse, errorResponse } from '../utils/response';

const dashboard = new Hono<{ Bindings: Env }>();

function getWibNow() {
    const wib = new Date(Date.now() + 7 * 60 * 60 * 1000);
    return {
        today: wib.toISOString().split('T')[0],
        currentTime: wib.toISOString().slice(11, 16),
    };
}

// GET /api/dashboard/stats
dashboard.get('/stats', authMiddleware, async (c) => {
    try {
        const user = c.get('user');
        const { today, currentTime } = getWibNow();

        const [sessionsData, activePeriode] = await Promise.all([
            c.env.DB.prepare('SELECT * FROM sesi WHERE aktif = 1 ORDER BY urutan').all(),
            c.env.DB.prepare(`
                SELECT kk.*, k.nama_kelas, kt.nama_kitab, kt.jumlah_jilid
                FROM kelas_kitab kk
                JOIN kelas k ON kk.kelas_id = k.id
                JOIN kitab kt ON kk.kitab_id = kt.id
                ORDER BY CASE WHEN kk.status = 'aktif' THEN 0 ELSE 1 END, kk.tahun DESC, kk.start_date DESC
                LIMIT 1
            `).first<{
                id: number;
                kelas_id: number;
                kitab_id: number;
                total_halaman: number;
                start_date: string | null;
                target_date: string | null;
                keterangan: string | null;
                tahun: number | null;
                status: string;
                nama_kelas: string;
                nama_kitab: string;
                jumlah_jilid: number;
            }>(),
        ]);

        const sessions = sessionsData.results || [];
        const currentSession = sessions.find((s: any) => currentTime >= s.jam_mulai && currentTime <= s.jam_selesai) || null;

        const periodeId = activePeriode?.id || 0;
        const periodeKelasId = activePeriode?.kelas_id || 1;
        const periodeKitabId = activePeriode?.kitab_id || 0;
        const periodeStartDate = activePeriode?.start_date || '1970-01-01';

        const [todayScheduleRes, jadwalCountRes, jurnalPeriodeRes] = await Promise.all([
            periodeId
                ? c.env.DB.prepare(`
                    SELECT jm.id, jm.sesi_id, jm.guru_id, jm.target_halaman, s.nama_sesi, s.jam_mulai, s.jam_selesai, g.nama as nama_guru
                    FROM jadwal_mengajar jm
                    JOIN sesi s ON jm.sesi_id = s.id
                    JOIN guru g ON jm.guru_id = g.id
                    WHERE jm.periode_id = ? AND jm.tanggal = ?
                    ORDER BY s.urutan ASC
                `).bind(periodeId, today).all()
                : Promise.resolve({ results: [] }),
            periodeId
                ? c.env.DB.prepare('SELECT COUNT(*) as total, SUM(CASE WHEN tanggal < ? THEN 1 ELSE 0 END) as selesai FROM jadwal_mengajar WHERE periode_id = ?')
                    .bind(today, periodeId).first<{ total: number; selesai: number }>()
                : Promise.resolve({ total: 0, selesai: 0 }),
            periodeKitabId
                ? c.env.DB.prepare('SELECT COUNT(*) as total FROM kegiatan WHERE kelas_id = ? AND kitab_id = ? AND tanggal >= ?')
                    .bind(periodeKelasId, periodeKitabId, periodeStartDate).first<{ total: number }>()
                : Promise.resolve({ total: 0 }),
        ]);

        const todaySchedule = todayScheduleRes.results || [];
        const periodeProgress = {
            total_sesi: jadwalCountRes?.total || 0,
            sesi_terlewati: jadwalCountRes?.selesai || 0,
            jurnal_tercatat: jurnalPeriodeRes?.total || 0,
            total_halaman: activePeriode?.total_halaman || 0,
        };

        if (user.role === 'admin') {
            const [santriPeriode, santriPending, totalGuru, absensiToday, jurnalToday, recentActivitiesData, guruTargetsRes] = await Promise.all([
                periodeId
                    ? c.env.DB.prepare("SELECT COUNT(*) as count FROM kelas_santri WHERE periode_id = ? AND status = 'aktif'").bind(periodeId).first<{ count: number }>()
                    : c.env.DB.prepare("SELECT COUNT(*) as count FROM santri WHERE status = 'aktif'").first<{ count: number }>(),
                c.env.DB.prepare("SELECT COUNT(*) as count FROM santri WHERE status = 'pending'").first<{ count: number }>(),
                c.env.DB.prepare("SELECT COUNT(*) as count FROM guru g JOIN users u ON g.user_id = u.id WHERE u.status = 'active'").first<{ count: number }>(),
                c.env.DB.prepare('SELECT COUNT(*) as count FROM absensi WHERE tanggal = ? AND kelas_id = ?').bind(today, periodeKelasId).first<{ count: number }>(),
                periodeKitabId
                    ? c.env.DB.prepare('SELECT COUNT(*) as count FROM kegiatan WHERE tanggal = ? AND kelas_id = ? AND kitab_id = ?').bind(today, periodeKelasId, periodeKitabId).first<{ count: number }>()
                    : Promise.resolve({ count: 0 }),
                periodeKitabId
                    ? c.env.DB.prepare(`
                        SELECT k.*, kl.nama_kelas, ki.nama_kitab, g.nama as guru_nama
                        FROM kegiatan k
                        JOIN kelas kl ON k.kelas_id = kl.id
                        JOIN kitab ki ON k.kitab_id = ki.id
                        JOIN guru g ON k.guru_id = g.id
                        WHERE k.kelas_id = ? AND k.kitab_id = ? AND k.tanggal >= ?
                        ORDER BY k.tanggal DESC, k.created_at DESC LIMIT 5
                    `).bind(periodeKelasId, periodeKitabId, periodeStartDate).all()
                    : Promise.resolve({ results: [] }),
                periodeId
                    ? c.env.DB.prepare(`
                        SELECT kg.id, kg.guru_id, g.nama as nama_guru, kg.jilid, kg.start_page, kg.end_page, kg.target_label, ki.nama_kitab
                        FROM kelas_guru kg
                        JOIN guru g ON kg.guru_id = g.id
                        LEFT JOIN kitab ki ON kg.kitab_id = ki.id
                        WHERE kg.periode_id = ?
                        ORDER BY kg.jilid ASC, kg.start_page ASC
                    `).bind(periodeId).all()
                    : Promise.resolve({ results: [] }),
            ]);

            return successResponse(c, {
                active_periode: activePeriode,
                periode_progress: periodeProgress,
                today_schedule: todaySchedule,
                guru_targets: guruTargetsRes.results || [],
                total_santri: santriPeriode?.count || 0,
                santri_pending: santriPending?.count || 0,
                total_guru: totalGuru?.count || 0,
                jurnal_periode: jurnalPeriodeRes?.total || 0,
                absensi_hari_ini: absensiToday?.count || 0,
                jurnal_hari_ini: jurnalToday?.count || 0,
                recent_activities: recentActivitiesData.results || [],
                current_session: currentSession,
                sessions,
            });
        }

        if (user.role === 'guru') {
            const guruData = await c.env.DB.prepare('SELECT id FROM guru WHERE user_id = ?')
                .bind(user.userId).first<{ id: number }>();

            if (!guruData) {
                return successResponse(c, {
                    active_periode: activePeriode,
                    periode_progress: periodeProgress,
                    today_schedule: todaySchedule,
                    total_santri_diajar: 0,
                    absensi_hari_ini: 0,
                    jurnal_saya: 0,
                    my_classes: [],
                    recent_activities: [],
                    current_session: currentSession,
                    sessions,
                });
            }

            const [q1, q2, q3, myClassesData, recentActivitiesData] = await Promise.all([
                periodeId
                    ? c.env.DB.prepare("SELECT COUNT(DISTINCT ks.santri_id) as count FROM kelas_santri ks JOIN santri s ON ks.santri_id = s.id WHERE ks.periode_id = ? AND ks.status = 'aktif' AND s.status = 'aktif'")
                        .bind(periodeId).first<{ count: number }>()
                    : Promise.resolve({ count: 0 }),
                c.env.DB.prepare('SELECT COUNT(*) as count FROM absensi WHERE tanggal = ? AND kelas_id = ?').bind(today, periodeKelasId).first<{ count: number }>(),
                periodeKitabId
                    ? c.env.DB.prepare('SELECT COUNT(*) as count FROM kegiatan WHERE guru_id = ? AND kelas_id = ? AND kitab_id = ? AND tanggal >= ?')
                        .bind(guruData.id, periodeKelasId, periodeKitabId, periodeStartDate).first<{ count: number }>()
                    : Promise.resolve({ count: 0 }),
                periodeId
                    ? c.env.DB.prepare(`
                        SELECT kg.*, k.nama_kelas, ki.nama_kitab
                        FROM kelas_guru kg
                        JOIN kelas k ON kg.kelas_id = k.id
                        LEFT JOIN kitab ki ON kg.kitab_id = ki.id
                        WHERE kg.guru_id = ? AND kg.periode_id = ?
                        ORDER BY kg.jilid ASC, kg.start_page ASC
                    `).bind(guruData.id, periodeId).all()
                    : Promise.resolve({ results: [] }),
                periodeKitabId
                    ? c.env.DB.prepare(`
                        SELECT k.*, ki.nama_kitab, kl.nama_kelas
                        FROM kegiatan k
                        JOIN kitab ki ON k.kitab_id = ki.id
                        JOIN kelas kl ON k.kelas_id = kl.id
                        WHERE k.guru_id = ? AND k.kelas_id = ? AND k.kitab_id = ? AND k.tanggal >= ?
                        ORDER BY k.tanggal DESC, k.created_at DESC LIMIT 5
                    `).bind(guruData.id, periodeKelasId, periodeKitabId, periodeStartDate).all()
                    : Promise.resolve({ results: [] }),
            ]);

            return successResponse(c, {
                active_periode: activePeriode,
                periode_progress: periodeProgress,
                today_schedule: todaySchedule,
                guru_id: guruData.id,
                total_santri_diajar: q1?.count || 0,
                absensi_hari_ini: q2?.count || 0,
                jurnal_saya: q3?.count || 0,
                my_classes: myClassesData.results || [],
                recent_activities: recentActivitiesData.results || [],
                current_session: currentSession,
                sessions,
            });
        }

        if (user.role === 'santri') {
            const santriData = await c.env.DB.prepare('SELECT id FROM santri WHERE user_id = ?')
                .bind(user.userId).first<{ id: number }>();

            if (!santriData) {
                return successResponse(c, {
                    active_periode: activePeriode,
                    periode_progress: periodeProgress,
                    today_schedule: todaySchedule,
                    current_session: currentSession,
                    sessions,
                });
            }

            const [rekapAbsensi, recentActivitiesData] = await Promise.all([
                c.env.DB.prepare(
                    `SELECT
                        SUM(CASE WHEN status = 'hadir' THEN 1 ELSE 0 END) as hadir,
                        SUM(CASE WHEN status = 'izin' THEN 1 ELSE 0 END) as izin,
                        SUM(CASE WHEN status = 'sakit' THEN 1 ELSE 0 END) as sakit,
                        SUM(CASE WHEN status = 'alfa' THEN 1 ELSE 0 END) as alfa,
                        SUM(CASE WHEN status = 'cuti' THEN 1 ELSE 0 END) as cuti
                     FROM absensi
                     WHERE santri_id = ? AND tanggal >= ?`
                ).bind(santriData.id, periodeStartDate).first(),
                periodeKitabId
                    ? c.env.DB.prepare(`
                        SELECT k.*, kl.nama_kelas, ki.nama_kitab, g.nama as guru_nama
                        FROM kegiatan k
                        JOIN kelas kl ON k.kelas_id = kl.id
                        JOIN kitab ki ON k.kitab_id = ki.id
                        JOIN guru g ON k.guru_id = g.id
                        WHERE k.kelas_id = ? AND k.kitab_id = ? AND k.tanggal >= ?
                        ORDER BY k.tanggal DESC, k.created_at DESC LIMIT 5
                    `).bind(periodeKelasId, periodeKitabId, periodeStartDate).all()
                    : Promise.resolve({ results: [] }),
            ]);

            return successResponse(c, {
                active_periode: activePeriode,
                periode_progress: periodeProgress,
                today_schedule: todaySchedule,
                rekap_absensi: rekapAbsensi || { hadir: 0, izin: 0, sakit: 0, alfa: 0, cuti: 0 },
                recent_activities: recentActivitiesData.results || [],
                jurnal_terbaru: recentActivitiesData.results || [],
                current_session: currentSession,
                sessions,
            });
        }

        return successResponse(c, {
            active_periode: activePeriode,
            periode_progress: periodeProgress,
            today_schedule: todaySchedule,
            current_session: currentSession,
            sessions,
        });
    } catch (err: any) {
        console.error('Dashboard Stats Error:', err);
        return errorResponse(c, 'INTERNAL_ERROR', err.message, 500);
    }
});

export default dashboard;
