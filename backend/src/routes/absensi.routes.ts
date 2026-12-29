import { Hono } from 'hono';
import type { Env } from '../types/env.d';
import { authMiddleware, requireRole, requirePermission } from '../middleware/auth.middleware';
import { successResponse, errorResponse, paginatedResponse, getPagination } from '../utils/response';

const absensi = new Hono<{ Bindings: Env }>();

// GET /api/absensi
absensi.get('/', authMiddleware, async (c) => {
    const query = c.req.query();
    const { page, offset: defaultOffset } = getPagination(query);
    const limit = Math.min(1000, Math.max(1, parseInt(query.limit || '10', 10) || 10));
    const offset = (page - 1) * limit;
    void defaultOffset;
    const user = c.get('user');

    let where = 'WHERE 1=1';
    const params: unknown[] = [];

    if (query.tanggal) { where += ' AND a.tanggal = ?'; params.push(query.tanggal); }
    if (query.sesi_id) { where += ' AND a.sesi_id = ?'; params.push(query.sesi_id); }
    if (query.kelas_id) { where += ' AND a.kelas_id = ?'; params.push(query.kelas_id); }
    if (query.periode_id && query.periode_id !== 'all') {
        const periode = await c.env.DB.prepare(
            'SELECT kelas_id, start_date, target_date FROM kelas_kitab WHERE id = ?'
        ).bind(Number(query.periode_id)).first<{ kelas_id: number; start_date: string | null; target_date: string | null }>();
        if (periode) {
            where += ' AND a.kelas_id = ?';
            params.push(periode.kelas_id);
            if (periode.start_date) { where += ' AND a.tanggal >= ?'; params.push(periode.start_date); }
            if (periode.target_date) { where += ' AND a.tanggal <= ?'; params.push(periode.target_date); }
        }
    }

    // Role-based filtering
    if (user.role === 'santri') {
        const santriData = await c.env.DB.prepare('SELECT id FROM santri WHERE user_id = ?')
            .bind(user.userId).first<{ id: number }>();
        if (!santriData) return paginatedResponse(c, [], page, limit, 0);
        where += ' AND a.santri_id = ?';
        params.push(santriData.id);
    }

    const total = await c.env.DB.prepare(
        `SELECT COUNT(*) as count FROM absensi a JOIN santri s ON a.santri_id = s.id ${where}`
    ).bind(...params).first<{ count: number }>();

    const results = await c.env.DB.prepare(
        `SELECT a.*, s.nama as santri_nama, s.foto as santri_foto, kl.nama_kelas, ses.nama_sesi
     FROM absensi a 
     JOIN santri s ON a.santri_id = s.id 
     JOIN kelas kl ON a.kelas_id = kl.id
     JOIN sesi ses ON a.sesi_id = ses.id
     ${where} ORDER BY a.tanggal DESC, a.created_at DESC LIMIT ? OFFSET ?`
    ).bind(...params, limit, offset).all();

    return paginatedResponse(c, results.results, page, limit, total?.count || 0);
});

// POST /api/absensi - Batch insert
absensi.post('/', authMiddleware, requirePermission('absensi', 'admin', 'guru'), async (c) => {
    const body = await c.req.json();
    const { tanggal, sesi_id, kelas_id, records = [] } = body;

    if (!tanggal || !sesi_id || !kelas_id || records.length === 0) {
        return errorResponse(c, 'Validation Error', 'Tanggal, sessi_id, kelas_id, dan records wajib diisi', 422);
    }

    const statements = records.map((record: any) =>
        c.env.DB.prepare(
            'INSERT OR REPLACE INTO absensi (santri_id, kelas_id, sesi_id, tanggal, status) VALUES (?, ?, ?, ?, ?)'
        ).bind(record.santri_id, kelas_id, sesi_id, tanggal, record.status)
    );

    try {
        await c.env.DB.batch(statements);
        return successResponse(c, { saved: records.length }, `${records.length} absensi berhasil disimpan`, 201);
    } catch (err: any) {
        return errorResponse(c, 'Database Error', err.message);
    }
});

