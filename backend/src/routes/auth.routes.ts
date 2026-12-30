import { Hono } from 'hono';
import type { Env } from '../types/env.d';
import { signJWT } from '../utils/jwt';
import { hashPassword, comparePassword } from '../utils/password';
import { successResponse, errorResponse } from '../utils/response';
import { authMiddleware, requireRole, parsePermissions } from '../middleware/auth.middleware';
import { sendEmail } from '../utils/email';
import { normalizeWaNumber, sendWaOtp } from '../utils/whatsapp';

function escapeHtml(value: string): string {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

const auth = new Hono<{ Bindings: Env }>();
const PERSISTENT_SESSION_SECONDS = 10 * 365 * 24 * 60 * 60; // 10 tahun (sampai logout manual)

// Helper to generate random token
function generateResetToken(): string {
    const array = new Uint8Array(32);
    crypto.getRandomValues(array);
    return Array.from(array, b => b.toString(16).padStart(2, '0')).join('');
}

// POST /api/auth/register
auth.post('/register', async (c) => {
    try {
        const body = await c.req.json();
        const {
            nama, tanggal_lahir, alamat, daerah, desa, kelompok, wali, email, password,
            no_hp_santri, no_hp_wali, nomor_whatsapp, profil_lengkap
        } = body;

        const finalWali = no_hp_wali || nomor_whatsapp;

        if (!nama || !tanggal_lahir || !alamat || !daerah || !desa || !wali || !email || !password || !finalWali) {
            return errorResponse(c, 'Validation Error', 'Semua field wajib diisi', 422);
        }

        if (password.length < 8) {
            return errorResponse(c, 'Validation Error', 'Password minimal 8 karakter', 422);
        }

        // Check email unique
        const existingUser = await c.env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
        if (existingUser) {
            return errorResponse(c, 'Email already exists', 'Email sudah terdaftar', 400);
        }

        const password_hash = await hashPassword(password);
        let createdUserId: number | undefined;

        try {
            // 1. Create user with pending status
            const userResult = await c.env.DB.prepare(
                'INSERT INTO users (email, password_hash, name, role, status) VALUES (?, ?, ?, ?, ?) RETURNING id'
            ).bind(email, password_hash, nama, 'santri', 'pending').first<{ id: number }>();

            if (!userResult) return errorResponse(c, 'Database Error', 'Gagal membuat akun', 500);
            createdUserId = userResult.id;

            // 2. Create santri record
            const nextProfil = profil_lengkap !== undefined
                ? (typeof profil_lengkap === 'string' ? profil_lengkap : JSON.stringify(profil_lengkap))
                : null;

            const santriResult = await c.env.DB.prepare(
                `INSERT INTO santri (user_id, nama, tanggal_lahir, alamat, daerah, desa, kelompok, wali, nomor_whatsapp, no_hp_santri, no_hp_wali, profil_lengkap, status)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`
            ).bind(
                createdUserId, nama, tanggal_lahir, alamat, daerah, desa, kelompok || null,
                wali, finalWali, no_hp_santri || null, no_hp_wali || null, nextProfil, 'pending'
            ).first<{ id: number }>();

            return successResponse(c, { user_id: createdUserId, santri_id: santriResult?.id },
                'Pendaftaran berhasil! Silakan tunggu validasi admin.', 201);

        } catch (dbError) {
            console.error('Registration failed at linking process:', dbError);

            // ROLLBACK MANUAL
            if (createdUserId) {
                await c.env.DB.prepare('DELETE FROM users WHERE id = ?').bind(createdUserId).run();
            }
            return errorResponse(c, 'Database Error', 'Aplikasi gagal menyimpan data santri. Mohon periksa kelengkapan form dan ulangi.', 500);
        }
    } catch (err) {
        console.error('Register error:', err);
        return errorResponse(c, 'Server Error', 'Terjadi kesalahan, coba lagi', 500);
    }
});

// POST /api/auth/login
auth.post('/login', async (c) => {
    try {
        const { email, password } = await c.req.json();

        if (!email || !password) {
            return errorResponse(c, 'Validation Error', 'Email dan password wajib diisi', 422);
        }

        const user = await c.env.DB.prepare(
            'SELECT id, email, password_hash, name, role, status, permissions FROM users WHERE email = ?'
        ).bind(email).first<{ id: number; email: string; password_hash: string; name: string; role: string; status: string; permissions: string | null }>();

        if (!user) {
            return errorResponse(c, 'Invalid credentials', 'Email atau password salah', 401);
        }

        if (user.status === 'pending') {
            return errorResponse(c, 'Account pending', 'Akun Anda sedang menunggu validasi admin', 401);
        }

        if (user.status === 'inactive') {
            return errorResponse(c, 'Account inactive', 'Akun Anda tidak aktif', 401);
        }

        const isValid = await comparePassword(password, user.password_hash);
        if (!isValid) {
            return errorResponse(c, 'Invalid credentials', 'Email atau password salah', 401);
        }

        const permissions = parsePermissions(user.permissions);

        const now = Math.floor(Date.now() / 1000);
        const payload = {
            userId: user.id,
            role: user.role as 'admin' | 'guru' | 'santri',
            permissions,
            iat: now,
            exp: now + PERSISTENT_SESSION_SECONDS,
        };

        const token = await signJWT(payload, c.env.JWT_SECRET);

        return successResponse(c, {
            token,
            user: { id: user.id, name: user.name, email: user.email, role: user.role, permissions },
        }, 'Login berhasil');
    } catch (err) {
        console.error('Login error:', err);
        return errorResponse(c, 'Server Error', 'Terjadi kesalahan, coba lagi', 500);
    }
});

// GET /api/auth/me
auth.get('/me', authMiddleware, async (c) => {
    const jwtUser = c.get('user');
    const user = await c.env.DB.prepare(
        'SELECT id, email, name, role, permissions FROM users WHERE id = ?'
    ).bind(jwtUser.userId).first<{ id: number; email: string; name: string; role: string; permissions: string | null }>();

    if (!user) return errorResponse(c, 'Not Found', 'User tidak ditemukan', 404);
    return successResponse(c, { ...user, permissions: parsePermissions(user.permissions) });
});

// POST /api/auth/refresh - Perpanjang sesi login otomatis agar tidak logout kecuali logout manual
auth.post('/refresh', authMiddleware, async (c) => {
    const jwtUser = c.get('user');
    const user = await c.env.DB.prepare(
        'SELECT id, email, name, role, status, permissions FROM users WHERE id = ?'
    ).bind(jwtUser.userId).first<{ id: number; email: string; name: string; role: string; status: string; permissions: string | null }>();

    if (!user || user.status !== 'active') {
        return errorResponse(c, 'Unauthorized', 'Akun tidak ditemukan atau tidak aktif', 401);
    }

    const permissions = parsePermissions(user.permissions);
    const now = Math.floor(Date.now() / 1000);
    const token = await signJWT({
        userId: user.id,
        role: user.role as 'admin' | 'guru' | 'santri',
        permissions,
        iat: now,
        exp: now + PERSISTENT_SESSION_SECONDS,
    }, c.env.JWT_SECRET);

    return successResponse(c, {
        token,
        user: { id: user.id, name: user.name, email: user.email, role: user.role, permissions },
    }, 'Sesi diperpanjang');
});

// POST /api/auth/magic-link - Admin membuat link login sekali pakai tanpa password
auth.post('/magic-link', authMiddleware, requireRole('admin'), async (c) => {
    try {
        const body = await c.req.json();
        const userId = Number(body.user_id);
        const expiresHours = Math.min(Math.max(Number(body.expires_hours) || 72, 1), 720);

        if (!userId) {
            return errorResponse(c, 'Validation Error', 'user_id wajib diisi', 422);
        }

        const user = await c.env.DB.prepare(
            'SELECT id, email, name, role, status FROM users WHERE id = ?'
        ).bind(userId).first<{ id: number; email: string; name: string; role: string; status: string }>();

        if (!user) return errorResponse(c, 'Not Found', 'Akun pengguna tidak ditemukan', 404);
        if (user.status !== 'active') return errorResponse(c, 'Account inactive', 'Akun pengguna tidak aktif', 400);

        const token = generateResetToken();
        const expiresAt = new Date(Date.now() + expiresHours * 60 * 60 * 1000).toISOString();

        await c.env.DB.prepare(
            'INSERT INTO magic_login_tokens (user_id, token, expires_at) VALUES (?, ?, ?)'
        ).bind(user.id, token, expiresAt).run();

        const baseUrl = (c.env.FRONTEND_URL || 'https://ponpesburhanalbana.web.id').replace(/\/+$/, '');
        return successResponse(c, {
            link: `${baseUrl}/magic-login/${token}`,
            token,
            expires_at: expiresAt,
            user: { id: user.id, name: user.name, email: user.email, role: user.role },
        }, 'Link login sekali pakai berhasil dibuat', 201);
    } catch (err) {
        console.error('Magic link error:', err);
        return errorResponse(c, 'Server Error', 'Gagal membuat link login', 500);
    }
});

// POST /api/auth/magic-login - Tukar link sekali pakai menjadi sesi login permanen
auth.post('/magic-login', async (c) => {
    try {
        const body = await c.req.json().catch(() => ({}));
        const token = typeof body.token === 'string' ? body.token.trim() : '';

        if (!token) {
            return errorResponse(c, 'Validation Error', 'Token login tidak valid', 422);
        }

        const nowIso = new Date().toISOString();
        const consumed = await c.env.DB.prepare(
            `UPDATE magic_login_tokens
             SET used = 1, used_at = datetime('now')
             WHERE token = ? AND used = 0 AND expires_at > ?
             RETURNING user_id`
        ).bind(token, nowIso).first<{ user_id: number }>();

        if (!consumed) {
            return errorResponse(c, 'Invalid or used token', 'Link login sudah terpakai atau kedaluwarsa. Minta link baru ke admin.', 400);
        }

        const user = await c.env.DB.prepare(
            'SELECT id, email, name, role, status, permissions FROM users WHERE id = ?'
        ).bind(consumed.user_id).first<{ id: number; email: string; name: string; role: string; status: string; permissions: string | null }>();

        if (!user || user.status !== 'active') {
            return errorResponse(c, 'Account inactive', 'Akun pengguna tidak aktif', 401);
        }

        const permissions = parsePermissions(user.permissions);
        const now = Math.floor(Date.now() / 1000);
        const jwtToken = await signJWT({
            userId: user.id,
            role: user.role as 'admin' | 'guru' | 'santri',
            permissions,
            iat: now,
            exp: now + PERSISTENT_SESSION_SECONDS,
        }, c.env.JWT_SECRET);

        return successResponse(c, {
            token: jwtToken,
            user: { id: user.id, name: user.name, email: user.email, role: user.role, permissions },
        }, 'Login berhasil');
    } catch (err) {
        console.error('Magic login error:', err);
        return errorResponse(c, 'Server Error', 'Gagal memproses link login', 500);
    }
});

// POST /api/auth/impersonate - Admin preview as non-admin user (santri/guru)
auth.post('/impersonate', authMiddleware, requireRole('admin'), async (c) => {
    try {
        const jwtUser = c.get('user');
        const body = await c.req.json().catch(() => ({}));
        const userId = body.user_id ? Number(body.user_id) : 0;
        const santriId = body.santri_id ? Number(body.santri_id) : 0;

        let target: { id: number; email: string; name: string; role: string; status: string } | null = null;
        if (userId > 0) {
            target = await c.env.DB.prepare(
                'SELECT id, email, name, role, status FROM users WHERE id = ?'
            ).bind(userId).first();
        } else if (santriId > 0) {
            target = await c.env.DB.prepare(
                'SELECT u.id, u.email, u.name, u.role, u.status FROM users u JOIN santri s ON s.user_id = u.id WHERE s.id = ?'
            ).bind(santriId).first();
        } else {
            return errorResponse(c, 'Validation Error', 'user_id atau santri_id wajib diisi', 422);
        }

        if (!target) return errorResponse(c, 'Not Found', 'Akun pengguna tidak ditemukan', 404);
        if (target.status !== 'active') return errorResponse(c, 'Account inactive', 'Akun pengguna tidak aktif', 400);
        if (target.role === 'admin') return errorResponse(c, 'Forbidden', 'Mode preview hanya untuk akun santri atau guru', 403);

        const now = Math.floor(Date.now() / 1000);
        const token = await signJWT({
            userId: target.id,
            role: target.role as 'guru' | 'santri',
            iat: now,
            exp: now + (2 * 60 * 60),
            impersonatedBy: jwtUser.userId,
        }, c.env.JWT_SECRET);

        return successResponse(c, {
            token,
            user: { id: target.id, name: target.name, email: target.email, role: target.role },
        }, `Mode preview aktif sebagai ${target.name}`);
    } catch (err) {
        console.error('Impersonate error:', err);
        return errorResponse(c, 'Server Error', 'Gagal mengaktifkan mode preview', 500);
    }
});

// POST /api/auth/change-password
auth.post('/change-password', authMiddleware, async (c) => {
    try {
        const jwtUser = c.get('user');
        const { current_password, new_password } = await c.req.json();

        if (!current_password || !new_password) {
            return errorResponse(c, 'Validation Error', 'Password lama dan baru wajib diisi', 422);
        }

        if (new_password.length < 8) {
            return errorResponse(c, 'Validation Error', 'Password baru minimal 8 karakter', 422);
        }

        const user = await c.env.DB.prepare('SELECT password_hash FROM users WHERE id = ?')
            .bind(jwtUser.userId).first<{ password_hash: string }>();

        if (!user) return errorResponse(c, 'Not Found', 'User tidak ditemukan', 404);

        const isValid = await comparePassword(current_password, user.password_hash);
        if (!isValid) return errorResponse(c, 'Invalid password', 'Password lama tidak sesuai', 401);

        const newHash = await hashPassword(new_password);
        await c.env.DB.prepare('UPDATE users SET password_hash = ?, updated_at = datetime(\'now\') WHERE id = ?')
            .bind(newHash, jwtUser.userId).run();

        return successResponse(c, null, 'Password berhasil diubah');
    } catch (err) {
        return errorResponse(c, 'Server Error', 'Gagal mengubah password', 500);
    }
});

// POST /api/auth/forgot-password
auth.post('/forgot-password', async (c) => {
    try {
        const body = await c.req.json().catch(() => ({}));
        const rawInput = String(body.identifier || body.email || body.whatsapp || '').trim();

        if (!rawInput) {
            return errorResponse(c, 'Validation Error', 'Email atau nomor WhatsApp wajib diisi', 422);
        }

        const genericMessage = 'Jika email atau nomor WhatsApp terdaftar, link reset password telah dikirim';
        const isEmail = rawInput.includes('@');

        let user: {
            id: number;
            email: string;
            name: string;
            guru_wa: string | null;
            santri_hp: string | null;
            santri_wa: string | null;
            wali_wa: string | null;
        } | null = null;

        if (isEmail) {
            user = await c.env.DB.prepare(
                `SELECT u.id, u.email, u.name,
                        g.nomor_whatsapp AS guru_wa,
                        s.no_hp_santri AS santri_hp,
                        s.nomor_whatsapp AS santri_wa,
                        s.no_hp_wali AS wali_wa
                 FROM users u
                 LEFT JOIN guru g ON g.user_id = u.id
                 LEFT JOIN santri s ON s.user_id = u.id
                 WHERE LOWER(u.email) = LOWER(?) AND u.status != 'pending'
                 LIMIT 1`
            ).bind(rawInput).first();
        } else {
            const normalizedInput = normalizeWaNumber(rawInput);
            if (!normalizedInput) {
                return errorResponse(c, 'Validation Error', 'Format email atau nomor WhatsApp tidak valid', 422);
            }
            const localFormat = `0${normalizedInput.slice(2)}`;
            user = await c.env.DB.prepare(
                `SELECT u.id, u.email, u.name,
                        g.nomor_whatsapp AS guru_wa,
                        s.no_hp_santri AS santri_hp,
                        s.nomor_whatsapp AS santri_wa,
                        s.no_hp_wali AS wali_wa
                 FROM users u
                 LEFT JOIN guru g ON g.user_id = u.id
                 LEFT JOIN santri s ON s.user_id = u.id
                 WHERE u.status != 'pending' AND (
                     REPLACE(REPLACE(REPLACE(REPLACE(COALESCE(g.nomor_whatsapp, ''), ' ', ''), '-', ''), '+', ''), '.', '') IN (?, ?)
                     OR REPLACE(REPLACE(REPLACE(REPLACE(COALESCE(s.no_hp_santri, ''), ' ', ''), '-', ''), '+', ''), '.', '') IN (?, ?)
                     OR REPLACE(REPLACE(REPLACE(REPLACE(COALESCE(s.nomor_whatsapp, ''), ' ', ''), '-', ''), '+', ''), '.', '') IN (?, ?)
                     OR REPLACE(REPLACE(REPLACE(REPLACE(COALESCE(s.no_hp_wali, ''), ' ', ''), '-', ''), '+', ''), '.', '') IN (?, ?)
                 )
                 LIMIT 1`
            ).bind(
                normalizedInput, localFormat,
                normalizedInput, localFormat,
                normalizedInput, localFormat,
                normalizedInput, localFormat
            ).first();
        }

        if (!user) {
            return successResponse(c, null, genericMessage);
        }

        // Invalidate existing tokens
        await c.env.DB.prepare(
            'UPDATE password_reset_tokens SET used = 1 WHERE user_id = ? AND used = 0'
        ).bind(user.id).run();

        // Generate new token
        const token = generateResetToken();
        const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString(); // 1 hour

        await c.env.DB.prepare(
            'INSERT INTO password_reset_tokens (user_id, token, expires_at) VALUES (?, ?, ?)'
        ).bind(user.id, token, expiresAt).run();

        const baseUrl = (c.env.FRONTEND_URL || 'https://ponpesburhanalbana.web.id').replace(/\/+$/, '');
        const resetLink = `${baseUrl}/reset-password/${token}`;
        const safeName = escapeHtml(user.name);
        const waTarget = [user.guru_wa, user.santri_hp, user.santri_wa, user.wali_wa]
            .map((v) => normalizeWaNumber(v))
            .find((v): v is string => Boolean(v));

        const tasks: Promise<unknown>[] = [
            sendEmail({
                to: user.email,
                toName: user.name,
                subject: 'Reset Password MyAlbana',
                fromEmail: c.env.EMAIL_FROM,
                fromName: c.env.EMAIL_FROM_NAME,
                apiKey: c.env.RESEND_API_KEY,
                content: `
                    <div style="font-family: sans-serif; padding: 20px; color: #333;">
                        <h2>Halo, ${safeName}</h2>
                        <p>Kami menerima permintaan untuk mereset password akun MyAlbana Anda.</p>
                        <p>Silakan klik tombol di bawah ini untuk melanjutkan:</p>
                        <a href="${resetLink}" style="display: inline-block; padding: 12px 24px; background-color: #3b82f6; color: white; text-decoration: none; border-radius: 8px; font-weight: bold; margin: 20px 0;">Reset Password Saya</a>
                        <p>Link ini akan kadaluarsa dalam 1 jam.</p>
                        <p>Jika Anda tidak merasa melakukan permintaan ini, silakan abaikan email ini.</p>
                        <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
                        <p style="font-size: 12px; color: #666;">MyAlbana - Sistem Manajemen Pondok Pesantren</p>
                    </div>
                `,
            }),
        ];

        if (waTarget) {
            const waMessage = [
                'Assalamualaikum warahmatullahi wabarakatuh,',
                '',
                `Halo *${user.name}*,`,
                'Kami menerima permintaan reset password untuk akun MyAlbana Anda.',
                '',
                'Silakan buka link berikut untuk membuat password baru (berlaku 1 jam):',
                resetLink,
                '',
                'Jika Anda tidak meminta reset password, abaikan pesan ini.',
                '',
                'MyAlbana - PP Burhan Albana',
            ].join('\n');
            tasks.push(sendWaOtp(c.env, waTarget, waMessage));
        }

        const results = await Promise.allSettled(tasks);
        const emailResult = results[0]?.status === 'fulfilled' ? (results[0].value as { success?: boolean; error?: unknown }) : null;
        const waResult = results[1]?.status === 'fulfilled' ? (results[1].value as { sent?: boolean; error?: string }) : null;

        console.log(
            `[PASSWORD RESET] user_id=${user.id} email_sent=${Boolean(emailResult?.success)} wa_sent=${Boolean(waResult?.sent)}${waTarget ? '' : ' wa_missing=true'}`
        );

        return successResponse(c, null, genericMessage);
    } catch (err) {
        console.error('Forgot password error:', err);
        return errorResponse(c, 'Server Error', 'Terjadi kesalahan, coba lagi', 500);
    }
});

// POST /api/auth/reset-password
auth.post('/reset-password', async (c) => {
    try {
        const { token, new_password } = await c.req.json();

        if (!token || !new_password) {
            return errorResponse(c, 'Validation Error', 'Token dan password baru wajib diisi', 422);
        }

        if (new_password.length < 8) {
            return errorResponse(c, 'Validation Error', 'Password baru minimal 8 karakter', 422);
        }

        // Validate token
        const resetToken = await c.env.DB.prepare(
            `SELECT prt.user_id, prt.expires_at, prt.used, u.email 
             FROM password_reset_tokens prt
             JOIN users u ON prt.user_id = u.id
             WHERE prt.token = ?`
        ).bind(token).first<{ user_id: number; expires_at: string; used: number; email: string }>();

        if (!resetToken) {
            return errorResponse(c, 'Invalid token', 'Token tidak valid', 400);
        }

        if (resetToken.used === 1) {
            return errorResponse(c, 'Token used', 'Token sudah digunakan', 400);
        }

        const now = new Date().toISOString();
        if (resetToken.expires_at < now) {
            return errorResponse(c, 'Token expired', 'Token sudah kadaluarsa', 400);
        }

        // Update password
        const newHash = await hashPassword(new_password);
        await c.env.DB.prepare(
            'UPDATE users SET password_hash = ?, updated_at = datetime(\'now\') WHERE id = ?'
        ).bind(newHash, resetToken.user_id).run();

        // Mark token as used
        await c.env.DB.prepare(
            'UPDATE password_reset_tokens SET used = 1 WHERE token = ?'
        ).bind(token).run();

        return successResponse(c, null, 'Password berhasil direset');
    } catch (err) {
        console.error('Reset password error:', err);
        return errorResponse(c, 'Server Error', 'Gagal mereset password', 500);
    }
});

export default auth;
