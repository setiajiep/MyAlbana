import { Hono } from 'hono';
import type { Env } from '../types/env.d';
import { authMiddleware, requireRole, requirePermission } from '../middleware/auth.middleware';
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

// POST /api/kelas/:id/jadwal-mengajar/generate
jadwalTerobosan.post('/:id/jadwal-mengajar/generate', authMiddleware, requireRole('admin'), async (c) => {
    const kelas_id = parseInt(c.req.param('id'));
    const body = await c.req.json();
    const {
        periode_id,
        tanggal_mulai,
        tanggal_selesai,
        fajar_guru_id,
        fajar_days,
        malam_days,
        rotasi_guru_ids,
        sesi_akhir_id,
        total_halaman,
        mode = 'upsert',
        gunakan_aturan_pphb = true
    } = body;

    if (!tanggal_mulai || !tanggal_selesai) {
        return errorResponse(c, 'Validation Error', 'Tanggal mulai dan tanggal selesai wajib diisi', 422);
    }
    if (!Array.isArray(rotasi_guru_ids) || rotasi_guru_ids.length === 0) {
        return errorResponse(c, 'Validation Error', 'Minimal 1 guru rotasi wajib dipilih', 422);
    }

    const startDate = new Date(`${tanggal_mulai}T00:00:00`);
    const endDate = new Date(`${tanggal_selesai}T00:00:00`);
    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime()) || startDate > endDate) {
        return errorResponse(c, 'Validation Error', 'Rentang tanggal tidak valid', 422);
    }

    let resolvedPeriodeId = periode_id ? Number(periode_id) : null;
    if (!resolvedPeriodeId) {
        const active = await c.env.DB.prepare(
            "SELECT id FROM kelas_kitab WHERE kelas_id = ? ORDER BY CASE WHEN status = 'aktif' THEN 0 ELSE 1 END, tahun DESC, start_date DESC LIMIT 1"
        ).bind(kelas_id).first<{ id: number }>();
        resolvedPeriodeId = active?.id || null;
    }

    const [sessionsRes, exceptionsRes, routineRes, kelasGuruRes] = await Promise.all([
        c.env.DB.prepare('SELECT * FROM sesi WHERE aktif = 1 ORDER BY urutan ASC').all(),
        c.env.DB.prepare('SELECT * FROM kalender_kegiatan').all(),
        c.env.DB.prepare('SELECT * FROM libur_rutin').all(),
        resolvedPeriodeId
            ? c.env.DB.prepare(
                'SELECT guru_id, start_page, end_page FROM kelas_guru WHERE kelas_id = ? AND periode_id = ?'
            ).bind(kelas_id, resolvedPeriodeId).all()
            : Promise.resolve({ results: [] })
    ]);

    const sesiList = (sessionsRes.results || []) as any[];
    if (sesiList.length === 0) {
        return errorResponse(c, 'Validation Error', 'Belum ada data sesi aktif', 422);
    }
    const liburKhusus = (exceptionsRes.results || []) as any[];
    const liburRutin = (routineRes.results || []) as any[];
    const kelasGuruRows = (kelasGuruRes.results || []) as { guru_id: number; start_page: number; end_page: number }[];

    const finalSesi = sesi_akhir_id
        ? sesiList.find((s: any) => s.id === Number(sesi_akhir_id))
        : sesiList[sesiList.length - 1];
    const finalUrutan = finalSesi ? Number(finalSesi.urutan) : Number(sesiList[sesiList.length - 1].urutan);

    const rotasiIds = Array.from(new Set(rotasi_guru_ids.map((id: any) => Number(id)).filter((id: number) => id > 0)));
    if (rotasiIds.length === 0) {
        return errorResponse(c, 'Validation Error', 'Guru rotasi tidak valid', 422);
    }
    const fajarGuruId = fajar_guru_id ? Number(fajar_guru_id) : 0;
    const fajarDaySet = new Set<number>(
        Array.isArray(fajar_days)
            ? fajar_days.map(Number).filter((d) => d >= 0 && d <= 6)
            : (fajarGuruId ? [1, 2, 3, 4, 5, 6] : [])
    );
    const malamDaySet = new Set<number>(
        Array.isArray(malam_days)
            ? malam_days.map(Number).filter((d) => d >= 0 && d <= 6)
            : []
    );
    const totalHlm = Number(total_halaman) || 0;

    const getEffectiveHours = (date: Date, dateStr: string, sesi: any): number => {
        const dOfWeek = date.getDay();
        const dOfMonth = date.getDate();
        const wOfMonth = Math.ceil(dOfMonth / 7);
        const sName = String(sesi.nama_sesi || '').toLowerCase();

        if (dateStr === tanggal_selesai && Number(sesi.urutan) > finalUrutan) return 0;

        if (liburKhusus.some((h: any) => h.tanggal === dateStr && (h.sesi_id === null || h.sesi_id === sesi.id) && h.status === 'libur')) {
            return 0;
        }
        if (liburRutin.some((r: any) => r.hari === dOfWeek && (r.minggu_ke === 0 || r.minggu_ke === wOfMonth) && (r.sesi_id === null || r.sesi_id === sesi.id) && r.status === 'libur')) {
            return 0;
        }

        if (gunakan_aturan_pphb) {
            if (sName.includes('fajar') && dateStr === tanggal_mulai) return 0;
            if (dOfWeek === 6 && (sName.includes('pagi') || sName.includes('siang'))) return 0;
            if (dOfWeek === 4 && (wOfMonth === 2 || wOfMonth === 3) && sName.includes('malam')) return 0;
            if (dOfWeek === 5 && wOfMonth === 4 && sName.includes('malam')) return 0;
            if (dOfWeek === 3 && wOfMonth === 4 && sName.includes('pagi')) return 0;

            const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0);
            if (dOfMonth === (lastDay.getDate() - lastDay.getDay()) && sName.includes('pagi')) return 0;

            return sName.includes('fajar') ? (dOfWeek === 6 ? 0.5 : 1.0) : 1.5;
        }

        const [sh, sm] = String(sesi.jam_mulai || '00:00').split(':').map(Number);
        const [eh, em] = String(sesi.jam_selesai || '01:00').split(':').map(Number);
        const mins = (eh * 60 + em) - (sh * 60 + sm);
        return mins > 0 ? mins / 60 : 1.0;
    };

    // Hitung bobot proporsional dari jatah jilid kelas_guru (jika tersedia)
    const jatahMap = new Map<number, number>();
    for (const row of kelasGuruRows) {
        const span = Math.max(0, Number(row.end_page || 0) - Number(row.start_page || 0) + 1);
        jatahMap.set(row.guru_id, (jatahMap.get(row.guru_id) || 0) + span);
    }
    const totalRotasiJatah = rotasiIds.reduce((sum, gid) => sum + (jatahMap.get(gid) || 0), 0);
    const weightMap = new Map<number, number>();
    for (const gid of rotasiIds) {
        weightMap.set(
            gid,
            totalRotasiJatah > 0 && (jatahMap.get(gid) || 0) > 0
                ? (jatahMap.get(gid) as number) / totalRotasiJatah
                : 1 / rotasiIds.length
        );
    }

    // Tahap 1: Kumpulkan seluruh slot aktif dan pisahkan slot tetap (fajar_guru_id) vs rotasi
    type Slot = { tanggal: string; sesi_id: number; jam: number; fixed_guru_id?: number };
    const daySlotsList: { dateStr: string; slots: Slot[] }[] = [];
    let totalJam = 0;
    let totalRotasiJam = 0;

    const curr = new Date(startDate);
    while (curr <= endDate) {
        const y = curr.getFullYear();
        const m = String(curr.getMonth() + 1).padStart(2, '0');
        const d = String(curr.getDate()).padStart(2, '0');
        const dateStr = `${y}-${m}-${d}`;
        const dOfWeek = curr.getDay();

        const slots: Slot[] = [];
        for (const sesi of sesiList) {
            const jam = getEffectiveHours(curr, dateStr, sesi);
            if (jam <= 0) continue;

            const sName = String(sesi.nama_sesi || '').toLowerCase();
            let fixedGuruId: number | undefined;
            if (fajarGuruId > 0) {
                if (sName.includes('fajar') && fajarDaySet.has(dOfWeek)) {
                    fixedGuruId = fajarGuruId;
                } else if (sName.includes('malam') && malamDaySet.has(dOfWeek)) {
                    fixedGuruId = fajarGuruId;
                }
            }

            slots.push({ tanggal: dateStr, sesi_id: sesi.id, jam, fixed_guru_id: fixedGuruId });
            totalJam += jam;
            if (!fixedGuruId) totalRotasiJam += jam;
        }

        if (slots.length > 0) daySlotsList.push({ dateStr, slots });
        curr.setDate(curr.getDate() + 1);
    }

    if (totalJam <= 0) {
        return errorResponse(c, 'Validation Error', 'Tidak ada sesi aktif pada rentang tanggal tersebut', 422);
    }

    // Tahap 2: Alokasi rotasi anti-dobel hari sama & anti-sesi kembar beruntun (termasuk lintas libur)
    const targetJam = new Map<number, number>();
    const assignedJam = new Map<number, number>();
    const assignedSesiCount = new Map<number, Map<number, number>>();
    for (const gid of rotasiIds) {
        targetJam.set(gid, Math.max(0.01, totalRotasiJam * (weightMap.get(gid) || 1 / rotasiIds.length)));
        assignedJam.set(gid, 0);
        assignedSesiCount.set(gid, new Map());
    }

    const lastOccGuru = new Map<number, number>(); // sesi_id -> guru_id terakhir dari pool rotasi
    const permuteK = <T,>(arr: T[], k: number): T[][] => {
        if (k === 0) return [[]];
        const out: T[][] = [];
        for (let i = 0; i < arr.length; i++) {
            const rest = [...arr.slice(0, i), ...arr.slice(i + 1)];
            for (const tail of permuteK(rest, k - 1)) {
                out.push([arr[i], ...tail]);
            }
        }
        return out;
    };

    const entries: { tanggal: string; sesi_id: number; guru_id: number; jam: number }[] = [];
    const rotasiSet = new Set(rotasiIds);

    for (const { dateStr, slots } of daySlotsList) {
        const usedToday = new Set<number>();
        const freeSlots: Slot[] = [];

        for (const s of slots) {
            if (s.fixed_guru_id) {
                entries.push({ tanggal: dateStr, sesi_id: s.sesi_id, guru_id: s.fixed_guru_id, jam: s.jam });
                usedToday.add(s.fixed_guru_id);
                if (rotasiSet.has(s.fixed_guru_id)) {
                    assignedJam.set(s.fixed_guru_id, (assignedJam.get(s.fixed_guru_id) || 0) + s.jam);
                    const sc = assignedSesiCount.get(s.fixed_guru_id)!;
                    sc.set(s.sesi_id, (sc.get(s.sesi_id) || 0) + 1);
                    lastOccGuru.set(s.sesi_id, s.fixed_guru_id);
                }
            } else {
                freeSlots.push(s);
            }
        }

        if (freeSlots.length === 0) continue;

        const availGurus = rotasiIds.filter((gid) => !usedToday.has(gid));
        let chosen: number[] = [];

        if (freeSlots.length <= availGurus.length && availGurus.length <= 5) {
            let bestCost = Number.POSITIVE_INFINITY;
            for (const perm of permuteK(availGurus, freeSlots.length)) {
                let hardViol = 0;
                for (let i = 0; i < freeSlots.length; i++) {
                    if (lastOccGuru.get(freeSlots[i].sesi_id) === perm[i]) hardViol++;
                }

                // Evaluasi keseimbangan beban jam proporsional & sebaran jenis sesi
                let jamErr = 0;
                let sesiErr = 0;
                for (const gid of rotasiIds) {
                    const idx = perm.indexOf(gid);
                    const simJam = (assignedJam.get(gid) || 0) + (idx >= 0 ? freeSlots[idx].jam : 0);
                    const tgt = targetJam.get(gid) || 1;
                    const diffPct = ((simJam - tgt) / tgt) * 100;
                    jamErr += diffPct * diffPct;
                }
                for (const sid of new Set(freeSlots.map((fs) => fs.sesi_id))) {
                    const vals = rotasiIds.map((gid) => {
                        const base = assignedSesiCount.get(gid)!.get(sid) || 0;
                        const add = freeSlots.some((fs, idx) => fs.sesi_id === sid && perm[idx] === gid) ? 1 : 0;
                        return base + add;
                    });
                    const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
                    sesiErr += vals.reduce((a, v) => a + (v - mean) * (v - mean), 0);
                }

                const cost = hardViol * 1_000_000 + jamErr * 30 + sesiErr * 4;
                if (cost < bestCost) {
                    bestCost = cost;
                    chosen = perm;
                }
            }
        } else {
            // Fallback aman bila jumlah guru rotasi lebih sedikit dari jumlah sesi/hari atau >5 guru
            const pickedToday = new Set<number>(usedToday);
            for (const fs of freeSlots) {
                const pick = [...rotasiIds].sort((a, b) => {
                    const repeatA = lastOccGuru.get(fs.sesi_id) === a ? 1 : 0;
                    const repeatB = lastOccGuru.get(fs.sesi_id) === b ? 1 : 0;
                    if (repeatA !== repeatB) return repeatA - repeatB;
                    const dupA = pickedToday.has(a) ? 1 : 0;
                    const dupB = pickedToday.has(b) ? 1 : 0;
                    if (dupA !== dupB) return dupA - dupB;
                    const ratioA = (assignedJam.get(a) || 0) / (targetJam.get(a) || 1);
                    const ratioB = (assignedJam.get(b) || 0) / (targetJam.get(b) || 1);
                    return ratioA - ratioB;
                })[0];
                chosen.push(pick);
                pickedToday.add(pick);
            }
        }

        for (let i = 0; i < freeSlots.length; i++) {
            const fs = freeSlots[i];
            const gid = chosen[i];
            entries.push({ tanggal: dateStr, sesi_id: fs.sesi_id, guru_id: gid, jam: fs.jam });
            assignedJam.set(gid, (assignedJam.get(gid) || 0) + fs.jam);
            const sc = assignedSesiCount.get(gid)!;
            sc.set(fs.sesi_id, (sc.get(fs.sesi_id) || 0) + 1);
            lastOccGuru.set(fs.sesi_id, gid);
        }
    }

    // Verifikasi hasil rotasi sebelum simpan
    let sameDayDuplicates = 0;
    let consecutiveSameSession = 0;
    const prevByDay = new Map<string, Set<number>>();
    const prevBySesi = new Map<number, number>();
    for (const e of entries) {
        if (!prevByDay.has(e.tanggal)) prevByDay.set(e.tanggal, new Set());
        const daySet = prevByDay.get(e.tanggal)!;
        if (daySet.has(e.guru_id)) sameDayDuplicates++;
        daySet.add(e.guru_id);
        if (rotasiSet.has(e.guru_id)) {
            if (prevBySesi.get(e.sesi_id) === e.guru_id) consecutiveSameSession++;
            prevBySesi.set(e.sesi_id, e.guru_id);
        }
    }

    if (mode === 'replace') {
        if (resolvedPeriodeId) {
            await c.env.DB.prepare(
                'DELETE FROM jadwal_mengajar WHERE kelas_id = ? AND periode_id = ? AND tanggal >= ? AND tanggal <= ?'
            ).bind(kelas_id, resolvedPeriodeId, tanggal_mulai, tanggal_selesai).run();
        } else {
            await c.env.DB.prepare(
                'DELETE FROM jadwal_mengajar WHERE kelas_id = ? AND periode_id IS NULL AND tanggal >= ? AND tanggal <= ?'
            ).bind(kelas_id, tanggal_mulai, tanggal_selesai).run();
        }
    }

    const targetPerJam = totalJam > 0 && totalHlm > 0 ? totalHlm / totalJam : 0;
    const stmt = c.env.DB.prepare(
        `INSERT INTO jadwal_mengajar (kelas_id, periode_id, tanggal, sesi_id, guru_id, target_halaman, catatan)
         VALUES (?, ?, ?, ?, ?, ?, NULL)
         ON CONFLICT(kelas_id, periode_id, tanggal, sesi_id)
         DO UPDATE SET guru_id = excluded.guru_id, target_halaman = excluded.target_halaman`
    );

    const CHUNK_SIZE = 100;
    for (let i = 0; i < entries.length; i += CHUNK_SIZE) {
        const chunk = entries.slice(i, i + CHUNK_SIZE).map(item =>
            stmt.bind(
                kelas_id,
                resolvedPeriodeId,
                item.tanggal,
                item.sesi_id,
                item.guru_id,
                targetPerJam > 0 ? Number((item.jam * targetPerJam).toFixed(2)) : 0
            )
        );
        await c.env.DB.batch(chunk);
    }

    return successResponse(c, {
        generated_count: entries.length,
        total_jam: Number(totalJam.toFixed(2)),
        target_per_jam: Number(targetPerJam.toFixed(2)),
        same_day_duplicates: sameDayDuplicates,
        consecutive_same_session: consecutiveSameSession,
        tanggal_mulai,
        tanggal_selesai
    }, `Berhasil generate ${entries.length} jadwal mengajar`, 201);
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