// GET /api/absensi/rekap
absensi.get('/rekap', authMiddleware, requireRole('admin', 'guru', 'santri'), async (c) => {
    const query = c.req.query();
    const bulan = query.bulan; // format: YYYY-MM
    const kelas_id = query.kelas_id;
    const user = c.get('user');

    let where = 'WHERE 1=1';
    const params: unknown[] = [];

    if (bulan) {
        where += ' AND strftime(\'%Y-%m\', a.tanggal) = ?';
        params.push(bulan);
    }
    if (kelas_id) {
        where += ' AND a.kelas_id = ?';
        params.push(kelas_id);
    }

    let santriWhere = "WHERE s.status = 'aktif'";
    if (user.role === 'santri') {
        santriWhere += ' AND s.user_id = ?';
        params.push(user.userId);
    }

    const results = await c.env.DB.prepare(
        `SELECT s.id, s.nama,
     SUM(CASE WHEN a.status = 'hadir' THEN 1 ELSE 0 END) as hadir,
     SUM(CASE WHEN a.status = 'izin' THEN 1 ELSE 0 END) as izin,
     SUM(CASE WHEN a.status = 'sakit' THEN 1 ELSE 0 END) as sakit,
     SUM(CASE WHEN a.status = 'alfa' THEN 1 ELSE 0 END) as alfa,
     SUM(CASE WHEN a.status = 'cuti' THEN 1 ELSE 0 END) as cuti,
     COUNT(a.id) as total
     FROM santri s 
     LEFT JOIN absensi a ON s.id = a.santri_id AND ${where.replace('WHERE 1=1 AND', '1=1 AND').replace('WHERE 1=1', '1=1')}
     ${santriWhere}
     GROUP BY s.id ORDER BY s.nama ASC`
    ).bind(...params).all();

    return successResponse(c, results.results);
});

