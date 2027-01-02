import { Hono } from 'hono';
import type { Env } from '../types/env.d';
import { authMiddleware, requirePermission } from '../middleware/auth.middleware';
import { successResponse, errorResponse } from '../utils/response';
import { buildRfidCandidates } from '../utils/rfid';

const penitipan = new Hono<{ Bindings: Env }>();

function nowWibDateTime(): string {
    const now = new Date();
    const datePart = now.toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
    const timePart = now.toLocaleTimeString('id-ID', {
        timeZone: 'Asia/Jakarta',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
    }).replace(/\./g, ':');
    return `${datePart} ${timePart}`;
}

function wibDateDaysAgo(days: number): string {
    const d = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const datePart = d.toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
    return `${datePart} 00:00`;
}

function normalizeWibDateTime(input: unknown): string {
    const clean = String(input || '').trim().replace('T', ' ');
    return clean.slice(0, 16);
}

function parseWibMinutes(wibStr: string): number | null {
    const m = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})/.exec(String(wibStr || '').trim());
    if (!m) return null;
    const ms = Date.parse(`${m[1]}T${m[2]}:00+07:00`);
    return Number.isFinite(ms) ? Math.floor(ms / 60000) : null;
}

function makeKategoriKode(nama: string, rawKode?: string): string {
    const src = (rawKode && rawKode.trim()) ? rawKode : nama;
    return src
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 24);
}

async function getOwnSantriId(db: D1Database, userId: number): Promise<number | null> {
    const row = await db.prepare('SELECT id FROM santri WHERE user_id = ? LIMIT 1')
        .bind(userId)
        .first<{ id: number }>();
    return row ? row.id : null;
}

// ==================== MASTER KATEGORI BARANG ====================

// GET /api/penitipan/kategori
penitipan.get('/kategori', authMiddleware, async (c) => {
    const includeInactive = c.req.query('all') === '1';
    const sql = includeInactive
        ? 'SELECT * FROM barang_kategori ORDER BY is_default DESC, nama ASC'
        : 'SELECT * FROM barang_kategori WHERE aktif = 1 ORDER BY is_default DESC, nama ASC';
    const { results } = await c.env.DB.prepare(sql).all();
    return successResponse(c, results || []);
});

// POST /api/penitipan/kategori
penitipan.post('/kategori', authMiddleware, requirePermission('absensi', 'admin', 'guru'), async (c) => {
    const body = await c.req.json();
    const nama = String(body?.nama || '').trim();
    const kode = makeKategoriKode(nama, body?.kode ? String(body.kode) : undefined);
    const wajibTitip = body?.wajib_titip === 0 || body?.wajib_titip === false ? 0 : 1;

    if (!nama || !kode) {
        return errorResponse(c, 'Validation Error', 'Nama jenis barang wajib diisi', 422);
    }

    const exists = await c.env.DB.prepare('SELECT id FROM barang_kategori WHERE UPPER(kode) = ?')
        .bind(kode)
        .first();
    if (exists) {
        return errorResponse(c, 'Conflict', `Jenis barang dengan kode "${kode}" sudah ada`, 409);
    }

    const result = await c.env.DB.prepare(
        'INSERT INTO barang_kategori (kode, nama, wajib_titip, is_default, aktif) VALUES (?, ?, ?, 0, 1)'
    ).bind(kode, nama, wajibTitip).run();

    const created = await c.env.DB.prepare('SELECT * FROM barang_kategori WHERE id = ?')
        .bind(result.meta.last_row_id)
        .first();

    return successResponse(c, created, `Jenis barang "${nama}" berhasil ditambahkan`, 201);
});

// ==================== DATA BARANG SANTRI ====================

