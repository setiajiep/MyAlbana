import apiClient from './api';

export const kelasService = {
    async getAll() {
        const res = await apiClient.get('/api/kelas');
        return res.data;
    },
    async getById(id: number) {
        const res = await apiClient.get(`/api/kelas/${id}`);
        return res.data;
    },
    async create(data: { nama_kelas: string; gedung?: string; keterangan?: string }) {
        const res = await apiClient.post('/api/kelas', data);
        return res.data;
    },
    async update(id: number, data: { nama_kelas: string; gedung?: string; keterangan?: string }) {
        const res = await apiClient.put(`/api/kelas/${id}`, data);
        return res.data;
    },
    async delete(id: number) {
        const res = await apiClient.delete(`/api/kelas/${id}`);
        return res.data;
    },
    async getSantri(id: number, params?: { periode_id?: string | number }) {
        const res = await apiClient.get(`/api/kelas/${id}/santri`, { params });
        return res.data;
    },
    async addSantri(id: number, santri_ids: number[], periode_id?: number) {
        const res = await apiClient.post(`/api/kelas/${id}/santri`, { santri_ids, periode_id });
        return res.data;
    },
    async deleteSantri(id: number, santri_id: number, periode_id?: string | number) {
        const res = await apiClient.delete(`/api/kelas/${id}/santri/${santri_id}`, {
            params: periode_id ? { periode_id } : undefined
        });
        return res.data;
    },
    async getGuru(id: number, params?: { periode_id?: string | number }) {
        const res = await apiClient.get(`/api/kelas/${id}/guru`, { params });
        return res.data;
    },
    async addGuru(id: number, data: {
        guru_id: number; kitab_id?: number; jilid?: number; start_page?: number; end_page?: number; target_label?: string;
        start_date?: string; start_sesi_id?: number; target_date?: string; target_sesi_id?: number; periode_id?: number;
    }) {
        const res = await apiClient.post(`/api/kelas/${id}/guru`, data);
        return res.data;
    },
    async deleteGuru(id: number, mapping_id: number) {
        const res = await apiClient.delete(`/api/kelas/${id}/guru/${mapping_id}`);
        return res.data;
    },
    async getKitab(id: number) {
        const res = await apiClient.get(`/api/kelas/${id}/kitab`);
        return res.data;
    },
    async addKitab(id: number, data: {
        kitab_id: number; total_halaman?: number; keterangan?: string;
        start_date?: string; start_sesi_id?: number; target_date?: string; target_sesi_id?: number;
        tahun?: number; status?: 'aktif' | 'arsip';
    }) {
        const res = await apiClient.post(`/api/kelas/${id}/kitab`, data);
        return res.data;
    },
    async updateKitabStatus(id: number, mapping_id: number, status: 'aktif' | 'arsip') {
        const res = await apiClient.patch(`/api/kelas/${id}/kitab/${mapping_id}/status`, { status });
        return res.data;
    },
    async deleteKitab(id: number, mapping_id: number) {
        const res = await apiClient.delete(`/api/kelas/${id}/kitab/${mapping_id}`);
        return res.data;
    },
    async getProgress(id: number, params?: { periode_id?: string | number }) {
        const res = await apiClient.get(`/api/kelas/${id}/progress`, { params });
        return res.data;
    }
};