// GET /api/absensi/heatmap - Matriks kehadiran santri x sesi & data atensi
absensi.get('/heatmap', authMiddleware, requirePermission('absensi', 'admin', 'guru'), async (c) => {
    const query = c.req.query();
    const bulan = query.bulan;
    const startDate = query.start_date;
    const endDate = query.end_date;
    const kelasId = query.kelas_id ? Number(query.kelas_id) : null;

    const sesiRes = await c.env.DB.prepare(
        'SELECT id, nama_sesi, jam_mulai, jam_selesai FROM sesi WHERE aktif = 1 ORDER BY id ASC'
    ).all<{ id: number; nama_sesi: string; jam_mulai: string; jam_selesai: string }>();

    const joinConditions: string[] = ['s.id = a.santri_id'];
    const joinParams: unknown[] = [];

    if (startDate && endDate) {
        joinConditions.push('a.tanggal >= ? AND a.tanggal <= ?');
        joinParams.push(startDate, endDate);
    } else if (bulan) {
        joinConditions.push("strftime('%Y-%m', a.tanggal) = ?");
        joinParams.push(bulan);
    }

    let kelasJoin = '';
    const params: unknown[] = [];
    if (kelasId) {
        kelasJoin = "JOIN kelas_santri ks ON s.id = ks.santri_id AND ks.kelas_id = ? AND ks.status = 'aktif'";
        params.push(kelasId);
        joinConditions.push('a.kelas_id = ?');
        joinParams.push(kelasId);
    }
    params.push(...joinParams);

    const raw = await c.env.DB.prepare(
        `SELECT s.id, s.nama, a.sesi_id,
            SUM(CASE WHEN a.status = 'hadir' THEN 1 ELSE 0 END) as hadir,
            SUM(CASE WHEN a.status = 'izin' THEN 1 ELSE 0 END) as izin,
            SUM(CASE WHEN a.status = 'sakit' THEN 1 ELSE 0 END) as sakit,
            SUM(CASE WHEN a.status = 'alfa' THEN 1 ELSE 0 END) as alfa,
            SUM(CASE WHEN a.status = 'cuti' THEN 1 ELSE 0 END) as cuti,
            COUNT(a.id) as total
         FROM santri s
         ${kelasJoin}
         LEFT JOIN absensi a ON ${joinConditions.join(' AND ')}
         WHERE s.status = 'aktif'
         GROUP BY s.id, a.sesi_id
         ORDER BY s.nama ASC`
    ).bind(...params).all<{
        id: number;
        nama: string;
        sesi_id: number | null;
        hadir: number;
        izin: number;
        sakit: number;
        alfa: number;
        cuti: number;
        total: number;
    }>();

    const map = new Map<number, {
        id: number;
        nama: string;
        hadir: number;
        izin: number;
        sakit: number;
        alfa: number;
        cuti: number;
        total: number;
        pct: number;
        by_sesi: Record<number, { hadir: number; total: number; pct: number | null }>;
    }>();

    for (const r of raw.results) {
        let entry = map.get(r.id);
        if (!entry) {
            entry = {
                id: r.id,
                nama: r.nama,
                hadir: 0,
                izin: 0,
                sakit: 0,
                alfa: 0,
                cuti: 0,
                total: 0,
                pct: 0,
                by_sesi: {}
            };
            map.set(r.id, entry);
        }
        if (r.sesi_id != null && r.total > 0) {
            const h = Number(r.hadir || 0);
            const t = Number(r.total || 0);
            entry.hadir += h;
            entry.izin += Number(r.izin || 0);
            entry.sakit += Number(r.sakit || 0);
            entry.alfa += Number(r.alfa || 0);
            entry.cuti += Number(r.cuti || 0);
            entry.total += t;
            entry.by_sesi[r.sesi_id] = {
                hadir: h,
                total: t,
                pct: t > 0 ? Math.round((h / t) * 100) : null
            };
        }
    }

    const rows = Array.from(map.values()).map((entry) => ({
        ...entry,
        pct: entry.total > 0 ? Math.round((entry.hadir / entry.total) * 100) : 0
    }));

    return successResponse(c, {
        sesi: sesiRes.results,
        rows
    });
});

/**
 * Build normalized UID candidates so 4-byte Mifare cards work identically
 * across USB keyboard-wedge readers (10-digit LE/BE decimal) and Android Web NFC (colon hex).
 */
function buildRfidCandidates(rawUid: string): string[] {
    const clean = rawUid.trim().toLowerCase();
    if (!clean) return [];
    const set = new Set<string>([clean]);

    const hexBytes = clean.split(/[:\-\s]+/).filter(Boolean);
    if (hexBytes.length >= 4 && hexBytes.every(b => /^[0-9a-f]{2}$/.test(b))) {
        set.add(hexBytes.join(':'));
        set.add(hexBytes.join(''));
        if (hexBytes.length === 4) {
            const leNum = parseInt([...hexBytes].reverse().join(''), 16);
            const beNum = parseInt(hexBytes.join(''), 16);
            set.add(String(leNum));
            set.add(String(leNum).padStart(10, '0'));
            set.add(String(beNum));
            set.add(String(beNum).padStart(10, '0'));
        }
    } else if (/^\d{1,10}$/.test(clean)) {
        const num = Number(clean);
        if (Number.isFinite(num) && num >= 0 && num <= 0xffffffff) {
            const hex8 = num.toString(16).padStart(8, '0');
            const pairs = hex8.match(/.{2}/g) || [];
            set.add(String(num));
            set.add(String(num).padStart(10, '0'));
            set.add(hex8);
            set.add(pairs.join(':'));
            set.add([...pairs].reverse().join(''));
            set.add([...pairs].reverse().join(':'));
        }
    }

    return Array.from(set);
}

