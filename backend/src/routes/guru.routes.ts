import { Hono } from 'hono';
import type { Env } from '../types/env.d';
import { authMiddleware, requireRole, requirePermission } from '../middleware/auth.middleware';
import { successResponse, errorResponse, getPagination } from '../utils/response';
import { hashPassword } from '../utils/password';

const guru = new Hono<{ Bindings: Env }>();

interface ActivePeriodeRow {
    id: number;
    kelas_id: number;
    kitab_id: number;
    keterangan: string | null;
    tahun: number | null;
    status: string;
    nama_kitab: string;
    nama_kelas: string;
}

interface KitabAssignmentRow {
    id: number;
    guru_id: number;
    kitab_id: number;
    jilid_id: number | null;
    halaman_awal: number | null;
    halaman_akhir: number | null;
    nama_kitab: string;
    nomor_jilid: number | null;
}

interface ActiveAssignmentRow {
    id: number;
    guru_id: number;
    kitab_id: number | null;
    nama_kitab: string | null;
    jilid: number | null;
    start_page: number | null;
    end_page: number | null;
    periode_id: number | null;
    nama_kelas: string | null;
    periode_keterangan: string | null;
}

async function getActivePeriode(db: D1Database): Promise<ActivePeriodeRow | null> {
    return db.prepare(`
        SELECT kk.id, kk.kelas_id, kk.kitab_id, kk.keterangan, kk.tahun, kk.status,
               kt.nama_kitab, k.nama_kelas
        FROM kelas_kitab kk
        JOIN kelas k ON kk.kelas_id = k.id
        JOIN kitab kt ON kk.kitab_id = kt.id
        ORDER BY CASE WHEN kk.status = 'aktif' THEN 0 ELSE 1 END, kk.tahun DESC, kk.start_date DESC
        LIMIT 1
    `).first<ActivePeriodeRow>();
}

// GET /api/guru
guru.get('/', authMiddleware, requirePermission('terobosan', 'admin', 'guru'), async (c) => {
    const query = c.req.query();
    const { page, limit, offset } = getPagination(query);
    const search = (query.search || '').trim();
    const includeInactive = query.include_inactive === '1';

    let where = 'WHERE 1=1';
    const params: unknown[] = [];
    if (!includeInactive) {
        where += " AND COALESCE(u.status, 'active') = 'active'";
    }
    if (search) {
        where += " AND (g.nama LIKE ? OR COALESCE(g.nomor_whatsapp, '') LIKE ? OR COALESCE(u.email, '') LIKE ?)";
        const like = `%${search}%`;
        params.push(like, like, like);
    }

    const total = await c.env.DB.prepare(
        `SELECT COUNT(*) as count FROM guru g LEFT JOIN users u ON g.user_id = u.id ${where}`
    ).bind(...params).first<{ count: number }>();

    const [results, activePeriode] = await Promise.all([
        c.env.DB.prepare(
            `SELECT g.*, u.email, u.status as user_status, u.role as user_role
             FROM guru g
             LEFT JOIN users u ON g.user_id = u.id
             ${where}
             ORDER BY g.nama ASC
             LIMIT ? OFFSET ?`
        ).bind(...params, limit, offset).all(),
        getActivePeriode(c.env.DB),
    ]);

    const guruList = results.results as Array<{ id: number } & Record<string, unknown>>;
    const guruIds = guruList.map((g) => g.id);

    const kitabByGuru = new Map<number, KitabAssignmentRow[]>();
    const activeByGuru = new Map<number, ActiveAssignmentRow[]>();

    if (guruIds.length > 0) {
        const placeholders = guruIds.map(() => '?').join(',');
        const [kitabsRes, activeRes] = await Promise.all([
            c.env.DB.prepare(
                `SELECT gk.*, k.nama_kitab, kj.nomor_jilid
                 FROM guru_kitab gk
                 JOIN kitab k ON gk.kitab_id = k.id
                 LEFT JOIN kitab_jilid kj ON gk.jilid_id = kj.id
                 WHERE gk.guru_id IN (${placeholders})
                 ORDER BY k.nama_kitab ASC, kj.nomor_jilid ASC`
            ).bind(...guruIds).all<KitabAssignmentRow>(),
            activePeriode
                ? c.env.DB.prepare(
                    `SELECT kg.id, kg.guru_id, kg.kitab_id, k.nama_kitab, kg.jilid,
                            kg.start_page, kg.end_page, kg.periode_id, kl.nama_kelas,
                            kk.keterangan as periode_keterangan
                     FROM kelas_guru kg
                     LEFT JOIN kitab k ON kg.kitab_id = k.id
                     LEFT JOIN kelas kl ON kg.kelas_id = kl.id
                     LEFT JOIN kelas_kitab kk ON kg.periode_id = kk.id
                     WHERE kg.periode_id = ? AND kg.guru_id IN (${placeholders})
                     ORDER BY kg.jilid ASC, kg.start_page ASC`
                ).bind(activePeriode.id, ...guruIds).all<ActiveAssignmentRow>()
                : Promise.resolve({ results: [] as ActiveAssignmentRow[] }),
        ]);

        for (const row of kitabsRes.results || []) {
            const bucket = kitabByGuru.get(row.guru_id) || [];
            bucket.push(row);
            kitabByGuru.set(row.guru_id, bucket);
        }
        for (const row of activeRes.results || []) {
            const bucket = activeByGuru.get(row.guru_id) || [];
            bucket.push(row);
            activeByGuru.set(row.guru_id, bucket);
        }
    }

    const enrichedList = guruList.map((g) => ({
        ...g,
        kitab_assignments: kitabByGuru.get(g.id) || [],
        active_assignments: activeByGuru.get(g.id) || [],
    }));

    const totalCount = total?.count || 0;
    return c.json({
        success: true,
        data: enrichedList,
        message: 'Success',
        meta: {
            page,
            limit,
            total: totalCount,
            totalPages: Math.ceil(totalCount / limit),
            active_periode: activePeriode
                ? {
                    id: activePeriode.id,
                    keterangan: activePeriode.keterangan,
                    nama_kitab: activePeriode.nama_kitab,
                    nama_kelas: activePeriode.nama_kelas,
                    tahun: activePeriode.tahun,
                    status: activePeriode.status,
                }
                : null,
        },
    });
});

