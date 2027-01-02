import { Hono } from 'hono';
import type { Env } from '../types/env.d';
import { authMiddleware, requirePermission } from '../middleware/auth.middleware';
import { successResponse, errorResponse } from '../utils/response';
import { buildRfidCandidates } from '../utils/rfid';

const perizinan = new Hono<{ Bindings: Env }>();

function nowWibDateTime(): string {
    const now = new Date();
    const datePart = now.toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
    const timePart = now.toLocaleTimeString('id-ID', {
        timeZone: 'Asia/Jakarta',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
    }).replace(/\./g, ':');
    return `${datePart} ${timePart}`;
}

function nowWibTime(): string {
    return new Date().toLocaleTimeString('id-ID', {
        timeZone: 'Asia/Jakarta',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
    }).replace(/\./g, ':');
}

// ==================== PERIZINAN KELUAR ====================

// GET /api/perizinan/keluar
perizinan.get('/keluar', authMiddleware, async (c) => {
    const user = c.get('user');
    const { status, santri_id, search } = c.req.query();

    let where = 'WHERE 1=1';
    const params: unknown[] = [];

    if (user.role === 'santri') {
        const ownSantri = await c.env.DB.prepare('SELECT id FROM santri WHERE user_id = ?').bind(user.userId).first<{ id: number }>();
        if (!ownSantri) return successResponse(c, []);
        where += ' AND p.santri_id = ?';
        params.push(ownSantri.id);
    } else if (santri_id) {
        where += ' AND p.santri_id = ?';
        params.push(Number(santri_id));
    }

    if (status) {
        where += ' AND p.status = ?';
        params.push(status);
    }
    if (search) {
        where += ' AND (s.nama LIKE ? OR p.tujuan LIKE ? OR p.penjemput LIKE ?)';
        const kw = `%${search}%`;
        params.push(kw, kw, kw);
    }

    const { results } = await c.env.DB.prepare(
        `SELECT p.*, s.nama AS santri_nama, s.daerah, s.desa, s.profil_lengkap, s.rfid_uid,
                u_acc.name AS disetujui_oleh_nama, u_cr.name AS created_by_nama
         FROM perizinan_keluar p
         JOIN santri s ON p.santri_id = s.id
         LEFT JOIN users u_acc ON p.disetujui_oleh = u_acc.id
         LEFT JOIN users u_cr ON p.created_by = u_cr.id
         ${where}
         ORDER BY
           CASE p.status WHEN 'pending' THEN 0 WHEN 'keluar' THEN 1 WHEN 'kembali' THEN 2 ELSE 3 END,
           p.id DESC
         LIMIT 200`
    ).bind(...params).all();

    return successResponse(c, results || []);
});

