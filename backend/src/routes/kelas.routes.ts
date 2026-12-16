import { Hono } from 'hono';
import type { Env } from '../types/env.d';
import { authMiddleware, requireRole } from '../middleware/auth.middleware';
import { successResponse, errorResponse } from '../utils/response';

const kelas = new Hono<{ Bindings: Env }>();

// GET /api/kelas - All roles can view (different filtering later)
kelas.get('/', authMiddleware, async (c) => {
    const user = c.get('user');

    if (user.role === 'santri') {
        const myKelas = await c.env.DB.prepare(
            `SELECT k.* FROM kelas k 
             JOIN kelas_santri ks ON k.id = ks.kelas_id 
             WHERE ks.santri_id = (SELECT id FROM santri WHERE user_id = ?) 
             AND ks.status = 'aktif'`
        ).bind(user.userId).all();
        return successResponse(c, myKelas.results);
    }

    const results = await c.env.DB.prepare(
        'SELECT k.*, (SELECT COUNT(*) FROM kelas_santri WHERE kelas_id = k.id AND status = "aktif") as jumlah_santri FROM kelas k ORDER BY k.nama_kelas ASC'
    ).all();
    return successResponse(c, results.results);
});

// POST /api/kelas - Admin only
kelas.post('/', authMiddleware, requireRole('admin'), async (c) => {
    const { nama_kelas, gedung, keterangan } = await c.req.json();
    if (!nama_kelas) return errorResponse(c, 'Validation Error', 'Nama kelas wajib diisi', 422);

    const result = await c.env.DB.prepare(
        'INSERT INTO kelas (nama_kelas, gedung, keterangan) VALUES (?, ?, ?)'
    ).bind(nama_kelas, gedung || null, keterangan || null).run();

    if (result.success) {
        return successResponse(c, { id: result.meta.last_row_id }, 'Kelas berhasil dibuat', 201);
    }
    return errorResponse(c, 'Database Error', 'Gagal membuat kelas');
});

// GET /api/kelas/:id - Admin, Guru, or Member Santri
kelas.get('/:id', authMiddleware, async (c) => {
    const id = parseInt(c.req.param('id'));
    const user = c.get('user');

    const result = await c.env.DB.prepare('SELECT * FROM kelas WHERE id = ?').bind(id).first();
    if (!result) return errorResponse(c, 'Not Found', 'Kelas tidak ditemukan', 404);

    if (user.role === 'santri') {
        const isMember = await c.env.DB.prepare(
            'SELECT id FROM kelas_santri WHERE kelas_id = ? AND santri_id = (SELECT id FROM santri WHERE user_id = ?) AND status = "aktif"'
        ).bind(id, user.userId).first();
        if (!isMember) return errorResponse(c, 'Forbidden', 'Anda tidak terdaftar di kelas ini', 403);
    }

    return successResponse(c, result);
});

// PUT /api/kelas/:id - Admin only
kelas.put('/:id', authMiddleware, requireRole('admin'), async (c) => {
    const id = parseInt(c.req.param('id'));
    const { nama_kelas, gedung, keterangan } = await c.req.json();

    await c.env.DB.prepare(
        'UPDATE kelas SET nama_kelas = ?, gedung = ?, keterangan = ? WHERE id = ?'
    ).bind(nama_kelas, gedung || null, keterangan || null, id).run();

    return successResponse(c, null, 'Kelas berhasil diperbarui');
});

// DELETE /api/kelas/:id - Admin only
kelas.delete('/:id', authMiddleware, requireRole('admin'), async (c) => {
    const id = parseInt(c.req.param('id'));

    // Check if contains students
    const santriCount = await c.env.DB.prepare('SELECT COUNT(*) as count FROM kelas_santri WHERE kelas_id = ?').bind(id).first<{ count: number }>();
    if (santriCount?.count && santriCount.count > 0) {
        return errorResponse(c, 'Bad Request', 'Tidak bisa menghapus kelas yang masih memiliki santri');
    }

    await c.env.DB.prepare('DELETE FROM kelas WHERE id = ?').bind(id).run();
    return successResponse(c, null, 'Kelas berhasil dihapus');
});