// POST /api/guru
guru.post('/', authMiddleware, requireRole('admin'), async (c) => {
    const body = await c.req.json();
    const nama = typeof body.nama === 'string' ? body.nama.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const nomor_whatsapp = typeof body.nomor_whatsapp === 'string' ? body.nomor_whatsapp.trim() : '';
    const kitab_assignments = Array.isArray(body.kitab_assignments) ? body.kitab_assignments : [];

    if (!nama || !email || !password) {
        return errorResponse(c, 'Validation Error', 'Nama, email, dan password wajib diisi', 422);
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return errorResponse(c, 'Validation Error', 'Format email tidak valid', 422);
    }
    if (password.length < 8) {
        return errorResponse(c, 'Validation Error', 'Password minimal 8 karakter', 422);
    }

    const existing = await c.env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
    if (existing) return errorResponse(c, 'Email exists', 'Email sudah terdaftar', 400);

    const password_hash = await hashPassword(password);

    const userResult = await c.env.DB.prepare(
        "INSERT INTO users (email, password_hash, name, role, status) VALUES (?, ?, ?, 'guru', 'active') RETURNING id"
    ).bind(email, password_hash, nama).first<{ id: number }>();

    if (!userResult) return errorResponse(c, 'DB Error', 'Gagal membuat akun guru', 500);

    const guruResult = await c.env.DB.prepare(
        'INSERT INTO guru (user_id, nama, nomor_whatsapp) VALUES (?, ?, ?) RETURNING id'
    ).bind(userResult.id, nama, nomor_whatsapp || null).first<{ id: number }>();

    if (!guruResult) return errorResponse(c, 'DB Error', 'Gagal membuat profil guru', 500);

    // Insert kitab assignments in batch
    const validAssignments = kitab_assignments.filter((ka: { kitab_id?: number }) => Number(ka?.kitab_id) > 0);
    if (validAssignments.length > 0) {
        await c.env.DB.batch(
            validAssignments.map((ka: { kitab_id: number; jilid_id?: number | null; halaman_awal?: number | null; halaman_akhir?: number | null }) =>
                c.env.DB.prepare(
                    'INSERT INTO guru_kitab (guru_id, kitab_id, jilid_id, halaman_awal, halaman_akhir) VALUES (?, ?, ?, ?, ?)'
                ).bind(guruResult.id, Number(ka.kitab_id), ka.jilid_id || null, ka.halaman_awal || null, ka.halaman_akhir || null)
            )
        );
    }

    return successResponse(c, { guru_id: guruResult.id }, 'Guru berhasil ditambahkan', 201);
});

// GET /api/guru/:id
guru.get('/:id', authMiddleware, async (c) => {
    const id = parseInt(c.req.param('id'), 10);
    if (!Number.isFinite(id) || id <= 0) return errorResponse(c, 'Validation Error', 'ID guru tidak valid', 422);

    const result = await c.env.DB.prepare(
        'SELECT g.*, u.email, u.status as user_status, u.role as user_role FROM guru g LEFT JOIN users u ON g.user_id = u.id WHERE g.id = ?'
    ).bind(id).first();

    if (!result) return errorResponse(c, 'Not Found', 'Guru tidak ditemukan', 404);

    const [kitabs, activePeriode] = await Promise.all([
        c.env.DB.prepare(
            `SELECT gk.*, k.nama_kitab, kj.nomor_jilid FROM guru_kitab gk
             JOIN kitab k ON gk.kitab_id = k.id
             LEFT JOIN kitab_jilid kj ON gk.jilid_id = kj.id
             WHERE gk.guru_id = ?
             ORDER BY k.nama_kitab ASC, kj.nomor_jilid ASC`
        ).bind(id).all(),
        getActivePeriode(c.env.DB),
    ]);

    const activeAssignments = activePeriode
        ? await c.env.DB.prepare(
            `SELECT kg.id, kg.guru_id, kg.kitab_id, k.nama_kitab, kg.jilid,
                    kg.start_page, kg.end_page, kg.periode_id, kl.nama_kelas,
                    kk.keterangan as periode_keterangan
             FROM kelas_guru kg
             LEFT JOIN kitab k ON kg.kitab_id = k.id
             LEFT JOIN kelas kl ON kg.kelas_id = kl.id
             LEFT JOIN kelas_kitab kk ON kg.periode_id = kk.id
             WHERE kg.periode_id = ? AND kg.guru_id = ?
             ORDER BY kg.jilid ASC, kg.start_page ASC`
        ).bind(activePeriode.id, id).all()
        : { results: [] };

    return successResponse(c, {
        ...result,
        kitab_assignments: kitabs.results,
        active_assignments: activeAssignments.results,
    });
});