// POST /api/absensi/rfid-tap - Record attendance via RFID card UID
absensi.post('/rfid-tap', authMiddleware, requirePermission('absensi', 'admin', 'guru'), async (c) => {
    const { rfid_uid, kelas_id, sesi_id, tanggal, status = 'hadir' } = await c.req.json();
    const cleanUid = String(rfid_uid || '').trim();

    if (!cleanUid || !kelas_id || !sesi_id || !tanggal) {
        return errorResponse(c, 'Validation Error', 'RFID UID, kelas, sesi, dan tanggal wajib diisi', 422);
    }

    const candidates = buildRfidCandidates(cleanUid);
    const placeholders = candidates.map(() => '?').join(', ');
    const santri = await c.env.DB.prepare(
        `SELECT id, nama, daerah, desa, profil_lengkap, rfid_uid FROM santri WHERE TRIM(LOWER(rfid_uid)) IN (${placeholders}) LIMIT 1`
    ).bind(...candidates).first<any>();

    if (!santri) {
        return errorResponse(c, 'Not Found', `Kartu RFID "${cleanUid}" belum terdaftar pada santri`, 404);
    }

    const existing = await c.env.DB.prepare(
        'SELECT id, status, waktu_absen FROM absensi WHERE santri_id = ? AND kelas_id = ? AND sesi_id = ? AND tanggal = ? LIMIT 1'
    ).bind(santri.id, Number(kelas_id), Number(sesi_id), tanggal).first<{ id: number; status: string; waktu_absen: string | null }>();

    if (existing) {
        return successResponse(c, {
            santri,
            status: existing.status,
            tanggal,
            waktu_absen: existing.waktu_absen,
            sesi_id: Number(sesi_id),
            kelas_id: Number(kelas_id),
            already_recorded: true
        }, `${santri.nama} sudah tercatat absen (${existing.status}) pada pukul ${existing.waktu_absen || '-'}`);
    }

    const now = new Date();
    const waktuAbsen = now.toLocaleTimeString('id-ID', {
        timeZone: 'Asia/Jakarta',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
    }).replace(/\./g, ':');

    await c.env.DB.prepare(
        'INSERT INTO absensi (santri_id, kelas_id, sesi_id, tanggal, status, waktu_absen) VALUES (?, ?, ?, ?, ?, ?)'
    ).bind(santri.id, Number(kelas_id), Number(sesi_id), tanggal, status, waktuAbsen).run();

    return successResponse(c, {
        santri,
        status,
        tanggal,
        waktu_absen: waktuAbsen,
        sesi_id: Number(sesi_id),
        kelas_id: Number(kelas_id),
        already_recorded: false,
        tapped_at: now.toISOString()
    }, `Selamat Datang, ${santri.nama}`);
});

// POST /api/absensi/pair-rfid - Quick pair RFID UID to a santri
absensi.post('/pair-rfid', authMiddleware, requirePermission('absensi', 'admin', 'guru'), async (c) => {
    const { santri_id, rfid_uid } = await c.req.json();
    const cleanUid = String(rfid_uid || '').trim();
    if (!santri_id || !cleanUid) {
        return errorResponse(c, 'Validation Error', 'santri_id dan rfid_uid wajib diisi', 422);
    }

    const candidates = buildRfidCandidates(cleanUid);
    const placeholders = candidates.map(() => '?').join(', ');
    const conflict = await c.env.DB.prepare(
        `SELECT id, nama FROM santri WHERE TRIM(LOWER(rfid_uid)) IN (${placeholders}) AND id != ? LIMIT 1`
    ).bind(...candidates, Number(santri_id)).first<{ id: number; nama: string }>();
    if (conflict) {
        return errorResponse(c, 'Conflict', `Kartu RFID sudah dipakai oleh ${conflict.nama}`, 409);
    }

    await c.env.DB.prepare('UPDATE santri SET rfid_uid = ?, updated_at = datetime("now") WHERE id = ?')
        .bind(cleanUid, Number(santri_id)).run();

    return successResponse(c, { santri_id: Number(santri_id), rfid_uid: cleanUid }, 'Kartu RFID berhasil dipasangkan');
});

