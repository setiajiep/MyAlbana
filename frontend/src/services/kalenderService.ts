import apiClient from './api';

export const kalenderService = {
    async getAll(params?: { start?: string; end?: string }) {
        const res = await apiClient.get('/api/kalender', { params });
        return res.data;
    },
    async create(data: { tanggal: string; sesi_id?: number | null; status: 'aktif' | 'libur'; keterangan?: string }) {
        const res = await apiClient.post('/api/kalender', data);
        return res.data;
    },
    async delete(id: number) {
        const res = await apiClient.delete(`/api/kalender/${id}`);
        return res.data;
    }
};

export const liburRutinService = {
    async getAll() {
        const res = await apiClient.get('/api/libur-rutin');
        return res.data;
    },
    async create(data: {
        hari?: number;
        minggu_ke?: number;
        sesi_ids?: number[] | null;
        status?: string;
        tipe?: string;
        nilai?: string;
        sesi_id?: number | null;
        keterangan?: string;
    }) {
        const res = await apiClient.post('/api/libur-rutin', data);
        return res.data;
    },
    async delete(id: number) {
        const res = await apiClient.delete(`/api/libur-rutin/${id}`);
        return res.data;
    }
};