// GET /api/penitipan/barang
penitipan.get('/barang', authMiddleware, async (c) => {
    const user = c.get('user');
    const { status, kategori_id, santri_id, search } = c.req.query();

    let where = 'WHERE 1=1';
    const params: unknown[] = [];

    if (user.role === 'santri') {
        const ownId = await getOwnSantriId(c.env.DB, user.userId);
        if (!ownId) return successResponse(c, []);
        where += ' AND b.santri_id = ?';
        params.push(ownId);
    } else if (santri_id) {
        where += ' AND b.santri_id = ?';
        params.push(Number(santri_id));
    }

    if (status) {
        where += ' AND b.status = ?';
        params.push(status);
    } else {
        where += " AND b.status != 'nonaktif'";
    }
    if (kategori_id) {
        where += ' AND b.kategori_id = ?';
        params.push(Number(kategori_id));
    }
    if (search && search.trim()) {
        where += ' AND (s.nama LIKE ? OR b.label_barang LIKE ? OR b.kode_loker LIKE ? OR k.nama LIKE ?)';
        const kw = `%${search.trim()}%`;
        params.push(kw, kw, kw, kw);
    }

    const { results } = await c.env.DB.prepare(
        `SELECT b.id, b.santri_id, b.kategori_id, b.label_barang, b.kode_loker,
                CASE WHEN al.id IS NOT NULL THEN 'diambil' ELSE b.status END AS status,
                b.catatan, b.created_by, b.created_at, b.updated_at,
                k.kode AS kategori_kode, k.nama AS kategori_nama, k.wajib_titip,
                s.nama AS santri_nama, s.daerah, s.desa, s.profil_lengkap, s.rfid_uid,
                al.id AS active_log_id,
                al.waktu_ambil AS active_waktu_ambil,
                al.estimasi_kembali AS active_estimasi_kembali,
                al.keperluan AS active_keperluan,
                al.metode_ambil AS active_metode_ambil
         FROM barang_titipan b
         JOIN barang_kategori k ON b.kategori_id = k.id
         JOIN santri s ON b.santri_id = s.id
         LEFT JOIN penitipan_log al ON al.id = (
             SELECT l2.id FROM penitipan_log l2
             WHERE l2.barang_id = b.id AND l2.status = 'diambil'
             ORDER BY l2.id DESC LIMIT 1
         )
         ${where}
         ORDER BY
           CASE WHEN al.id IS NOT NULL OR b.status = 'diambil' THEN 0 WHEN b.status = 'dititipkan' THEN 1 ELSE 2 END,
           COALESCE(al.estimasi_kembali, '9999-12-31 23:59') ASC,
           s.nama ASC, b.id DESC
         LIMIT 300`
    ).bind(...params).all();

    return successResponse(c, results || []);
});

// POST /api/penitipan/barang
penitipan.post('/barang', authMiddleware, requirePermission('absensi', 'admin', 'guru'), async (c) => {
    const user = c.get('user');
    const body = await c.req.json();
    const santriId = Number(body?.santri_id || 0);
    const labelBarang = String(body?.label_barang || '').trim();
    const kodeLoker = String(body?.kode_loker || '').trim();
    const catatan = String(body?.catatan || '').trim();
    let kategoriId = Number(body?.kategori_id || 0);

    if (!santriId) {
        return errorResponse(c, 'Validation Error', 'Santri wajib dipilih', 422);
    }

    if (!kategoriId) {
        const defKat = await c.env.DB.prepare(
            'SELECT id FROM barang_kategori WHERE is_default = 1 AND aktif = 1 ORDER BY id ASC LIMIT 1'
        ).first<{ id: number }>();
        if (!defKat) {
            return errorResponse(c, 'Validation Error', 'Jenis barang wajib dipilih', 422);
        }
        kategoriId = defKat.id;
    }

    const santri = await c.env.DB.prepare('SELECT id, nama FROM santri WHERE id = ?').bind(santriId).first<{ id: number; nama: string }>();
    if (!santri) return errorResponse(c, 'Not Found', 'Data santri tidak ditemukan', 404);

    const kategori = await c.env.DB.prepare('SELECT id, nama FROM barang_kategori WHERE id = ?').bind(kategoriId).first<{ id: number; nama: string }>();
    if (!kategori) return errorResponse(c, 'Not Found', 'Jenis barang tidak ditemukan', 404);

    const finalLabel = labelBarang || kategori.nama;

    const result = await c.env.DB.prepare(
        `INSERT INTO barang_titipan (santri_id, kategori_id, label_barang, kode_loker, status, catatan, created_by)
         VALUES (?, ?, ?, ?, 'dititipkan', ?, ?)`
    ).bind(santriId, kategoriId, finalLabel, kodeLoker, catatan, user.userId).run();

    return successResponse(
        c,
        { id: result.meta.last_row_id, santri_id: santriId, kategori_id: kategoriId, label_barang: finalLabel },
        `${finalLabel} milik ${santri.nama} berhasil didaftarkan (dititipkan)`,
        201
    );
});

