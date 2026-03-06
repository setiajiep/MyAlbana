import apiClient from './api';

export const sesiService = {
    async getAll() {
        const res = await apiClient.get('/api/sesi');
        return res.data;
    },
    async create(data: { nama_sesi: string; jam_mulai: string; jam_selesai: string; aktif?: number; urutan?: number }) {
        const res = await apiClient.post('/api/sesi', data);
        return res.data;
    },
    async update(id: number, data: { nama_sesi: string; jam_mulai: string; jam_selesai: string; aktif: number; urutan?: number }) {
        const res = await apiClient.put(`/api/sesi/${id}`, data);
        return res.data;
    },
    async delete(id: number) {
        const res = await apiClient.delete(`/api/sesi/${id}`);
        return res.data;
    }
};
