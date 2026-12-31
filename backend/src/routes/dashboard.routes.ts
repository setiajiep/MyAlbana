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

        const [todayScheduleRes, jadwalRowsRes, jurnalPeriodeRes, kelasGuruAllRes, kegiatanPeriodeRowsRes] = await Promise.all([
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
                ? c.env.DB.prepare(`
                    SELECT jm.guru_id, jm.tanggal, s.jam_selesai
                    FROM jadwal_mengajar jm
                    JOIN sesi s ON jm.sesi_id = s.id
                    WHERE jm.periode_id = ?
                `).bind(periodeId).all()
                : Promise.resolve({ results: [] }),
            periodeKitabId
                ? c.env.DB.prepare('SELECT COUNT(*) as total FROM kegiatan WHERE kelas_id = ? AND kitab_id = ? AND tanggal >= ?')
                    .bind(periodeKelasId, periodeKitabId, periodeStartDate).first<{ total: number }>()
                : Promise.resolve({ total: 0 }),
            periodeId
                ? c.env.DB.prepare(`
                    SELECT kg.guru_id, g.nama as nama_guru, kg.jilid, kg.start_page, kg.end_page
                    FROM kelas_guru kg
                    JOIN guru g ON kg.guru_id = g.id
                    WHERE kg.periode_id = ?
                    ORDER BY kg.jilid ASC, kg.start_page ASC
                `).bind(periodeId).all()
                : Promise.resolve({ results: [] }),
            periodeKitabId
                ? c.env.DB.prepare(`
                    SELECT guru_id, jilid, halaman
                    FROM kegiatan
                    WHERE kelas_id = ? AND kitab_id = ? AND tanggal >= ?
                `).bind(periodeKelasId, periodeKitabId, periodeStartDate).all()
                : Promise.resolve({ results: [] }),
        ]);

        const todaySchedule = todayScheduleRes.results || [];
        const jadwalRows = (jadwalRowsRes.results || []) as Array<{ guru_id: number; tanggal: string; jam_selesai: string }>;
        let sesiTerlewatiTotal = 0;
        const guruSessions = new Map<number, { total: number; elapsed: number }>();
        for (const row of jadwalRows) {
            const isElapsed = row.tanggal < today || (row.tanggal === today && (row.jam_selesai || '') <= currentTime);
            if (isElapsed) sesiTerlewatiTotal++;
            const cur = guruSessions.get(row.guru_id) || { total: 0, elapsed: 0 };
            cur.total++;
            if (isElapsed) cur.elapsed++;
            guruSessions.set(row.guru_id, cur);
        }

        const maxPageMap = new Map<string, number>();
        for (const row of (kegiatanPeriodeRowsRes.results || []) as Array<{ guru_id: number; jilid: number | null; halaman: string | number }>) {
            const nums = String(row.halaman || '').match(/\d+/g);
            if (!nums || nums.length === 0) continue;
            const maxNum = Math.max(...nums.map(Number));
            const key = `${row.guru_id}_${row.jilid || 1}`;
            const prev = maxPageMap.get(key) || 0;
            if (maxNum > prev) maxPageMap.set(key, maxNum);
        }

        const guruMap = new Map<number, {
            guru_id: number;
            nama_guru: string;
            jilids: number[];
            total_pages: number;
            completed_pages: number;
        }>();
        for (const kg of (kelasGuruAllRes.results || []) as Array<{ guru_id: number; nama_guru: string; jilid: number | null; start_page: number | null; end_page: number | null }>) {
            const entry = guruMap.get(kg.guru_id) || {
                guru_id: kg.guru_id,
                nama_guru: kg.nama_guru,
                jilids: [],
                total_pages: 0,
                completed_pages: 0,
            };
            const jilidNum = kg.jilid || 1;
            if (!entry.jilids.includes(jilidNum)) entry.jilids.push(jilidNum);
            const sp = kg.start_page ?? 1;
            const ep = kg.end_page ?? sp;
            const segTotal = Math.max(0, ep - sp + 1);
            entry.total_pages += segTotal;
            const logged = maxPageMap.get(`${kg.guru_id}_${jilidNum}`) || 0;
            if (logged >= sp) {
                entry.completed_pages += Math.min(ep, logged) - sp + 1;
            } else if (sp > 1 && logged > 0) {
                entry.completed_pages += Math.min(segTotal, logged);
            }
            guruMap.set(kg.guru_id, entry);
        }

        const guruProgress = Array.from(guruMap.values()).map((g) => {
            const sess = guruSessions.get(g.guru_id) || { total: 0, elapsed: 0 };
            const actualPct = g.total_pages > 0 ? Number(((g.completed_pages / g.total_pages) * 100).toFixed(1)) : 0;
            const standardPct = sess.total > 0 ? Number(((sess.elapsed / sess.total) * 100).toFixed(1)) : 0;
            const standardPages = sess.total > 0 ? Math.round((g.total_pages * sess.elapsed) / sess.total) : 0;
            const diffPct = Number((actualPct - standardPct).toFixed(1));
            const status: 'sesuai' | 'kurang' | 'kelebihan' =
                diffPct < -3 ? 'kurang' : diffPct > 5 ? 'kelebihan' : 'sesuai';
            const minJ = g.jilids.length ? Math.min(...g.jilids) : 1;
            const maxJ = g.jilids.length ? Math.max(...g.jilids) : 1;
            return {
                guru_id: g.guru_id,
                nama_guru: g.nama_guru,
                jilid_label: minJ === maxJ ? `Jilid ${minJ}` : `Jilid ${minJ}–${maxJ}`,
                total_pages: g.total_pages,
                completed_pages: g.completed_pages,
                total_sesi: sess.total,
                elapsed_sesi: sess.elapsed,
                actual_pct: actualPct,
                standard_pct: standardPct,
                standard_pages: standardPages,
                diff_pct: diffPct,
                status,
            };
        });

        const periodeProgress = {
            total_sesi: jadwalRows.length,
            sesi_terlewati: sesiTerlewatiTotal,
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
                guru_progress: guruProgress,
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
                    guru_progress: guruProgress,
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
                guru_progress: guruProgress,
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
                guru_progress: guruProgress,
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