// PUT /api/penitipan/barang/:id
penitipan.put('/barang/:id', authMiddleware, requirePermission('absensi', 'admin', 'guru'), async (c) => {
    const id = Number(c.req.param('id'));
    const body = await c.req.json();
    const existing = await c.env.DB.prepare('SELECT * FROM barang_titipan WHERE id = ?').bind(id).first<{ id: number; status: string; kategori_id: number; label_barang: string; kode_loker: string; catatan: string }>();
    if (!existing) return errorResponse(c, 'Not Found', 'Barang tidak ditemukan', 404);

    const kategoriId = body?.kategori_id ? Number(body.kategori_id) : existing.kategori_id;
    const labelBarang = body?.label_barang !== undefined ? String(body.label_barang).trim() : existing.label_barang;
    const kodeLoker = body?.kode_loker !== undefined ? String(body.kode_loker).trim() : existing.kode_loker;
    const catatan = body?.catatan !== undefined ? String(body.catatan).trim() : existing.catatan;
    const nextStatus = body?.status === 'nonaktif' || body?.status === 'dititipkan' ? body.status : existing.status;

    const activeLog = await c.env.DB.prepare(
        `SELECT id FROM penitipan_log WHERE barang_id = ? AND status = 'diambil' LIMIT 1`
    ).bind(id).first<{ id: number }>();

    if ((existing.status === 'diambil' || activeLog) && nextStatus !== 'diambil') {
        return errorResponse(c, 'Conflict', 'Barang sedang diambil. Catat pengembalian terlebih dahulu sebelum mengubah status.', 409);
    }

    await c.env.DB.prepare(
        `UPDATE barang_titipan
         SET kategori_id = ?, label_barang = ?, kode_loker = ?, catatan = ?, status = ?, updated_at = datetime('now')
         WHERE id = ?`
    ).bind(kategoriId, labelBarang || existing.label_barang, kodeLoker, catatan, nextStatus, id).run();

    return successResponse(c, { id }, 'Data barang berhasil diperbarui');
});

// DELETE /api/penitipan/barang/:id
penitipan.delete('/barang/:id', authMiddleware, requirePermission('absensi', 'admin', 'guru'), async (c) => {
    const id = Number(c.req.param('id'));
    const existing = await c.env.DB.prepare('SELECT id, status FROM barang_titipan WHERE id = ?').bind(id).first<{ id: number; status: string }>();
    if (!existing) return errorResponse(c, 'Not Found', 'Barang tidak ditemukan', 404);
    if (existing.status === 'diambil') {
        return errorResponse(c, 'Conflict', 'Barang sedang diambil santri. Catat pengembalian terlebih dahulu.', 409);
    }

    await c.env.DB.prepare('DELETE FROM barang_titipan WHERE id = ?').bind(id).run();
    return successResponse(c, { id }, 'Data barang dihapus');
});

// ==================== SMART RFID LOOKUP (KONFIRMASI DULU) ====================

// POST /api/penitipan/rfid-scan - Read-only lookup: tidak mengubah status sebelum petugas konfirmasi
penitipan.post('/rfid-scan', authMiddleware, requirePermission('absensi', 'admin', 'guru'), async (c) => {
    const body = await c.req.json();
    const cleanUid = String(body?.rfid_uid || '').trim();
    if (!cleanUid) {
        return errorResponse(c, 'Validation Error', 'RFID UID wajib diisi', 422);
    }

    const candidates = buildRfidCandidates(cleanUid);
    const placeholders = candidates.map(() => '?').join(', ');
    const santri = await c.env.DB.prepare(
        `SELECT id, nama, daerah, desa, profil_lengkap, rfid_uid
         FROM santri
         WHERE TRIM(LOWER(rfid_uid)) IN (${placeholders})
         LIMIT 1`
    ).bind(...candidates).first<{ id: number; nama: string; daerah: string; desa: string; profil_lengkap: string | null; rfid_uid: string | null }>();

    if (!santri) {
        return errorResponse(c, 'Not Found', `Kartu RFID "${cleanUid}" belum terdaftar pada santri`, 404);
    }

    const { results: barang } = await c.env.DB.prepare(
        `SELECT b.id, b.santri_id, b.kategori_id, b.label_barang, b.kode_loker,
                CASE WHEN al.id IS NOT NULL THEN 'diambil' ELSE b.status END AS status,
                b.catatan, b.created_by, b.created_at, b.updated_at,
                k.kode AS kategori_kode, k.nama AS kategori_nama, k.wajib_titip,
                al.id AS active_log_id,
                al.waktu_ambil AS active_waktu_ambil,
                al.estimasi_kembali AS active_estimasi_kembali,
                al.keperluan AS active_keperluan,
                al.metode_ambil AS active_metode_ambil
         FROM barang_titipan b
         JOIN barang_kategori k ON b.kategori_id = k.id
         LEFT JOIN penitipan_log al ON al.id = (
             SELECT l2.id FROM penitipan_log l2
             WHERE l2.barang_id = b.id AND l2.status = 'diambil'
             ORDER BY l2.id DESC LIMIT 1
         )
         WHERE b.santri_id = ? AND b.status != 'nonaktif'
         ORDER BY CASE WHEN al.id IS NOT NULL OR b.status = 'diambil' THEN 0 ELSE 1 END, k.is_default DESC, b.id DESC`
    ).bind(santri.id).all();

    return successResponse(
        c,
        { santri, barang: barang || [] },
        `Kartu terdeteksi: ${santri.nama}`
    );
});