// GET /api/kelas/:id/santri - Admin, Guru, or Member Santri
kelas.get('/:id/santri', authMiddleware, async (c) => {
    const id = parseInt(c.req.param('id'));
    const user = c.get('user');
    const reqPeriode = c.req.query('periode_id');

    if (user.role === 'santri') {
        const isMember = await c.env.DB.prepare(
            'SELECT id FROM kelas_santri WHERE kelas_id = ? AND santri_id = (SELECT id FROM santri WHERE user_id = ?) AND status = "aktif"'
        ).bind(id, user.userId).first();
        if (!isMember) return errorResponse(c, 'Forbidden', 'Akses ditolak', 403);
    }

    let whereExtra = '';
    const params: any[] = [id];

    if (reqPeriode !== 'all') {
        let targetPeriodeId: number | null = null;
        if (reqPeriode && !isNaN(Number(reqPeriode))) {
            targetPeriodeId = Number(reqPeriode);
        } else {
            const activePeriode = await c.env.DB.prepare(
                "SELECT id FROM kelas_kitab WHERE kelas_id = ? ORDER BY CASE WHEN status = 'aktif' THEN 0 ELSE 1 END, tahun DESC, start_date DESC LIMIT 1"
            ).bind(id).first<{ id: number }>();
            targetPeriodeId = activePeriode?.id || null;
        }
        if (targetPeriodeId) {
            whereExtra = ' AND ks.periode_id = ?';
            params.push(targetPeriodeId);
        }
    }

    const results = await c.env.DB.prepare(
        `SELECT s.*, u.email, ks.status, ks.periode_id, ks.created_at as bergabung_pada 
         FROM santri s 
         LEFT JOIN users u ON s.user_id = u.id
         JOIN kelas_santri ks ON s.id = ks.santri_id 
         WHERE ks.kelas_id = ?${whereExtra}
         ORDER BY CASE WHEN ks.status = 'aktif' THEN 0 ELSE 1 END, s.nama ASC`
    ).bind(...params).all();

    if (user.role === 'santri') {
        const sanitized = (results.results || []).map((row: any) => {
            if (row.user_id === user.userId) return row;
            let fotoUrl: string | null = null;
            try {
                const parsed = typeof row.profil_lengkap === 'string'
                    ? JSON.parse(row.profil_lengkap)
                    : row.profil_lengkap;
                fotoUrl = parsed?.foto_url || null;
            } catch {
                fotoUrl = null;
            }
            return {
                id: row.id,
                user_id: row.user_id,
                nama: row.nama,
                desa: row.desa,
                daerah: row.daerah,
                status: row.status,
                periode_id: row.periode_id,
                bergabung_pada: row.bergabung_pada,
                profil_lengkap: fotoUrl ? JSON.stringify({ foto_url: fotoUrl }) : null,
            };
        });
        return successResponse(c, sanitized);
    }

    return successResponse(c, results.results);
});

// POST /api/kelas/:id/santri - Admin only
kelas.post('/:id/santri', authMiddleware, requireRole('admin'), async (c) => {
    const kelas_id = parseInt(c.req.param('id'));
    const { santri_ids, periode_id } = await c.req.json(); // Array of santri_id + optional periode_id

    if (!Array.isArray(santri_ids)) return errorResponse(c, 'Validation Error', 'santri_ids harus berupa array', 422);

    let resolvedPeriodeId = periode_id ? Number(periode_id) : null;
    if (!resolvedPeriodeId) {
        const activePeriode = await c.env.DB.prepare(
            "SELECT id FROM kelas_kitab WHERE kelas_id = ? ORDER BY CASE WHEN status = 'aktif' THEN 0 ELSE 1 END, tahun DESC, start_date DESC LIMIT 1"
        ).bind(kelas_id).first<{ id: number }>();
        resolvedPeriodeId = activePeriode?.id || null;
    }

    for (const santri_id of santri_ids) {
        await c.env.DB.prepare(
            "INSERT OR REPLACE INTO kelas_santri (kelas_id, santri_id, periode_id, status) VALUES (?, ?, ?, 'aktif')"
        ).bind(kelas_id, santri_id, resolvedPeriodeId).run();
    }

    return successResponse(c, null, 'Santri berhasil dimasukkan ke periode kelas');
});

