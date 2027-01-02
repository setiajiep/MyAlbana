import apiClient from './api';
import type { Santri } from '../types/models';
import type { ApiResponse } from '../types/api';

export const santriService = {
    async getAll(params?: Record<string, string | number>) {
        const res = await apiClient.get('/api/santri', { params });
        return res.data;
    },
    async getPending() {
        const res = await apiClient.get('/api/santri/pending');
        return res.data.data as Santri[];
    },
    async getById(id: number) {
        const res = await apiClient.get(`/api/santri/${id}`);
        return res.data.data as Santri;
    },
    async update(id: number, data: Partial<Santri>): Promise<ApiResponse<Santri>> {
        const res = await apiClient.put(`/api/santri/${id}`, data);
        return res.data;
    },
    async delete(id: number) {
        const res = await apiClient.delete(`/api/santri/${id}`);
        return res.data;
    },
    async deletePermanent(id: number) {
        const res = await apiClient.delete(`/api/santri/${id}/permanent`);
        return res.data;
    },
    async validate(id: number, action: 'terima' | 'tolak', kelompok?: string) {
        const res = await apiClient.put(`/api/santri/${id}/validate`, { action, kelompok });
        return res.data;
    },
};

export const guruService = {
    async getAll(params?: Record<string, string | number>) {
        const res = await apiClient.get('/api/guru', { params });
        return res.data;
    },
    async getById(id: number) {
        const res = await apiClient.get(`/api/guru/${id}`);
        return res.data.data;
    },
    async create(data: unknown) {
        const res = await apiClient.post('/api/guru', data);
        return res.data;
    },
    async update(id: number, data: unknown) {
        const res = await apiClient.put(`/api/guru/${id}`, data);
        return res.data;
    },
    async delete(id: number) {
        const res = await apiClient.delete(`/api/guru/${id}`);
        return res.data;
    },
};

export const kitabService = {
    async getAll(params?: Record<string, string | number>) {
        const res = await apiClient.get('/api/kitab', { params });
        return res.data;
    },
    async getById(id: number) {
        const res = await apiClient.get(`/api/kitab/${id}`);
        return res.data.data;
    },
    async create(data: unknown) {
        const res = await apiClient.post('/api/kitab', data);
        return res.data;
    },
    async update(id: number, data: unknown) {
        const res = await apiClient.put(`/api/kitab/${id}`, data);
        return res.data;
    },
    async delete(id: number) {
        const res = await apiClient.delete(`/api/kitab/${id}`);
        return res.data;
    },
};

export const absensiService = {
    async getAll(params?: Record<string, string | number>) {
        const res = await apiClient.get('/api/absensi', { params });
        return res.data;
    },
    async create(data: unknown) {
        const res = await apiClient.post('/api/absensi', data);
        return res.data;
    },
    async update(id: number, data: unknown) {
        const res = await apiClient.put(`/api/absensi/${id}`, data);
        return res.data;
    },
    async getRekap(params?: Record<string, string>) {
        const res = await apiClient.get('/api/absensi/rekap', { params });
        return res.data.data;
    },
    async getRekapHarian(params?: Record<string, string>) {
        const res = await apiClient.get('/api/absensi/rekap-harian', { params });
        return res.data.data;
    },
    async getHeatmap(params?: Record<string, string>) {
        const res = await apiClient.get('/api/absensi/heatmap', { params });
        return res.data.data;
    },
    async rfidTap(data: { rfid_uid: string; kelas_id: number; sesi_id: number; tanggal: string; status?: 'hadir' | 'izin' | 'sakit' | 'alfa' }) {
        const res = await apiClient.post('/api/absensi/rfid-tap', data);
        return res.data;
    },
    async rfidAuto(rfid_uid: string) {
        const res = await apiClient.post('/api/absensi/rfid-auto', { rfid_uid });
        return res.data;
    },
    async pairRfid(santri_id: number, rfid_uid: string) {
        const res = await apiClient.post('/api/absensi/pair-rfid', { santri_id, rfid_uid });
        return res.data;
    },
    async getIzin(params?: Record<string, string | number>) {
        const res = await apiClient.get('/api/absensi/izin', { params });
        return res.data.data;
    },
    async createIzin(data: { santri_id: number; jenis: 'izin' | 'cuti'; tanggal_mulai: string; tanggal_selesai: string; keterangan?: string }) {
        const res = await apiClient.post('/api/absensi/izin', data);
        return res.data;
    },
    async deleteIzin(id: number) {
        const res = await apiClient.delete(`/api/absensi/izin/${id}`);
        return res.data;
    },
    async getKoreksi(params?: Record<string, string>) {
        const res = await apiClient.get('/api/absensi/koreksi', { params });
        return res.data.data;
    },
    async createKoreksi(data: { santri_id: number; kelas_id: number; sesi_id: number; tanggal: string; status_lama: string; status_baru: string; alasan: string }) {
        const res = await apiClient.post('/api/absensi/koreksi', data);
        return res.data;
    },
    async reviewKoreksi(id: number, action: 'disetujui' | 'ditolak') {
        const res = await apiClient.put(`/api/absensi/koreksi/${id}`, { action });
        return res.data;
    },
    async getMyScopes() {
        const res = await apiClient.get('/api/absensi/my-scopes');
        return res.data.data;
    },
    async getScopes() {
        const res = await apiClient.get('/api/absensi/scopes');
        return res.data.data;
    },
    async createScope(data: { user_id: number; scope_type: 'pj_absen' | 'wali_gedung'; kelas_id?: number | null; gedung?: string | null; sesi_id?: number | null }) {
        const res = await apiClient.post('/api/absensi/scopes', data);
        return res.data;
    },
    async deleteScope(id: number) {
        const res = await apiClient.delete(`/api/absensi/scopes/${id}`);
        return res.data;
    },
    async getKodeOrtu() {
        const res = await apiClient.get('/api/absensi/kode-ortu');
        return res.data.data;
    },
    async generateKodeOrtu() {
        const res = await apiClient.post('/api/absensi/generate-kode-ortu');
        return res.data.data;
    },
};