// ==================== TRANSAKSI AMBIL & KEMBALI ====================

// POST /api/penitipan/ambil - Pengambilan / pinjam barang oleh santri
penitipan.post('/ambil', authMiddleware, requirePermission('absensi', 'admin', 'guru'), async (c) => {
    const user = c.get('user');
    const body = await c.req.json();
    const barangId = Number(body?.barang_id || 0);
    const keperluan = String(body?.keperluan || '').trim();
    const metode = body?.metode === 'rfid' ? 'rfid' : 'manual';
    const waktuAmbil = body?.waktu_ambil ? normalizeWibDateTime(body.waktu_ambil) : nowWibDateTime();
    const estimasiKembali = body?.estimasi_kembali ? normalizeWibDateTime(body.estimasi_kembali) : null;

    if (!barangId) {
        return errorResponse(c, 'Validation Error', 'Barang wajib dipilih', 422);
    }

    const item = await c.env.DB.prepare(
        `SELECT b.id, b.santri_id, b.label_barang, b.status, s.nama AS santri_nama
         FROM barang_titipan b
         JOIN santri s ON b.santri_id = s.id
         WHERE b.id = ?`
    ).bind(barangId).first<{ id: number; santri_id: number; label_barang: string; status: string; santri_nama: string }>();

    if (!item) return errorResponse(c, 'Not Found', 'Barang tidak ditemukan', 404);
    if (item.status === 'nonaktif') {
        return errorResponse(c, 'Conflict', 'Barang sedang nonaktif', 409);
    }
    const existingActiveLog = await c.env.DB.prepare(
        `SELECT id FROM penitipan_log WHERE barang_id = ? AND status = 'diambil' LIMIT 1`
    ).bind(barangId).first<{ id: number }>();

    if (item.status === 'diambil' || existingActiveLog) {
        return errorResponse(c, 'Conflict', `${item.label_barang} milik ${item.santri_nama} sedang berstatus diambil`, 409);
    }

    const results = await c.env.DB.batch([
        c.env.DB.prepare(
            `UPDATE barang_titipan SET status = 'diambil', updated_at = datetime('now') WHERE id = ?`
        ).bind(barangId),
        c.env.DB.prepare(
            `INSERT INTO penitipan_log
             (barang_id, santri_id, waktu_ambil, estimasi_kembali, keperluan, metode_ambil, petugas_ambil_id, status)
             VALUES (?, ?, ?, ?, ?, ?, ?, 'diambil')`
        ).bind(barangId, item.santri_id, waktuAmbil, estimasiKembali, keperluan, metode, user.userId),
    ]);

    return successResponse(
        c,
        { log_id: results[1].meta.last_row_id, barang_id: barangId, waktu_ambil: waktuAmbil, status: 'diambil' },
        `${item.label_barang} dicatat diambil oleh ${item.santri_nama}`,
        201
    );
});