// POST /api/perizinan/keluar
perizinan.post('/keluar', authMiddleware, async (c) => {
    const user = c.get('user');
    const body = await c.req.json();
    const {
        santri_id,
        kategori = 'keluar',
        kategori_custom = '',
        tujuan,
        penjemput = '',
        waktu_keluar,
        estimasi_kembali,
        status: requestedStatus
    } = body;

    if (!['keluar', 'pulang', 'sakit', 'lainnya'].includes(kategori)) {
        return errorResponse(c, 'Validation Error', 'Kategori izin tidak valid', 422);
    }
    const cleanCustomKategori = kategori === 'lainnya' ? String(kategori_custom || '').trim() : '';
    if (kategori === 'lainnya' && !cleanCustomKategori) {
        return errorResponse(c, 'Validation Error', 'Tulis kategori izin lainnya terlebih dahulu', 422);
    }
    const dbKategori = kategori === 'lainnya' ? 'keluar' : kategori;
    if (!tujuan || !String(tujuan).trim() || !waktu_keluar || !estimasi_kembali) {
        return errorResponse(c, 'Validation Error', 'Tujuan, waktu keluar, dan estimasi kembali wajib diisi', 422);
    }

    let targetSantriId = Number(santri_id || 0);
    if (user.role === 'santri') {
        const ownSantri = await c.env.DB.prepare('SELECT id FROM santri WHERE user_id = ?').bind(user.userId).first<{ id: number }>();
        if (!ownSantri) return errorResponse(c, 'Not Found', 'Data santri tidak ditemukan', 404);
        targetSantriId = ownSantri.id;
    } else if (!targetSantriId) {
        return errorResponse(c, 'Validation Error', 'Santri wajib dipilih', 422);
    }

    const canDirectApprove = user.role === 'admin' || user.role === 'guru';
    const initialStatus = canDirectApprove && requestedStatus === 'keluar' ? 'keluar' : (canDirectApprove ? 'keluar' : 'pending');
    const approverId = initialStatus === 'keluar' ? user.userId : null;

    const result = await c.env.DB.prepare(
        `INSERT INTO perizinan_keluar
         (santri_id, kategori, kategori_custom, tujuan, penjemput, waktu_keluar, estimasi_kembali, status, disetujui_oleh, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
        targetSantriId,
        dbKategori,
        cleanCustomKategori || null,
        String(tujuan).trim(),
        String(penjemput || '').trim(),
        String(waktu_keluar).replace('T', ' ').slice(0, 16),
        String(estimasi_kembali).replace('T', ' ').slice(0, 16),
        initialStatus,
        approverId,
        user.userId
    ).run();

    return successResponse(
        c,
        { id: result.meta.last_row_id, status: initialStatus },
        initialStatus === 'pending' ? 'Pengajuan izin dikirim, menunggu persetujuan pengurus' : 'Izin keluar berhasil dicatat',
        201
    );
});

// PUT /api/perizinan/keluar/:id/status - Approve, reject, or mark returned
perizinan.put('/keluar/:id/status', authMiddleware, requirePermission('absensi', 'admin', 'guru'), async (c) => {
    const id = Number(c.req.param('id'));
    const user = c.get('user');
    const { status, catatan_kembali = '', waktu_kembali } = await c.req.json();

    if (!['keluar', 'kembali', 'ditolak'].includes(status)) {
        return errorResponse(c, 'Validation Error', 'Status harus keluar, kembali, atau ditolak', 422);
    }

    const existing = await c.env.DB.prepare('SELECT id FROM perizinan_keluar WHERE id = ?').bind(id).first();
    if (!existing) return errorResponse(c, 'Not Found', 'Data perizinan tidak ditemukan', 404);

    if (status === 'kembali') {
        const returnedAt = waktu_kembali ? String(waktu_kembali).replace('T', ' ').slice(0, 16) : nowWibDateTime();
        await c.env.DB.prepare(
            'UPDATE perizinan_keluar SET status = ?, waktu_kembali = ?, catatan_kembali = ?, disetujui_oleh = COALESCE(disetujui_oleh, ?) WHERE id = ?'
        ).bind('kembali', returnedAt, String(catatan_kembali || '').trim(), user.userId, id).run();
        return successResponse(c, { id, status: 'kembali', waktu_kembali: returnedAt }, 'Santri tercatat sudah kembali ke pondok');
    }

    await c.env.DB.prepare(
        'UPDATE perizinan_keluar SET status = ?, disetujui_oleh = ? WHERE id = ?'
    ).bind(status, user.userId, id).run();

    return successResponse(c, { id, status }, status === 'keluar' ? 'Izin keluar disetujui' : 'Pengajuan izin ditolak');
});

// POST /api/perizinan/rfid-scan - Smart RFID scan: auto-return if keluar, else return santri for izin/sambang
perizinan.post('/rfid-scan', authMiddleware, requirePermission('absensi', 'admin', 'guru'), async (c) => {
    const { rfid_uid, mode = 'keluar' } = await c.req.json();
    const cleanUid = String(rfid_uid || '').trim();
    if (!cleanUid) {
        return errorResponse(c, 'Validation Error', 'RFID UID wajib diisi', 422);
    }

    const candidates = buildRfidCandidates(cleanUid);
    const placeholders = candidates.map(() => '?').join(', ');
    const santri = await c.env.DB.prepare(
        `SELECT id, nama, daerah, desa, profil_lengkap, rfid_uid FROM santri WHERE TRIM(LOWER(rfid_uid)) IN (${placeholders}) LIMIT 1`
    ).bind(...candidates).first<{ id: number; nama: string; daerah: string; desa: string; profil_lengkap: string | null; rfid_uid: string | null }>();

    if (!santri) {
        return errorResponse(c, 'Not Found', `Kartu RFID "${cleanUid}" belum terdaftar pada santri`, 404);
    }

    if (mode === 'keluar') {
        const activeIzin = await c.env.DB.prepare(
            `SELECT id, kategori, tujuan, waktu_keluar, estimasi_kembali
             FROM perizinan_keluar
             WHERE santri_id = ? AND status = 'keluar'
             ORDER BY id DESC LIMIT 1`
        ).bind(santri.id).first<{ id: number; kategori: string; tujuan: string; waktu_keluar: string; estimasi_kembali: string }>();

        if (activeIzin) {
            const returnedAt = nowWibDateTime();
            await c.env.DB.prepare(
                'UPDATE perizinan_keluar SET status = ?, waktu_kembali = ? WHERE id = ?'
            ).bind('kembali', returnedAt, activeIzin.id).run();

            return successResponse(c, {
                action: 'returned',
                santri,
                waktu_kembali: returnedAt,
                izin: activeIzin
            }, `${santri.nama} tercatat kembali pada ${returnedAt} WIB`);
        }
    }

    return successResponse(c, {
        action: 'lookup',
        santri
    }, `Kartu terdeteksi: ${santri.nama}`);
});

// POST /api/perizinan/keluar/rfid-return - Mark active izin keluar as returned via RFID card scan
perizinan.post('/keluar/rfid-return', authMiddleware, requirePermission('absensi', 'admin', 'guru'), async (c) => {
    const { rfid_uid } = await c.req.json();
    const cleanUid = String(rfid_uid || '').trim();
    if (!cleanUid) {
        return errorResponse(c, 'Validation Error', 'RFID UID wajib diisi', 422);
    }

    const candidates = buildRfidCandidates(cleanUid);
    const placeholders = candidates.map(() => '?').join(', ');
    const santri = await c.env.DB.prepare(
        `SELECT id, nama, daerah, desa, profil_lengkap, rfid_uid FROM santri WHERE TRIM(LOWER(rfid_uid)) IN (${placeholders}) LIMIT 1`
    ).bind(...candidates).first<{ id: number; nama: string; daerah: string; desa: string; profil_lengkap: string | null; rfid_uid: string | null }>();

    if (!santri) {
        return errorResponse(c, 'Not Found', `Kartu RFID "${cleanUid}" belum terdaftar pada santri`, 404);
    }

    const activeIzin = await c.env.DB.prepare(
        `SELECT id, kategori, tujuan, waktu_keluar, estimasi_kembali
         FROM perizinan_keluar
         WHERE santri_id = ? AND status = 'keluar'
         ORDER BY id DESC LIMIT 1`
    ).bind(santri.id).first<{ id: number; kategori: string; tujuan: string; waktu_keluar: string; estimasi_kembali: string }>();

    if (!activeIzin) {
        return errorResponse(c, 'Not Found', `${santri.nama} tidak memiliki izin keluar aktif`, 404);
    }

    const returnedAt = nowWibDateTime();
    await c.env.DB.prepare(
        'UPDATE perizinan_keluar SET status = ?, waktu_kembali = ? WHERE id = ?'
    ).bind('kembali', returnedAt, activeIzin.id).run();

    return successResponse(c, {
        id: activeIzin.id,
        santri,
        waktu_kembali: returnedAt,
        izin: activeIzin
    }, `${santri.nama} tercatat kembali pada ${returnedAt} WIB`);
});

// DELETE /api/perizinan/keluar/:id
perizinan.delete('/keluar/:id', authMiddleware, requirePermission('absensi', 'admin', 'guru'), async (c) => {
    const id = Number(c.req.param('id'));
    await c.env.DB.prepare('DELETE FROM perizinan_keluar WHERE id = ?').bind(id).run();
    return successResponse(c, { id }, 'Data perizinan keluar dihapus');
});

// ==================== SAMBANG SANTRI ====================

// GET /api/perizinan/sambang
perizinan.get('/sambang', authMiddleware, async (c) => {
    const user = c.get('user');
    const { status, tanggal, santri_id, search } = c.req.query();

    let where = 'WHERE 1=1';
    const params: unknown[] = [];

    if (user.role === 'santri') {
        const ownSantri = await c.env.DB.prepare('SELECT id FROM santri WHERE user_id = ?').bind(user.userId).first<{ id: number }>();
        if (!ownSantri) return successResponse(c, []);
        where += ' AND sb.santri_id = ?';
        params.push(ownSantri.id);
    } else if (santri_id) {
        where += ' AND sb.santri_id = ?';
        params.push(Number(santri_id));
    }

    if (status) {
        where += ' AND sb.status = ?';
        params.push(status);
    }
    if (tanggal) {
        where += ' AND sb.tanggal = ?';
        params.push(tanggal);
    }
    if (search) {
        where += ' AND (s.nama LIKE ? OR sb.nama_penjenguk LIKE ? OR sb.hubungan LIKE ?)';
        const kw = `%${search}%`;
        params.push(kw, kw, kw);
    }

    const { results } = await c.env.DB.prepare(
        `SELECT sb.*, s.nama AS santri_nama, s.daerah, s.desa, s.profil_lengkap,
                u_cr.name AS created_by_nama
         FROM sambang_santri sb
         JOIN santri s ON sb.santri_id = s.id
         LEFT JOIN users u_cr ON sb.created_by = u_cr.id
         ${where}
         ORDER BY
           CASE sb.status WHEN 'berlangsung' THEN 0 ELSE 1 END,
           sb.tanggal DESC, sb.id DESC
         LIMIT 200`
    ).bind(...params).all();

    return successResponse(c, results || []);
});

// POST /api/perizinan/sambang
perizinan.post('/sambang', authMiddleware, requirePermission('absensi', 'admin', 'guru'), async (c) => {
    const user = c.get('user');
    const {
        santri_id,
        nama_penjenguk,
        hubungan,
        no_hp = '',
        tanggal,
        waktu_datang,
        keperluan = ''
    } = await c.req.json();

    if (!santri_id || !nama_penjenguk || !hubungan || !tanggal) {
        return errorResponse(c, 'Validation Error', 'Santri, nama penjenguk, hubungan, dan tanggal wajib diisi', 422);
    }

    const datang = waktu_datang ? String(waktu_datang).trim() : nowWibTime();

    const result = await c.env.DB.prepare(
        `INSERT INTO sambang_santri
         (santri_id, nama_penjenguk, hubungan, no_hp, tanggal, waktu_datang, keperluan, status, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'berlangsung', ?)`
    ).bind(
        Number(santri_id),
        String(nama_penjenguk).trim(),
        String(hubungan).trim(),
        String(no_hp || '').trim(),
        String(tanggal).trim(),
        datang,
        String(keperluan || '').trim(),
        user.userId
    ).run();

    return successResponse(c, { id: result.meta.last_row_id }, 'Data sambang santri berhasil dicatat', 201);
});

// PUT /api/perizinan/sambang/:id/selesai
perizinan.put('/sambang/:id/selesai', authMiddleware, requirePermission('absensi', 'admin', 'guru'), async (c) => {
    const id = Number(c.req.param('id'));
    const body = await c.req.json().catch(() => ({}));
    const pulang = body?.waktu_pulang ? String(body.waktu_pulang).trim() : nowWibTime();

    const existing = await c.env.DB.prepare('SELECT id FROM sambang_santri WHERE id = ?').bind(id).first();
    if (!existing) return errorResponse(c, 'Not Found', 'Data sambang tidak ditemukan', 404);

    await c.env.DB.prepare(
        'UPDATE sambang_santri SET status = ?, waktu_pulang = ? WHERE id = ?'
    ).bind('selesai', pulang, id).run();

    return successResponse(c, { id, status: 'selesai', waktu_pulang: pulang }, 'Kunjungan sambang selesai');
});

// DELETE /api/perizinan/sambang/:id
perizinan.delete('/sambang/:id', authMiddleware, requirePermission('absensi', 'admin', 'guru'), async (c) => {
    const id = Number(c.req.param('id'));
    await c.env.DB.prepare('DELETE FROM sambang_santri WHERE id = ?').bind(id).run();
    return successResponse(c, { id }, 'Data sambang dihapus');
});

export default perizinan;