// PUT /api/guru/:id
guru.put('/:id', authMiddleware, requireRole('admin'), async (c) => {
    const id = parseInt(c.req.param('id'), 10);
    if (!Number.isFinite(id) || id <= 0) return errorResponse(c, 'Validation Error', 'ID guru tidak valid', 422);

    const body = await c.req.json();
    const nama = typeof body.nama === 'string' ? body.nama.trim() : '';
    const nomor_whatsapp = typeof body.nomor_whatsapp === 'string' ? body.nomor_whatsapp.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';

    if (!nama) {
        return errorResponse(c, 'Validation Error', 'Nama lengkap wajib diisi', 422);
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return errorResponse(c, 'Validation Error', 'Format email tidak valid', 422);
    }

    const existing = await c.env.DB.prepare('SELECT id, user_id FROM guru WHERE id = ?')
        .bind(id).first<{ id: number; user_id: number | null }>();
    if (!existing) return errorResponse(c, 'Not Found', 'Guru tidak ditemukan', 404);

    const stmts: D1PreparedStatement[] = [
        c.env.DB.prepare("UPDATE guru SET nama=?, nomor_whatsapp=?, updated_at=datetime('now') WHERE id=?")
            .bind(nama, nomor_whatsapp || null, id),
    ];

    if (existing.user_id) {
        if (email) {
            const emailTaken = await c.env.DB.prepare(
                'SELECT id FROM users WHERE LOWER(email) = LOWER(?) AND id != ?'
            ).bind(email, existing.user_id).first<{ id: number }>();
            if (emailTaken) {
                return errorResponse(c, 'Email already exists', 'Email sudah digunakan oleh akun lain', 400);
            }
            stmts.push(
                c.env.DB.prepare("UPDATE users SET name=?, email=?, updated_at=datetime('now') WHERE id=?")
                    .bind(nama, email, existing.user_id)
            );
        } else {
            stmts.push(
                c.env.DB.prepare("UPDATE users SET name=?, updated_at=datetime('now') WHERE id=?")
                    .bind(nama, existing.user_id)
            );
        }
    }

    // Only replace kitab_assignments when explicitly provided as an array
    if (Array.isArray(body.kitab_assignments)) {
        stmts.push(c.env.DB.prepare('DELETE FROM guru_kitab WHERE guru_id = ?').bind(id));
        const validAssignments = body.kitab_assignments.filter((ka: { kitab_id?: number }) => Number(ka?.kitab_id) > 0);
        for (const ka of validAssignments) {
            stmts.push(
                c.env.DB.prepare(
                    'INSERT INTO guru_kitab (guru_id, kitab_id, jilid_id, halaman_awal, halaman_akhir) VALUES (?, ?, ?, ?, ?)'
                ).bind(id, Number(ka.kitab_id), ka.jilid_id || null, ka.halaman_awal || null, ka.halaman_akhir || null)
            );
        }
    }

    await c.env.DB.batch(stmts);
    return successResponse(c, null, 'Data guru berhasil diperbarui');
});

// DELETE /api/guru/:id
guru.delete('/:id', authMiddleware, requireRole('admin'), async (c) => {
    const id = parseInt(c.req.param('id'), 10);
    if (!Number.isFinite(id) || id <= 0) return errorResponse(c, 'Validation Error', 'ID guru tidak valid', 422);

    const guruData = await c.env.DB.prepare('SELECT id, user_id FROM guru WHERE id = ?')
        .bind(id).first<{ id: number; user_id: number | null }>();
    if (!guruData) return errorResponse(c, 'Not Found', 'Guru tidak ditemukan', 404);
    if (!guruData.user_id) {
        return errorResponse(c, 'No linked account', 'Akun user untuk guru ini tidak ditemukan', 400);
    }

    await c.env.DB.prepare("UPDATE users SET status='inactive', updated_at=datetime('now') WHERE id=?")
        .bind(guruData.user_id).run();

    return successResponse(c, null, 'Guru berhasil dinonaktifkan');
});

export default guru;