// POST /api/penitipan/kembali - Pengembalian / penitipan ulang barang
penitipan.post('/kembali', authMiddleware, requirePermission('absensi', 'admin', 'guru'), async (c) => {
    const user = c.get('user');
    const body = await c.req.json();
    const barangId = Number(body?.barang_id || 0);
    const logIdInput = Number(body?.log_id || 0);
    const metode = body?.metode === 'rfid' ? 'rfid' : 'manual';
    const catatanKembali = String(body?.catatan_kembali || '').trim();
    const waktuKembali = body?.waktu_kembali ? normalizeWibDateTime(body.waktu_kembali) : nowWibDateTime();

    if (!barangId && !logIdInput) {
        return errorResponse(c, 'Validation Error', 'Barang atau log pengambilan wajib dipilih', 422);
    }

    const activeLog = logIdInput
        ? await c.env.DB.prepare(
            `SELECT l.*, b.label_barang, s.nama AS santri_nama
             FROM penitipan_log l
             JOIN barang_titipan b ON l.barang_id = b.id
             JOIN santri s ON l.santri_id = s.id
             WHERE l.id = ? AND l.status = 'diambil'`
        ).bind(logIdInput).first<{ id: number; barang_id: number; waktu_ambil: string; estimasi_kembali: string | null; label_barang: string; santri_nama: string }>()
        : await c.env.DB.prepare(
            `SELECT l.*, b.label_barang, s.nama AS santri_nama
             FROM penitipan_log l
             JOIN barang_titipan b ON l.barang_id = b.id
             JOIN santri s ON l.santri_id = s.id
             WHERE l.barang_id = ? AND l.status = 'diambil'
             ORDER BY l.id DESC LIMIT 1`
        ).bind(barangId).first<{ id: number; barang_id: number; waktu_ambil: string; estimasi_kembali: string | null; label_barang: string; santri_nama: string }>();

    if (!activeLog) {
        return errorResponse(c, 'Not Found', 'Tidak ada catatan pengambilan aktif untuk barang ini', 404);
    }

    const ambilMin = parseWibMinutes(activeLog.waktu_ambil);
    const kembaliMin = parseWibMinutes(waktuKembali);
    const durasiMenit = (ambilMin !== null && kembaliMin !== null) ? Math.max(0, kembaliMin - ambilMin) : null;
    const terlambat = activeLog.estimasi_kembali && waktuKembali > activeLog.estimasi_kembali ? 1 : 0;

    await c.env.DB.batch([
        c.env.DB.prepare(
            `UPDATE penitipan_log
             SET waktu_kembali = ?, durasi_menit = ?, terlambat = ?, metode_kembali = ?,
                 petugas_kembali_id = ?, status = 'dikembalikan', catatan_kembali = ?
             WHERE id = ?`
        ).bind(waktuKembali, durasiMenit, terlambat, metode, user.userId, catatanKembali, activeLog.id),
        c.env.DB.prepare(
            `UPDATE barang_titipan SET status = 'dititipkan', updated_at = datetime('now') WHERE id = ?`
        ).bind(activeLog.barang_id),
    ]);

    return successResponse(
        c,
        {
            log_id: activeLog.id,
            barang_id: activeLog.barang_id,
            waktu_kembali: waktuKembali,
            durasi_menit: durasiMenit,
            terlambat: terlambat === 1,
            status: 'dititipkan',
        },
        `${activeLog.label_barang} milik ${activeLog.santri_nama} diterima kembali`
    );
});

// ==================== KONTROL BELUM KEMBALI, RIWAYAT & ANALITIK ====================

