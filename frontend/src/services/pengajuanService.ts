import apiClient from './api';

export const pengajuanService = {
    async getAll() {
        const res = await apiClient.get('/api/pengajuan-kembali');
        return res.data;
    },
    async create(data: { alasan: string }) {
        const res = await apiClient.post('/api/pengajuan-kembali', data);
        return res.data;
    },
    async update(id: number, status: 'diterima' | 'ditolak') {
        const res = await apiClient.put(`/api/pengajuan-kembali/${id}`, { status });
        return res.data;
    }
};