export const absensiGuruService = {
    async getAll(params?: Record<string, string>) {
        const res = await apiClient.get('/api/absensi-guru', { params });
        return res.data.data;
    },
    async getCards() {
        const res = await apiClient.get('/api/absensi-guru/cards');
        return res.data.data;
    },
    async pairRfid(guru_id: number, rfid_uid: string) {
        const res = await apiClient.post('/api/absensi-guru/pair-rfid', { guru_id, rfid_uid });
        return res.data;
    },
    async unpairRfid(guru_id: number) {
        const res = await apiClient.delete(`/api/absensi-guru/pair-rfid/${guru_id}`);
        return res.data;
    },
    async create(data: {
        guru_id: number;
        sesi_id: number;
        tanggal: string;
        status: 'hadir' | 'izin' | 'sakit' | 'alfa';
        waktu_absen?: string;
        waktu_selesai?: string;
        catatan?: string;
    }) {
        const res = await apiClient.post('/api/absensi-guru', data);
        return res.data;
    },
    async markSelesai(id: number, waktu_selesai?: string) {
        const payload = waktu_selesai ? { waktu_selesai } : {};
        const res = await apiClient.post(`/api/absensi-guru/${id}/selesai`, payload);
        return res.data;
    },
    async delete(id: number) {
        const res = await apiClient.delete(`/api/absensi-guru/${id}`);
        return res.data;
    },
};

export const ortuService = {
    async lookup(kode_akses: string, bulan?: string) {
        const res = await apiClient.post('/api/ortu/lookup', { kode_akses, bulan });
        return res.data.data;
    },
};

export const jurnalService = {
    async getAll(params?: Record<string, string | number>) {
        const res = await apiClient.get('/api/jurnal', { params });
        return res.data;
    },
    async create(data: unknown) {
        const res = await apiClient.post('/api/jurnal', data);
        return res.data;
    },
    async update(id: number, data: unknown) {
        const res = await apiClient.put(`/api/jurnal/${id}`, data);
        return res.data;
    },
    async delete(id: number) {
        const res = await apiClient.delete(`/api/jurnal/${id}`);
        return res.data;
    },
};

export const landingService = {
    async getAll() {
        const res = await apiClient.get('/api/landing');
        return res.data.data;
    },
    async getAllAdmin() {
        const res = await apiClient.get('/api/landing/all');
        return res.data.data;
    },
    async update(section_key: string, data: unknown) {
        const res = await apiClient.put(`/api/landing/${section_key}`, data);
        return res.data;
    },
};

export const dashboardService = {
    async getStats() {
        const res = await apiClient.get('/api/dashboard/stats');
        return res.data.data;
    },
};

export const userService = {
    async getAll(params?: Record<string, string | number>) {
        const res = await apiClient.get('/api/users', { params });
        return res.data;
    },
    async create(data: unknown) {
        const res = await apiClient.post('/api/users', data);
        return res.data;
    },
    async update(id: number, data: unknown) {
        const res = await apiClient.put(`/api/users/${id}`, data);
        return res.data;
    },
    async delete(id: number) {
        const res = await apiClient.delete(`/api/users/${id}`);
        return res.data;
    },
    async deletePermanent(id: number) {
        const res = await apiClient.delete(`/api/users/${id}/permanent`);
        return res.data;
    },
};

export const roleService = {
    async getAll() {
        const res = await apiClient.get('/api/roles');
        return res.data.data;
    },
    async create(data: { label: string; key?: string; description?: string; base_role?: 'admin' | 'guru' | 'santri'; permissions?: string[] | null }) {
        const res = await apiClient.post('/api/roles', data);
        return res.data;
    },
    async update(key: string, data: { label?: string; description?: string; permissions?: string[] | null }) {
        const res = await apiClient.put(`/api/roles/${encodeURIComponent(key)}`, data);
        return res.data;
    },
    async delete(key: string) {
        const res = await apiClient.delete(`/api/roles/${encodeURIComponent(key)}`);
        return res.data;
    },
};
