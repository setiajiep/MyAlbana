import apiClient from './api';

export const kegiatanService = {
    async getAll(params?: Record<string, string | number>) {
        const res = await apiClient.get('/api/kegiatan', { params });
        return res.data;
    },
    async create(data: {
        tanggal: string;
        kelas_id: number;
        sesi_id: number;
        kitab_id: number;
        jilid: number;
        halaman: string;
        catatan?: string;
        guru_id?: number;
    }) {
        const res = await apiClient.post('/api/kegiatan', data);
        return res.data;
    },
    async update(id: number, data: {
        tanggal: string;
        kelas_id: number;
        sesi_id: number;
        kitab_id: number;
        jilid: number;
        halaman: string;
        catatan?: string;
        guru_id?: number;
    }) {
        const res = await apiClient.put(`/api/kegiatan/${id}`, data);
        return res.data;
    },
    async delete(id: number) {
        const res = await apiClient.delete(`/api/kegiatan/${id}`);
        return res.data;
    }
};
