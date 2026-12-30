import apiClient from './api';
import type { User } from '../types/auth';

export const authService = {
    async login(email: string, password: string): Promise<{ token: string; user: User }> {
        const res = await apiClient.post('/api/auth/login', { email, password });
        return res.data.data;
    },

    async register(data: {
        nama: string; tanggal_lahir: string; alamat: string; daerah: string;
        desa: string; kelompok?: string; wali: string; email: string;
        password: string; no_hp_santri: string; no_hp_wali: string;
        nomor_whatsapp?: string; profil_lengkap?: Record<string, unknown>;
    }) {
        const res = await apiClient.post('/api/auth/register', data);
        return res.data;
    },

    async me(): Promise<User> {
        const res = await apiClient.get('/api/auth/me');
        return res.data.data;
    },

    async refresh(): Promise<{ token: string; user: User }> {
        const res = await apiClient.post('/api/auth/refresh');
        return res.data.data;
    },

    async createMagicLink(user_id: number, expires_hours = 72): Promise<{ link: string; token: string; expires_at: string }> {
        const res = await apiClient.post('/api/auth/magic-link', { user_id, expires_hours });
        return res.data.data;
    },

    async magicLogin(token: string): Promise<{ token: string; user: User }> {
        const res = await apiClient.post('/api/auth/magic-login', { token });
        return res.data.data;
    },

    async changePassword(current_password: string, new_password: string) {
        const res = await apiClient.post('/api/auth/change-password', { current_password, new_password });
        return res.data;
    },

    async forgotPassword(identifier: string) {
        const res = await apiClient.post('/api/auth/forgot-password', { identifier });
        return res.data;
    },

    async resetPassword(token: string, new_password: string) {
        const res = await apiClient.post('/api/auth/reset-password', { token, new_password });
        return res.data;
    },

    async updateProfile(data: { name?: string; email?: string }) {
        const res = await apiClient.put('/api/users/profile', data);
        return res.data;
    },

    async updateSecurity(data: { two_factor?: boolean; session_limit?: number }) {
        const res = await apiClient.put('/api/users/security', data);
        return res.data;
    },

    async impersonate(payload: { user_id?: number; santri_id?: number }): Promise<{ token: string; user: User }> {
        const res = await apiClient.post('/api/auth/impersonate', payload);
        return res.data.data;
    },
};