// GET /api/absensi/izin - Daftar izin/cuti terjadwal
absensi.get('/izin', authMiddleware, requirePermission('absensi', 'admin', 'guru'), async (c) => {
    const { tanggal, santri_id } = c.req.query();
    let where = 'WHERE 1=1';
    const params: unknown[] = [];

    if (tanggal) {
        where += ' AND i.tanggal_mulai <= ? AND i.tanggal_selesai >= ?';
        params.push(tanggal, tanggal);
    }
    if (santri_id) {
        where += ' AND i.santri_id = ?';
        params.push(Number(santri_id));
    }

    const res = await c.env.DB.prepare(
        `SELECT i.*, s.nama as santri_nama, u.name as created_by_name
         FROM izin_santri i
         JOIN santri s ON i.santri_id = s.id
         LEFT JOIN users u ON i.created_by = u.id
         ${where}
         ORDER BY i.tanggal_mulai DESC, i.id DESC
         LIMIT 200`
    ).bind(...params).all();

    return successResponse(c, res.results);
});

// POST /api/absensi/izin - Tambah izin/cuti terjadwal
absensi.post('/izin', authMiddleware, requirePermission('absensi', 'admin', 'guru'), async (c) => {
    const user = c.get('user');
    const { santri_id, jenis, tanggal_mulai, tanggal_selesai, keterangan = '' } = await c.req.json();

    if (!santri_id || !['izin', 'cuti'].includes(jenis) || !tanggal_mulai || !tanggal_selesai) {
        return errorResponse(c, 'Validation Error', 'santri_id, jenis (izin/cuti), tanggal_mulai, dan tanggal_selesai wajib diisi', 422);
    }
    if (tanggal_mulai > tanggal_selesai) {
        return errorResponse(c, 'Validation Error', 'tanggal_mulai tidak boleh lebih besar dari tanggal_selesai', 422);
    }

    const info = await c.env.DB.prepare(
        'INSERT INTO izin_santri (santri_id, jenis, tanggal_mulai, tanggal_selesai, keterangan, created_by) VALUES (?, ?, ?, ?, ?, ?)'
    ).bind(Number(santri_id), jenis, tanggal_mulai, tanggal_selesai, String(keterangan).trim(), user.userId).run();

    return successResponse(c, { id: info.meta.last_row_id }, 'Izin/cuti terjadwal berhasil ditambahkan', 201);
});

// DELETE /api/absensi/izin/:id - Hapus izin/cuti terjadwal
absensi.delete('/izin/:id', authMiddleware, requirePermission('absensi', 'admin', 'guru'), async (c) => {
    const id = Number(c.req.param('id'));
    await c.env.DB.prepare('DELETE FROM izin_santri WHERE id = ?').bind(id).run();
    return successResponse(c, { id }, 'Izin/cuti berhasil dihapus');
});

// GET /api/absensi/koreksi - Daftar pengajuan koreksi absensi
absensi.get('/koreksi', authMiddleware, requirePermission('absensi', 'admin', 'guru'), async (c) => {
    const { status_approval } = c.req.query();
    let where = 'WHERE 1=1';
    const params: unknown[] = [];

    if (status_approval) {
        where += ' AND k.status_approval = ?';
        params.push(status_approval);
    }

    const res = await c.env.DB.prepare(
        `SELECT k.*, s.nama as santri_nama, kl.nama_kelas, ses.nama_sesi,
                u1.name as diajukan_oleh_nama, u2.name as reviewed_by_nama
         FROM koreksi_absensi k
         JOIN santri s ON k.santri_id = s.id
         JOIN kelas kl ON k.kelas_id = kl.id
         JOIN sesi ses ON k.sesi_id = ses.id
         LEFT JOIN users u1 ON k.diajukan_oleh = u1.id
         LEFT JOIN users u2 ON k.reviewed_by = u2.id
         ${where}
         ORDER BY CASE WHEN k.status_approval = 'pending' THEN 0 ELSE 1 END, k.created_at DESC
         LIMIT 200`
    ).bind(...params).all();

    return successResponse(c, res.results);
});