// GET /api/penitipan/belum-kembali
penitipan.get('/belum-kembali', authMiddleware, async (c) => {
    const user = c.get('user');
    const { kategori_id, search } = c.req.query();
    const nowWib = nowWibDateTime();

    let where = "WHERE l.status = 'diambil'";
    const params: unknown[] = [];

    if (user.role === 'santri') {
        const ownId = await getOwnSantriId(c.env.DB, user.userId);
        if (!ownId) return successResponse(c, []);
        where += ' AND l.santri_id = ?';
        params.push(ownId);
    }
    if (kategori_id) {
        where += ' AND b.kategori_id = ?';
        params.push(Number(kategori_id));
    }
    if (search && search.trim()) {
        where += ' AND (s.nama LIKE ? OR b.label_barang LIKE ? OR b.kode_loker LIKE ? OR l.keperluan LIKE ?)';
        const kw = `%${search.trim()}%`;
        params.push(kw, kw, kw, kw);
    }

    const { results } = await c.env.DB.prepare(
        `SELECT l.*,
                b.label_barang, b.kode_loker, b.kategori_id,
                k.kode AS kategori_kode, k.nama AS kategori_nama,
                s.nama AS santri_nama, s.daerah, s.desa, s.profil_lengkap, s.rfid_uid,
                u_a.name AS petugas_ambil_nama
         FROM penitipan_log l
         JOIN barang_titipan b ON l.barang_id = b.id
         JOIN barang_kategori k ON b.kategori_id = k.id
         JOIN santri s ON l.santri_id = s.id
         LEFT JOIN users u_a ON l.petugas_ambil_id = u_a.id
         ${where}
         ORDER BY
           CASE WHEN l.estimasi_kembali IS NOT NULL AND l.estimasi_kembali < ? THEN 0 ELSE 1 END,
           COALESCE(l.estimasi_kembali, l.waktu_ambil) ASC,
           l.waktu_ambil ASC
         LIMIT 200`
    ).bind(...params, nowWib).all();

    const items = (results || []).map((row) => {
        const r = row as Record<string, unknown>;
        const est = r.estimasi_kembali ? String(r.estimasi_kembali) : null;
        const ambilMin = parseWibMinutes(String(r.waktu_ambil || ''));
        const nowMin = parseWibMinutes(nowWib);
        const durasiBerjalan = (ambilMin !== null && nowMin !== null) ? Math.max(0, nowMin - ambilMin) : 0;
        return {
            ...r,
            is_overdue: Boolean(est && est < nowWib),
            durasi_berjalan_menit: durasiBerjalan,
        };
    });

    return successResponse(c, items);
});

// GET /api/penitipan/logs
penitipan.get('/logs', authMiddleware, async (c) => {
    const user = c.get('user');
    const { kategori_id, santri_id, status, search } = c.req.query();

    let where = 'WHERE 1=1';
    const params: unknown[] = [];

    if (user.role === 'santri') {
        const ownId = await getOwnSantriId(c.env.DB, user.userId);
        if (!ownId) return successResponse(c, []);
        where += ' AND l.santri_id = ?';
        params.push(ownId);
    } else if (santri_id) {
        where += ' AND l.santri_id = ?';
        params.push(Number(santri_id));
    }

    if (kategori_id) {
        where += ' AND b.kategori_id = ?';
        params.push(Number(kategori_id));
    }
    if (status) {
        where += ' AND l.status = ?';
        params.push(status);
    }
    if (search && search.trim()) {
        where += ' AND (s.nama LIKE ? OR b.label_barang LIKE ? OR l.keperluan LIKE ?)';
        const kw = `%${search.trim()}%`;
        params.push(kw, kw, kw);
    }

    const { results } = await c.env.DB.prepare(
        `SELECT l.*,
                b.label_barang, b.kode_loker, b.kategori_id,
                k.kode AS kategori_kode, k.nama AS kategori_nama,
                s.nama AS santri_nama, s.daerah, s.desa, s.profil_lengkap,
                u_a.name AS petugas_ambil_nama,
                u_k.name AS petugas_kembali_nama
         FROM penitipan_log l
         JOIN barang_titipan b ON l.barang_id = b.id
         JOIN barang_kategori k ON b.kategori_id = k.id
         JOIN santri s ON l.santri_id = s.id
         LEFT JOIN users u_a ON l.petugas_ambil_id = u_a.id
         LEFT JOIN users u_k ON l.petugas_kembali_id = u_k.id
         ${where}
         ORDER BY l.id DESC
         LIMIT 250`
    ).bind(...params).all();

    return successResponse(c, results || []);
});