function formatTerobosanWaMessage(params: {
    nama_guru: string;
    tanggal: string;
    nama_sesi: string;
    jilid: number;
    hadits_dari: number;
    hadits_sampai: number;
    keterangan?: string | null;
}) {
    const d = new Date(params.tanggal + 'T00:00:00');
    let tglFormatted = params.tanggal;
    if (!isNaN(d.getTime())) {
        const hariNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
        const hari = hariNames[d.getDay()] || '';
        const dd = String(d.getDate()).padStart(2, '0');
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const yyyy = d.getFullYear();
        tglFormatted = `${hari}, ${dd}-${mm}-${yyyy}`;
    }

    const guruUpper = (params.nama_guru || 'USTADZ').replace(/\./g, '').trim().toUpperCase();
    const formatHadits = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

    return [
        `Assalamu'alaikum ${guruUpper},`,
        '',
        'Izin melaporkan Update Terobosan:',
        '',
        tglFormatted,
        `Waktu: ${params.nama_sesi || '-'}`,
        `Jilid: ${params.jilid}`,
        `Hadist: ${formatHadits(params.hadits_dari)} s/d ${formatHadits(params.hadits_sampai)}`,
        `Keterangan: ${params.keterangan || '-'}`,
        '',
        'Jazakumullahu khairo.'
    ].join('\n');
}