// POST /api/absensi/koreksi - Ajukan koreksi status absensi
absensi.post('/koreksi', authMiddleware, requirePermission('absensi', 'admin', 'guru'), async (c) => {
    const user = c.get('user');
    const { santri_id, kelas_id, sesi_id, tanggal, status_lama, status_baru, alasan } = await c.req.json();
    const valid = ['hadir', 'izin', 'sakit', 'alfa', 'cuti'];

    if (!santri_id || !kelas_id || !sesi_id || !tanggal || !valid.includes(status_lama) || !valid.includes(status_baru) || !String(alasan || '').trim()) {
        return errorResponse(c, 'Validation Error', 'Semua field koreksi absensi dan alasan wajib diisi', 422);
    }

    const info = await c.env.DB.prepare(
        `INSERT INTO koreksi_absensi (santri_id, kelas_id, sesi_id, tanggal, status_lama, status_baru, alasan, diajukan_oleh)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(Number(santri_id), Number(kelas_id), Number(sesi_id), tanggal, status_lama, status_baru, String(alasan).trim(), user.userId).run();

    return successResponse(c, { id: info.meta.last_row_id }, 'Pengajuan koreksi absensi berhasil dikirim', 201);
});

// PUT /api/absensi/koreksi/:id - Setujui atau tolak koreksi absensi (Admin)
absensi.put('/koreksi/:id', authMiddleware, requirePermission('absensi', 'admin'), async (c) => {
    const id = Number(c.req.param('id'));
    const user = c.get('user');
    const { action } = await c.req.json();

    if (!['disetujui', 'ditolak'].includes(action)) {
        return errorResponse(c, 'Validation Error', 'Action harus disetujui atau ditolak', 422);
    }

    const row = await c.env.DB.prepare('SELECT * FROM koreksi_absensi WHERE id = ?').bind(id).first<any>();
    if (!row) return errorResponse(c, 'Not Found', 'Pengajuan koreksi tidak ditemukan', 404);
    if (row.status_approval !== 'pending') {
        return errorResponse(c, 'Conflict', 'Pengajuan koreksi sudah diproses sebelumnya', 409);
    }

    const stmts = [
        c.env.DB.prepare(
            "UPDATE koreksi_absensi SET status_approval = ?, reviewed_by = ?, reviewed_at = datetime('now') WHERE id = ?"
        ).bind(action, user.userId, id)
    ];

    if (action === 'disetujui') {
        stmts.push(
            c.env.DB.prepare(
                'INSERT OR REPLACE INTO absensi (santri_id, kelas_id, sesi_id, tanggal, status) VALUES (?, ?, ?, ?, ?)'
            ).bind(row.santri_id, row.kelas_id, row.sesi_id, row.tanggal, row.status_baru)
        );
    }

    await c.env.DB.batch(stmts);
    return successResponse(c, { id, status_approval: action }, `Koreksi absensi ${action}`);
});

// GET /api/absensi/my-scopes - Cakupan PJ Absen / Wali Gedung milik user aktif
absensi.get('/my-scopes', authMiddleware, requirePermission('absensi', 'admin', 'guru'), async (c) => {
    const user = c.get('user');
    const res = await c.env.DB.prepare(
        `SELECT sc.*, kl.nama_kelas, kl.gedung as kelas_gedung, ses.nama_sesi
         FROM user_scopes sc
         LEFT JOIN kelas kl ON sc.kelas_id = kl.id
         LEFT JOIN sesi ses ON sc.sesi_id = ses.id
         WHERE sc.user_id = ?
         ORDER BY sc.id ASC`
    ).bind(user.userId).all();
    return successResponse(c, res.results);
});

// GET /api/absensi/scopes - Daftar seluruh penugasan PJ Absen / Wali Gedung (Admin)
absensi.get('/scopes', authMiddleware, requirePermission('absensi', 'admin'), async (c) => {
    const [scopesRes, usersRes] = await Promise.all([
        c.env.DB.prepare(
            `SELECT sc.*, u.name as user_name, u.email as user_email, kl.nama_kelas, ses.nama_sesi
             FROM user_scopes sc
             JOIN users u ON sc.user_id = u.id
             LEFT JOIN kelas kl ON sc.kelas_id = kl.id
             LEFT JOIN sesi ses ON sc.sesi_id = ses.id
             ORDER BY sc.id DESC`
        ).all(),
        c.env.DB.prepare(
            "SELECT id, name, email, role FROM users WHERE role IN ('guru', 'admin') AND status = 'active' ORDER BY name ASC"
        ).all()
    ]);
    return successResponse(c, { scopes: scopesRes.results, staff: usersRes.results });
});

// POST /api/absensi/scopes - Tambah penugasan PJ Absen / Wali Gedung (Admin)
absensi.post('/scopes', authMiddleware, requireRole('admin'), async (c) => {
    const { user_id, scope_type, kelas_id = null, gedung = null, sesi_id = null } = await c.req.json();
    if (!user_id || !['pj_absen', 'wali_gedung'].includes(scope_type)) {
        return errorResponse(c, 'Validation Error', 'user_id dan scope_type (pj_absen / wali_gedung) wajib diisi', 422);
    }
    const info = await c.env.DB.prepare(
        'INSERT INTO user_scopes (user_id, scope_type, kelas_id, gedung, sesi_id) VALUES (?, ?, ?, ?, ?)'
    ).bind(
        Number(user_id),
        scope_type,
        kelas_id ? Number(kelas_id) : null,
        gedung ? String(gedung).trim() : null,
        sesi_id ? Number(sesi_id) : null
    ).run();
    return successResponse(c, { id: info.meta.last_row_id }, 'Penugasan cakupan berhasil disimpan', 201);
});

// DELETE /api/absensi/scopes/:id - Hapus penugasan cakupan (Admin)
absensi.delete('/scopes/:id', authMiddleware, requireRole('admin'), async (c) => {
    const id = Number(c.req.param('id'));
    await c.env.DB.prepare('DELETE FROM user_scopes WHERE id = ?').bind(id).run();
    return successResponse(c, { id }, 'Penugasan cakupan dihapus');
});

// GET /api/absensi/kode-ortu - Daftar kode akses orang tua per santri (Admin)
absensi.get('/kode-ortu', authMiddleware, requirePermission('absensi', 'admin'), async (c) => {
    const res = await c.env.DB.prepare(
        "SELECT id, nama, wali, kode_akses FROM santri WHERE status = 'aktif' ORDER BY nama ASC"
    ).all();
    return successResponse(c, res.results);
});

// POST /api/absensi/generate-kode-ortu - Generate kode akses untuk santri aktif yang belum punya (Admin)
absensi.post('/generate-kode-ortu', authMiddleware, requireRole('admin'), async (c) => {
    const missing = await c.env.DB.prepare(
        "SELECT id FROM santri WHERE status = 'aktif' AND (kode_akses IS NULL OR TRIM(kode_akses) = '')"
    ).all<{ id: number }>();

    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const makeCode = () => {
        let out = 'ALB-';
        for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
        return out;
    };

    if (missing.results.length > 0) {
        const stmts = missing.results.map((s) =>
            c.env.DB.prepare('UPDATE santri SET kode_akses = ? WHERE id = ?').bind(makeCode(), s.id)
        );
        await c.env.DB.batch(stmts);
    }

    const all = await c.env.DB.prepare(
        "SELECT id, nama, wali, kode_akses FROM santri WHERE status = 'aktif' ORDER BY nama ASC"
    ).all();
    return successResponse(c, { generated: missing.results.length, list: all.results }, `${missing.results.length} kode akses baru dibuat`);
});

export default absensi;