// DELETE /api/kelas/:id/santri/:santri_id - Admin only
kelas.delete('/:id/santri/:santri_id', authMiddleware, requireRole('admin'), async (c) => {
    const kelas_id = parseInt(c.req.param('id'));
    const santri_id = parseInt(c.req.param('santri_id'));
    const periode_id = c.req.query('periode_id');

    if (periode_id && periode_id !== 'all' && !isNaN(Number(periode_id))) {
        await c.env.DB.prepare(
            'DELETE FROM kelas_santri WHERE kelas_id = ? AND santri_id = ? AND periode_id = ?'
        ).bind(kelas_id, santri_id, Number(periode_id)).run();
    } else {
        await c.env.DB.prepare(
            'DELETE FROM kelas_santri WHERE kelas_id = ? AND santri_id = ?'
        ).bind(kelas_id, santri_id).run();
    }

    return successResponse(c, null, 'Santri berhasil dikeluarkan dari periode kelas');
});

// GET /api/kelas/:id/guru - Admin, Guru
kelas.get('/:id/guru', authMiddleware, requireRole('admin', 'guru'), async (c) => {
    const id = parseInt(c.req.param('id'));
    const periode_id = c.req.query('periode_id');
    let whereExtra = '';
    const params: any[] = [id];

    if (periode_id && periode_id !== 'all' && !isNaN(Number(periode_id))) {
        whereExtra = ` AND (kg.periode_id = ? OR (kg.periode_id IS NULL AND kg.kitab_id = (SELECT kitab_id FROM kelas_kitab WHERE id = ?)))`;
        params.push(Number(periode_id), Number(periode_id));
    }

    const results = await c.env.DB.prepare(
        `SELECT kg.*, g.nama, kt.nama_kitab 
         FROM kelas_guru kg
         JOIN guru g ON kg.guru_id = g.id 
         LEFT JOIN kitab kt ON kg.kitab_id = kt.id
         WHERE kg.kelas_id = ?${whereExtra}
         ORDER BY kg.jilid ASC, g.nama ASC`
    ).bind(...params).all();
    return successResponse(c, results.results);
});