async function sendWaOtp(env: Env, target: string, message: string): Promise<{ sent: boolean; error?: string }> {
    const url = env.WA_OTP_GATEWAY_URL || 'https://waapi.hsblink.web.id/send-otp';
    const token = env.WA_GATEWAY_TOKEN;
    if (!token) return { sent: false, error: 'WA_GATEWAY_TOKEN belum dikonfigurasi' };

    const rawPhone = (target || '').replace(/\D/g, '');
    if (!rawPhone) return { sent: false, error: 'Nomor WhatsApp guru kosong' };
    const normalized = rawPhone.startsWith('0') ? `62${rawPhone.slice(1)}` : rawPhone.startsWith('62') ? rawPhone : `62${rawPhone}`;

    try {
        const resp = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                target: normalized,
                message,
                session: 'otp'
            })
        });
        const data: any = await resp.json().catch(() => ({}));
        if (!resp.ok || !data?.status) {
            return { sent: false, error: data?.reason || `HTTP ${resp.status}` };
        }
        return { sent: true };
    } catch (err: any) {
        return { sent: false, error: err?.message || 'Gagal menghubungi WA OTP gateway' };
    }
}

// POST /api/kelas/:id/terobosan
jadwalTerobosan.post('/:id/terobosan', authMiddleware, requirePermission('terobosan', 'admin', 'guru'), async (c) => {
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

    const insertRes = await c.env.DB.prepare(
        `INSERT INTO lembar_terobosan (kelas_id, periode_id, tanggal, sesi_id, guru_id, jilid, hadits_dari, hadits_sampai, keterangan)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
        kelas_id, resolvedPeriodeId, tanggal, Number(sesi_id), Number(guru_id),
        Number(jilid) || 1, Number(hadits_dari), Number(hadits_sampai), keterangan || null
    ).run();

    return successResponse(c, { id: insertRes.meta.last_row_id }, 'Lembar terobosan berhasil disimpan', 201);
});

// POST /api/kelas/:id/terobosan/:item_id/kirim-wa
jadwalTerobosan.post('/:id/terobosan/:item_id/kirim-wa', authMiddleware, requirePermission('terobosan', 'admin', 'guru'), async (c) => {
    const item_id = parseInt(c.req.param('item_id'));
    const row = await c.env.DB.prepare(
        `SELECT lt.*, g.nama as nama_guru, g.nomor_whatsapp as guru_whatsapp, s.nama_sesi
         FROM lembar_terobosan lt
         JOIN guru g ON lt.guru_id = g.id
         JOIN sesi s ON lt.sesi_id = s.id
         WHERE lt.id = ?`
    ).bind(item_id).first<any>();

    if (!row) return errorResponse(c, 'Not Found', 'Catatan terobosan tidak ditemukan', 404);
    if (!row.guru_whatsapp) return errorResponse(c, 'Bad Request', 'Nomor WhatsApp guru belum terdaftar', 422);

    const msg = formatTerobosanWaMessage({
        nama_guru: row.nama_guru,
        tanggal: row.tanggal,
        nama_sesi: row.nama_sesi,
        jilid: row.jilid,
        hadits_dari: row.hadits_dari,
        hadits_sampai: row.hadits_sampai,
        keterangan: row.keterangan
    });

    const waStatus = await sendWaOtp(c.env, row.guru_whatsapp, msg);
    if (!waStatus.sent) {
        return errorResponse(c, 'Gateway Error', waStatus.error || 'Gagal mengirim WhatsApp', 502);
    }
    return successResponse(c, { wa_sent: true }, `Laporan terobosan terkirim ke ${row.nama_guru}`);
});

// PUT /api/kelas/:id/terobosan/:item_id
jadwalTerobosan.put('/:id/terobosan/:item_id', authMiddleware, requirePermission('terobosan', 'admin', 'guru'), async (c) => {
    const kelas_id = parseInt(c.req.param('id'));
    const item_id = parseInt(c.req.param('item_id'));
    const user = c.get('user');

    const existing = await c.env.DB.prepare(
        'SELECT * FROM lembar_terobosan WHERE id = ? AND kelas_id = ?'
    ).bind(item_id, kelas_id).first<any>();

    if (!existing) {
        return errorResponse(c, 'Not Found', 'Catatan terobosan tidak ditemukan', 404);
    }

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

    const resolvedPeriodeId = periode_id !== undefined && periode_id !== null
        ? Number(periode_id)
        : existing.periode_id;

    await c.env.DB.prepare(
        `UPDATE lembar_terobosan
         SET periode_id = ?, tanggal = ?, sesi_id = ?, guru_id = ?, jilid = ?, hadits_dari = ?, hadits_sampai = ?, keterangan = ?
         WHERE id = ? AND kelas_id = ?`
    ).bind(
        resolvedPeriodeId,
        tanggal,
        Number(sesi_id),
        Number(guru_id),
        Number(jilid) || 1,
        Number(hadits_dari),
        Number(hadits_sampai),
        keterangan || null,
        item_id,
        kelas_id
    ).run();

    return successResponse(c, { id: item_id }, 'Lembar terobosan berhasil diperbarui');
});

// DELETE /api/kelas/:id/terobosan/:item_id
jadwalTerobosan.delete('/:id/terobosan/:item_id', authMiddleware, requirePermission('terobosan', 'admin', 'guru'), async (c) => {
    const item_id = parseInt(c.req.param('item_id'));
    await c.env.DB.prepare('DELETE FROM lembar_terobosan WHERE id = ?').bind(item_id).run();
    return successResponse(c, null, 'Catatan terobosan dihapus');
});

export default jadwalTerobosan;
