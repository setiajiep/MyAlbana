import { Hono } from 'hono';
import type { Env } from '../types/env.d';
import { signJWT } from '../utils/jwt';
import { hashPassword, comparePassword } from '../utils/password';
import { successResponse, errorResponse } from '../utils/response';
import { authMiddleware } from '../middleware/auth.middleware';

const auth = new Hono<{ Bindings: Env }>();

// POST /api/auth/register
auth.post('/register', async (c) => {
    try {
        const body = await c.req.json();
        const {
            nama, tanggal_lahir, alamat, daerah, desa, kelompok, wali, email, password,
            no_hp_santri, no_hp_wali, nomor_whatsapp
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
            const santriResult = await c.env.DB.prepare(
                `INSERT INTO santri (user_id, nama, tanggal_lahir, alamat, daerah, desa, kelompok, wali, nomor_whatsapp, no_hp_santri, no_hp_wali, status)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`
            ).bind(
                createdUserId, nama, tanggal_lahir, alamat, daerah, desa, kelompok || null,
                wali, finalWali, no_hp_santri || null, no_hp_wali || null, 'pending'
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
            'SELECT id, email, password_hash, name, role, status FROM users WHERE email = ?'
        ).bind(email).first<{ id: number; email: string; password_hash: string; name: string; role: string; status: string }>();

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

        const payload = {
            userId: user.id,
            role: user.role as 'admin' | 'guru' | 'santri',
            iat: Math.floor(Date.now() / 1000),
            exp: Math.floor(Date.now() / 1000) + (24 * 60 * 60),
        };

        const token = await signJWT(payload, c.env.JWT_SECRET);

        return successResponse(c, {
            token,
            user: { id: user.id, name: user.name, email: user.email, role: user.role },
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
        'SELECT id, email, name, role FROM users WHERE id = ?'
    ).bind(jwtUser.userId).first();

    if (!user) return errorResponse(c, 'Not Found', 'User tidak ditemukan', 404);
    return successResponse(c, user);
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

export default auth;