// POST /api/kelas/:id/guru - Admin only
kelas.post('/:id/guru', authMiddleware, requireRole('admin'), async (c) => {
    const kelas_id = parseInt(c.req.param('id'));
    const { guru_id, kitab_id, jilid, start_page, end_page, target_label, start_date, start_sesi_id, target_date, target_sesi_id, periode_id } = await c.req.json();

    if (!guru_id) return errorResponse(c, 'Validation Error', 'Guru wajib dipilih', 422);

    await c.env.DB.prepare(
        `INSERT INTO kelas_guru (
            kelas_id, guru_id, kitab_id, jilid, start_page, end_page, target_label, 
            start_date, start_sesi_id, target_date, target_sesi_id, periode_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
        kelas_id, guru_id, kitab_id || null, jilid || null, start_page || null, end_page || null, target_label || null,
        start_date || null, start_sesi_id || null, target_date || null, target_sesi_id || null, periode_id || null
    ).run();

    return successResponse(c, null, 'Target guru berhasil dikonfigurasi', 201);
});

// PUT /api/kelas/:id/guru/:mapping_id - Admin only
kelas.put('/:id/guru/:mapping_id', authMiddleware, requireRole('admin'), async (c) => {
    const kelas_id = parseInt(c.req.param('id'));
    const mapping_id = parseInt(c.req.param('mapping_id'));
    const { guru_id, kitab_id, jilid, start_page, end_page, target_label, start_date, start_sesi_id, target_date, target_sesi_id, periode_id } = await c.req.json();

    if (!guru_id) return errorResponse(c, 'Validation Error', 'Guru wajib dipilih', 422);

    const result = await c.env.DB.prepare(
        `UPDATE kelas_guru SET
            guru_id = ?, kitab_id = ?, jilid = ?, start_page = ?, end_page = ?, target_label = ?,
            start_date = ?, start_sesi_id = ?, target_date = ?, target_sesi_id = ?, periode_id = ?
         WHERE id = ? AND kelas_id = ?`
    ).bind(
        guru_id, kitab_id || null, jilid || null, start_page || null, end_page || null, target_label || null,
        start_date || null, start_sesi_id || null, target_date || null, target_sesi_id || null, periode_id || null,
        mapping_id, kelas_id
    ).run();

    if (!result.meta?.changes) {
        return errorResponse(c, 'Not Found', 'Target guru tidak ditemukan', 404);
    }

    return successResponse(c, null, 'Target guru berhasil diperbarui');
});

// DELETE /api/kelas/:id/guru/:mapping_id - Admin only
kelas.delete('/:id/guru/:mapping_id', authMiddleware, requireRole('admin'), async (c) => {
    const mapping_id = parseInt(c.req.param('mapping_id'));
    await c.env.DB.prepare('DELETE FROM kelas_guru WHERE id = ?').bind(mapping_id).run();
    return successResponse(c, null, 'Target guru berhasil dihapus');
});

// GET /api/kelas/:id/kitab - Admin, Guru, or Member Santri
kelas.get('/:id/kitab', authMiddleware, async (c) => {
    const id = parseInt(c.req.param('id'));
    const results = await c.env.DB.prepare(
        `SELECT kk.*, kt.nama_kitab
         FROM kelas_kitab kk
         JOIN kitab kt ON kk.kitab_id = kt.id
         WHERE kk.kelas_id = ? 
         ORDER BY CASE WHEN kk.status = 'aktif' THEN 0 ELSE 1 END, kk.tahun DESC, kk.start_date DESC`
    ).bind(id).all();
    return successResponse(c, results.results);
});

// POST /api/kelas/:id/kitab - Admin only
kelas.post('/:id/kitab', authMiddleware, requireRole('admin'), async (c) => {
    const kelas_id = parseInt(c.req.param('id'));
    const { kitab_id, total_halaman, keterangan, start_date, start_sesi_id, target_date, target_sesi_id, tahun, status } = await c.req.json();
    if (!kitab_id) return errorResponse(c, 'Validation Error', 'Kitab wajib dipilih', 422);

    const resolvedTahun = tahun || (start_date ? parseInt(String(start_date).slice(0, 4)) : new Date().getFullYear());
    const resolvedStatus = status === 'arsip' ? 'arsip' : 'aktif';

    await c.env.DB.prepare(
        `INSERT OR REPLACE INTO kelas_kitab (
            kelas_id, kitab_id, total_halaman, keterangan, 
            start_date, start_sesi_id, target_date, target_sesi_id, tahun, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
        kelas_id, kitab_id, total_halaman || 0, keterangan || null,
        start_date || null, start_sesi_id || null, target_date || null, target_sesi_id || null,
        resolvedTahun, resolvedStatus
    ).run();

    return successResponse(c, null, 'Kompetensi materi berhasil ditambahkan');
});

// PATCH /api/kelas/:id/kitab/:mapping_id/status - Admin only
kelas.patch('/:id/kitab/:mapping_id/status', authMiddleware, requireRole('admin'), async (c) => {
    const kelas_id = parseInt(c.req.param('id'));
    const mapping_id = parseInt(c.req.param('mapping_id'));
    const { status } = await c.req.json();
    if (status !== 'aktif' && status !== 'arsip') {
        return errorResponse(c, 'Validation Error', 'Status harus aktif atau arsip', 422);
    }
    await c.env.DB.prepare('UPDATE kelas_kitab SET status = ? WHERE id = ?').bind(status, mapping_id).run();

    if (status === 'arsip') {
        await c.env.DB.prepare(
            "UPDATE kelas_santri SET status = 'lulus' WHERE kelas_id = ? AND periode_id = ? AND status = 'aktif'"
        ).bind(kelas_id, mapping_id).run();
        return successResponse(c, null, 'Periode diarsipkan dan santri aktif pada periode ini ditandai lulus');
    }

    return successResponse(c, null, `Periode materi diubah menjadi ${status}`);
});

// DELETE /api/kelas/:id/kitab/:mapping_id - Admin only
kelas.delete('/:id/kitab/:mapping_id', authMiddleware, requireRole('admin'), async (c) => {
    const mapping_id = parseInt(c.req.param('mapping_id'));
    await c.env.DB.prepare('DELETE FROM kelas_kitab WHERE id = ?').bind(mapping_id).run();
    return successResponse(c, null, 'Materi berhasil dihapus dari kelas');
});

// Helper for pacing calculation
async function getEffectiveSessionsCount(DB: any, startDate: string, startSesiId: number, endDate: string, endSesiId: number) {
    if (!startDate || !endDate) return 0;

    // Get all active sessions
    const sessions = (await DB.prepare('SELECT * FROM sesi WHERE aktif = 1 ORDER BY urutan ASC').all()).results;
    if (sessions.length === 0) return 0;

    // Get all calendar exceptions
    const exceptions = (await DB.prepare('SELECT * FROM kalender_kegiatan WHERE tanggal BETWEEN ? AND ?').bind(startDate, endDate).all()).results;
    const exceptionMap = new Map();
    exceptions.forEach((ex: any) => {
        const key = `${ex.tanggal}_${ex.sesi_id || 'ALL'}`;
        exceptionMap.set(key, ex.status);
    });

    const start = new Date(startDate);
    const end = new Date(endDate);
    let total = 0;

    const startSesi = sessions.find((s: any) => s.id === startSesiId) || sessions[0];
    const endSesi = sessions.find((s: any) => s.id === endSesiId) || sessions[sessions.length - 1];

    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        const dateStr = d.toISOString().split('T')[0];

        // Skip if entire day is libur
        if (exceptionMap.get(`${dateStr}_ALL`) === 'libur') continue;

        for (const s of sessions) {
            // Check boundaries
            if (dateStr === startDate && (s as any).urutan < (startSesi as any).urutan) continue;
            if (dateStr === endDate && (s as any).urutan > (endSesi as any).urutan) continue;

            // Check session exception
            if (exceptionMap.get(`${dateStr}_${s.id}`) === 'libur') continue;

            total++;
        }
    }
    return total;
}