// GET /api/penitipan/analytics - Ranking santri paling sering pinjam HP / elektronik
penitipan.get('/analytics', authMiddleware, requirePermission('absensi', 'admin', 'guru'), async (c) => {
    const { periode = '30d', kategori_id } = c.req.query();
    const nowWib = nowWibDateTime();
    const nowMin = parseWibMinutes(nowWib) || 0;

    let where = 'WHERE 1=1';
    const params: unknown[] = [];

    const periodDays: Record<string, number> = { '7d': 7, '30d': 30, '90d': 90 };
    if (periodDays[periode]) {
        where += ' AND l.waktu_ambil >= ?';
        params.push(wibDateDaysAgo(periodDays[periode]));
    }
    if (kategori_id) {
        where += ' AND b.kategori_id = ?';
        params.push(Number(kategori_id));
    }

    const { results: rows } = await c.env.DB.prepare(
        `SELECT l.santri_id, l.waktu_ambil, l.estimasi_kembali, l.waktu_kembali, l.durasi_menit, l.terlambat, l.status,
                s.nama AS santri_nama, s.daerah, s.desa, s.profil_lengkap
         FROM penitipan_log l
         JOIN barang_titipan b ON l.barang_id = b.id
         JOIN santri s ON l.santri_id = s.id
         ${where}
         ORDER BY l.waktu_ambil DESC`
    ).bind(...params).all();

    interface AggEntry {
        santri_id: number;
        santri_nama: string;
        daerah: string;
        desa: string;
        profil_lengkap: string | null;
        jumlah_ambil: number;
        masih_diambil: number;
        total_durasi_menit: number;
        jumlah_terlambat: number;
        terakhir_ambil: string;
    }

    const map = new Map<number, AggEntry>();
    let totalTransaksi = 0;
    let totalDurasiMenit = 0;
    let totalTerlambat = 0;

    for (const raw of rows || []) {
        const r = raw as Record<string, unknown>;
        const sid = Number(r.santri_id);
        const waktuAmbil = String(r.waktu_ambil || '');
        const est = r.estimasi_kembali ? String(r.estimasi_kembali) : null;
        const isMasih = r.status === 'diambil';

        let dur = r.durasi_menit !== null && r.durasi_menit !== undefined ? Number(r.durasi_menit) : 0;
        if (isMasih) {
            const ambilMin = parseWibMinutes(waktuAmbil);
            dur = (ambilMin !== null && nowMin > 0) ? Math.max(0, nowMin - ambilMin) : 0;
        }
        const isLate = Number(r.terlambat || 0) === 1 || (isMasih && Boolean(est && est < nowWib));

        let entry = map.get(sid);
        if (!entry) {
            entry = {
                santri_id: sid,
                santri_nama: String(r.santri_nama || ''),
                daerah: String(r.daerah || ''),
                desa: String(r.desa || ''),
                profil_lengkap: r.profil_lengkap ? String(r.profil_lengkap) : null,
                jumlah_ambil: 0,
                masih_diambil: 0,
                total_durasi_menit: 0,
                jumlah_terlambat: 0,
                terakhir_ambil: waktuAmbil,
            };
            map.set(sid, entry);
        }

        entry.jumlah_ambil += 1;
        if (isMasih) entry.masih_diambil += 1;
        entry.total_durasi_menit += dur;
        if (isLate) entry.jumlah_terlambat += 1;
        if (waktuAmbil > entry.terakhir_ambil) entry.terakhir_ambil = waktuAmbil;

        totalTransaksi += 1;
        totalDurasiMenit += dur;
        if (isLate) totalTerlambat += 1;
    }

    const ranking = Array.from(map.values()).sort((a, b) =>
        b.jumlah_ambil - a.jumlah_ambil ||
        b.jumlah_terlambat - a.jumlah_terlambat ||
        b.total_durasi_menit - a.total_durasi_menit
    );

    return successResponse(c, {
        periode,
        summary: {
            total_transaksi: totalTransaksi,
            total_santri_unik: ranking.length,
            total_durasi_menit: totalDurasiMenit,
            total_terlambat: totalTerlambat,
        },
        ranking,
    });
});

// DELETE /api/penitipan/logs/:id
penitipan.delete('/logs/:id', authMiddleware, requirePermission('absensi', 'admin', 'guru'), async (c) => {
    const id = Number(c.req.param('id'));
    const existing = await c.env.DB.prepare('SELECT id, barang_id, status FROM penitipan_log WHERE id = ?')
        .bind(id)
        .first<{ id: number; barang_id: number; status: string }>();
    if (!existing) return errorResponse(c, 'Not Found', 'Log tidak ditemukan', 404);
    if (existing.status === 'diambil') {
        return errorResponse(c, 'Conflict', 'Log aktif tidak bisa dihapus sebelum barang diterima kembali', 409);
    }

    await c.env.DB.prepare('DELETE FROM penitipan_log WHERE id = ?').bind(id).run();
    return successResponse(c, { id }, 'Riwayat penitipan dihapus');
});

export default penitipan;
