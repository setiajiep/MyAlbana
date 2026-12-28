import { Hono } from 'hono';
import type { Env } from '../types/env.d';
import { authMiddleware } from '../middleware/auth.middleware';
import { successResponse, errorResponse } from '../utils/response';

const targetHarian = new Hono<{ Bindings: Env }>();

// GET /api/target-harian/:kelas_id
targetHarian.get('/:kelas_id', authMiddleware, async (c) => {
    const kelas_id = parseInt(c.req.param('kelas_id'));
    const reqPeriode = c.req.query('periode_id');

    try {
        // 1. Fetch Class and its Teacher Segments (scoped to active or requested periode)
        const kelas = await c.env.DB.prepare('SELECT * FROM kelas WHERE id = ?').bind(kelas_id).first<any>();
        if (!kelas) return errorResponse(c, 'Not Found', 'Kelas tidak ditemukan');

        let whereExtra = '';
        const params: any[] = [kelas_id];

        if (reqPeriode !== 'all') {
            let targetPeriodeId: number | null = null;
            if (reqPeriode && !isNaN(Number(reqPeriode))) {
                targetPeriodeId = Number(reqPeriode);
            } else {
                const activePeriode = await c.env.DB.prepare(
                    "SELECT id FROM kelas_kitab WHERE kelas_id = ? ORDER BY CASE WHEN status = 'aktif' THEN 0 ELSE 1 END, tahun DESC, start_date DESC LIMIT 1"
                ).bind(kelas_id).first<{ id: number }>();
                targetPeriodeId = activePeriode?.id || null;
            }
            if (targetPeriodeId) {
                whereExtra = ' AND (kg.periode_id = ? OR (kg.periode_id IS NULL AND kg.kitab_id = (SELECT kitab_id FROM kelas_kitab WHERE id = ?)))';
                params.push(targetPeriodeId, targetPeriodeId);
            }
        }

        const allPacing = await c.env.DB.prepare(`
            SELECT kg.*, g.nama as nama_guru, kt.nama_kitab 
            FROM kelas_guru kg
            JOIN guru g ON kg.guru_id = g.id
            LEFT JOIN kitab kt ON kg.kitab_id = kt.id
            WHERE kg.kelas_id = ?${whereExtra}
        `).bind(...params).all();

        const pacingRows = allPacing.results as any[];
        if (pacingRows.length === 0) {
            return successResponse(c, { acuan: [], schedule: [], stats: { totalSegments: 0 } }, 'Belum ada data target guru');
        }

        // 2. Fetch Common Data
        const sessions = await c.env.DB.prepare('SELECT * FROM sesi WHERE aktif = 1 ORDER BY urutan ASC').all();
        const exceptions = await c.env.DB.prepare('SELECT * FROM kalender_kegiatan').all();
        const routineHolidays = await c.env.DB.prepare('SELECT * FROM libur_rutin').all();

        const sesiList = sessions.results as any[];
        const liburKhusus = exceptions.results as any[];
        const liburRutin = routineHolidays.results as any[];

        // Helper to handle WIB dates accurately
        const formatWIB = (date: Date) => {
            return new Intl.DateTimeFormat('en-CA', { 
                timeZone: 'Asia/Jakarta',
                year: 'numeric', month: '2-digit', day: '2-digit'
            }).format(date);
        };

        const getWIBDay = (date: Date) => {
            const wibDateString = date.toLocaleString('en-US', { timeZone: 'Asia/Jakarta' });
            return new Date(wibDateString).getDay();
        };

        const getWIBDate = (date: Date) => {
            const wibDateString = date.toLocaleString('en-US', { timeZone: 'Asia/Jakarta' });
            return new Date(wibDateString).getDate();
        };

        const allSegmentsSchedule: any[] = [];
        const sessionPacingAcc: Record<string, { totalPages: number, count: number, dates: Set<string> }> = {};

        // 3. Process Each Teacher Segment
        for (const pacing of pacingRows) {
            if (!pacing.start_date || !pacing.target_date) continue;

            const startDate = new Date(pacing.start_date);
            const targetDate = new Date(pacing.target_date);
            const totalPages = pacing.end_page - pacing.start_page;
            
            const segmentSessions: any[] = [];
            let segmentTotalDuration = 0;
            let currDate = new Date(startDate);

            // Ensure we start at midnight to avoid skipping days based on exact time
            currDate.setHours(0, 0, 0, 0);

            while (currDate <= targetDate) {
                const dateStr = formatWIB(currDate);
                const dayOfWeek = getWIBDay(currDate);
                const weekOfMonth = Math.ceil(getWIBDate(currDate) / 7);

                for (const s of sesiList) {
                    if (dateStr === pacing.start_date) {
                        const startSesi = sesiList.find((x: any) => x.id === pacing.start_sesi_id);
                        if (startSesi && (s.urutan as number) < (startSesi.urutan as number)) continue;
                    }
                    if (dateStr === pacing.target_date) {
                        const targetSesi = sesiList.find((x: any) => x.id === pacing.target_sesi_id);
                        if (targetSesi && (s.urutan as number) > (targetSesi.urutan as number)) continue;
                    }

                    // Holiday Checks
                    if (liburKhusus.find((h: any) => h.tanggal === dateStr && (h.sesi_id === null || h.sesi_id === s.id) && h.status === 'libur')) continue;
                    if (liburRutin.find((r: any) => r.hari === dayOfWeek && (r.minggu_ke === 0 || r.minggu_ke === weekOfMonth) && (r.sesi_id === null || r.sesi_id === s.id) && r.status === 'libur')) continue;

                    const [startH, startM] = (s.jam_mulai as string).split(':').map(Number);
                    const [endH, endM] = (s.jam_selesai as string).split(':').map(Number);
                    const duration = (endH * 60 + endM) - (startH * 60 + startM);
                    const finalDuration = duration > 0 ? duration : 60;

                    segmentSessions.push({ date: dateStr, sesi_id: s.id, nama_sesi: s.nama_sesi, duration: finalDuration });
                    segmentTotalDuration += finalDuration;
                }
                currDate.setDate(currDate.getDate() + 1);
            }

            if (segmentTotalDuration > 0) {
                const pagesPerMinute = totalPages / segmentTotalDuration;
                let cumulativePage = pacing.start_page;

                segmentSessions.forEach(ss => {
                    const pagesThisSesi = pagesPerMinute * ss.duration;
                    const start = cumulativePage;
                    const end = Math.min(pacing.end_page, cumulativePage + pagesThisSesi);
                    
                    const entry = {
                        ...ss,
                        guru_id: pacing.guru_id,
                        nama_guru: pacing.nama_guru,
                        kitab_id: pacing.kitab_id,
                        nama_kitab: pacing.nama_kitab,
                        target_label: pacing.target_label,
                        targetStart: Number(start.toFixed(1)),
                        targetEnd: Number(end.toFixed(1)),
                        pacingWeight: Number(pagesThisSesi.toFixed(2))
                    };
                    
                    allSegmentsSchedule.push(entry);
                    cumulativePage = end;

                    // Aggregate for Acuan
                    if (!sessionPacingAcc[ss.nama_sesi]) {
                        sessionPacingAcc[ss.nama_sesi] = { totalPages: 0, count: 0, dates: new Set() };
                    }
                    sessionPacingAcc[ss.nama_sesi].totalPages += pagesThisSesi;
                    sessionPacingAcc[ss.nama_sesi].dates.add(ss.date);
                });
            }
        }

        // 4. Format Acuan Target (Sum of all segments in ONE session instance)
        const acuan = Object.entries(sessionPacingAcc).map(([nama, data]: [string, any]) => ({
            nama_sesi: nama,
            avgPacing: Number((data.totalPages / data.dates.size).toFixed(1))
        }));

        // 5. Format Daily Schedule (Group by Date and Sesi)
        const groupedSchedule: Record<string, any> = {};
        allSegmentsSchedule.forEach(item => {
            const key = `${item.date}_${item.sesi_id}`;
            if (!groupedSchedule[key]) {
                groupedSchedule[key] = {
                    date: item.date,
                    sesi_id: item.sesi_id,
                    nama_sesi: item.nama_sesi,
                    duration: item.duration,
                    totalPacing: 0,
                    segments: []
                };
            }
            const segmentPages = item.targetEnd - item.targetStart;
            groupedSchedule[key].totalPacing += segmentPages;
            groupedSchedule[key].segments.push({
                nama_guru: item.nama_guru,
                kitab: item.nama_kitab,
                label: item.target_label,
                start: item.targetStart,
                end: item.targetEnd,
                pages: Number(segmentPages.toFixed(1))
            });
        });

        // 6. Final Formatting: Cumulative Calculation and Sorting
        const finalSchedule = Object.values(groupedSchedule).sort((a: any, b: any) => {
            if (a.date !== b.date) return a.date.localeCompare(b.date);
            const sesiA = sesiList.find(s => s.id === a.sesi_id);
            const sesiB = sesiList.find(s => s.id === b.sesi_id);
            return (sesiA?.urutan || 0) - (sesiB?.urutan || 0);
        });

        let cumulativeTotal = 0;
        finalSchedule.forEach((day: any) => {
            cumulativeTotal += day.totalPacing;
            day.totalCumulativePacing = Number(cumulativeTotal.toFixed(1));
            // totalPacing here represents the "delta" or "estimasi per sesi"
            day.totalPacing = Number(day.totalPacing.toFixed(1));
        });

        return successResponse(c, {
            acuan,
            schedule: finalSchedule,
            stats: {
                totalSegments: pacingRows.length,
                totalActualSessions: finalSchedule.length
            }
        });

    } catch (err: any) {
        console.error('Target Harian Error:', err);
        return errorResponse(c, 'Internal Server Error', err.message);
    }
});
export default targetHarian;