// GET /api/kelas/:id/progress - Admin, Guru, or Member Santri
kelas.get('/:id/progress', authMiddleware, async (c) => {
    const id = parseInt(c.req.param('id'));
    const user = c.get('user');

    if (user.role === 'santri') {
        const isMember = await c.env.DB.prepare(
            'SELECT id FROM kelas_santri WHERE kelas_id = ? AND santri_id = (SELECT id FROM santri WHERE user_id = ?) AND status = "aktif"'
        ).bind(id, user.userId).first();
        if (!isMember) return errorResponse(c, 'Forbidden', 'Akses ditolak', 403);
    }
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];

    // Find current session based on time
    const timeNow = now.toLocaleTimeString('en-GB', { hour12: false });
    const activeSessions = (await c.env.DB.prepare('SELECT * FROM sesi WHERE aktif = 1 ORDER BY urutan ASC').all<any>()).results;
    
    let effectiveNowDate = todayStr;
    let effectiveNowSesiId = 0;
    let currentSesiData: any = null;

    if (activeSessions.length > 0) {
        // 1. Is there an active session right now?
        currentSesiData = activeSessions.find((s: any) => timeNow >= s.jam_mulai && timeNow <= s.jam_selesai);
        
        if (currentSesiData) {
            effectiveNowSesiId = Number(currentSesiData.id);
        } else {
            // 2. Between sessions or outside session hours
            const lastFinished = [...activeSessions].reverse().find((s: any) => s.jam_selesai < timeNow);
            if (lastFinished) {
                // After some session today
                effectiveNowSesiId = Number(lastFinished.id);
            } else {
                // Before any session today -> Use last session of yesterday
                const yesterday = new Date(now);
                yesterday.setDate(yesterday.getDate() - 1);
                effectiveNowDate = yesterday.toISOString().split('T')[0];
                effectiveNowSesiId = Number(activeSessions[activeSessions.length - 1].id);
            }
        }
    }

    // Periodes list for this class
    const periodesRaw = await c.env.DB.prepare(`
        SELECT kk.*, kt.nama_kitab
        FROM kelas_kitab kk
        JOIN kitab kt ON kk.kitab_id = kt.id
        WHERE kk.kelas_id = ?
        ORDER BY CASE WHEN kk.status = 'aktif' THEN 0 ELSE 1 END, kk.tahun DESC, kk.start_date DESC
    `).bind(id).all<any>();
    const periodes = periodesRaw.results || [];

    const reqPeriode = c.req.query('periode_id');
    let selectedPeriode: any = null;
    if (reqPeriode !== 'all') {
        if (reqPeriode && !isNaN(Number(reqPeriode))) {
            selectedPeriode = periodes.find((p: any) => p.id === Number(reqPeriode)) || null;
        } else {
            selectedPeriode = periodes.find((p: any) => p.status === 'aktif') || periodes[0] || null;
        }
    }

    const dateFilterSql = selectedPeriode?.start_date
        ? ` AND tanggal >= '${selectedPeriode.start_date}'${selectedPeriode.target_date ? ` AND tanggal <= '${selectedPeriode.target_date}'` : ''}`
        : '';

    // Guru Progress
    const guruWhereExtra = selectedPeriode
        ? ` AND (kg.periode_id = ${Number(selectedPeriode.id)} OR (kg.periode_id IS NULL AND kg.kitab_id = ${Number(selectedPeriode.kitab_id)}))`
        : '';
    const guruRaw = await c.env.DB.prepare(`
        SELECT 
            kg.*, g.nama as nama_guru, kt.nama_kitab,
            (SELECT MAX(CAST(halaman AS INTEGER)) FROM kegiatan 
             WHERE kelas_id = kg.kelas_id AND guru_id = kg.guru_id AND kitab_id = kg.kitab_id
             AND (kg.jilid IS NULL OR jilid = kg.jilid)${dateFilterSql}) as last_page
        FROM kelas_guru kg
        JOIN guru g ON kg.guru_id = g.id
        LEFT JOIN kitab kt ON kg.kitab_id = kt.id
        WHERE kg.kelas_id = ?${guruWhereExtra}
    `).bind(id).all();

    const guruWithPacing = await Promise.all(guruRaw.results.map(async (kg: any) => {
        if (!kg.start_date || !kg.target_date || (!kg.start_page && kg.start_page !== 0) || !kg.end_page) return kg;

        const totalSessions = await getEffectiveSessionsCount(c.env.DB, kg.start_date, kg.start_sesi_id, kg.target_date, kg.target_sesi_id);
        const elapsedSessions = await getEffectiveSessionsCount(c.env.DB, kg.start_date, kg.start_sesi_id, effectiveNowDate, effectiveNowSesiId);

        const totalPages = (kg.end_page - kg.start_page + 1);
        const targetPage = totalSessions > 0
            ? Math.min(kg.end_page, kg.start_page + Math.floor((totalPages * elapsedSessions) / totalSessions))
            : kg.start_page;

        return { ...kg, target_page_should: targetPage };
    }));

    // Kitab Progress (sum max page reached per jilid)
    const kitabWhereExtra = selectedPeriode ? ` AND kk.id = ${Number(selectedPeriode.id)}` : '';
    const kitabRaw = await c.env.DB.prepare(`
        SELECT 
            kk.*, kt.nama_kitab,
            (SELECT COALESCE(SUM(max_hal), 0) FROM (
                SELECT MAX(CAST(halaman AS INTEGER)) as max_hal
                FROM kegiatan
                WHERE kelas_id = kk.kelas_id AND kitab_id = kk.kitab_id
                AND (kk.start_date IS NULL OR tanggal >= kk.start_date)
                AND (kk.target_date IS NULL OR tanggal <= kk.target_date)
                GROUP BY jilid
            )) as current_page
        FROM kelas_kitab kk
        JOIN kitab kt ON kk.kitab_id = kt.id
        WHERE kk.kelas_id = ?${kitabWhereExtra}
        ORDER BY CASE WHEN kk.status = 'aktif' THEN 0 ELSE 1 END, kk.tahun DESC, kk.start_date DESC
    `).bind(id).all();

    const kitabWithPacing = await Promise.all(kitabRaw.results.map(async (kk: any) => {
        if (!kk.start_date || !kk.target_date || !kk.total_halaman) return kk;

        const totalSessions = await getEffectiveSessionsCount(c.env.DB, kk.start_date, kk.start_sesi_id, kk.target_date, kk.target_sesi_id);
        const elapsedSessions = await getEffectiveSessionsCount(c.env.DB, kk.start_date, kk.start_sesi_id, effectiveNowDate, effectiveNowSesiId);

        const targetPage = totalSessions > 0
            ? Math.min(kk.total_halaman, Math.floor((kk.total_halaman * elapsedSessions) / totalSessions))
            : 0;

        return { ...kk, target_page_should: targetPage };
    }));

    return successResponse(c, {
        guru: guruWithPacing,
        kitab: kitabWithPacing,
        periodes,
        active_periode: selectedPeriode,
        current_sesi: currentSesiData || (activeSessions.length > 0 ? activeSessions.find(s => s.id === effectiveNowSesiId) : null)
    });
});

export default kelas;
