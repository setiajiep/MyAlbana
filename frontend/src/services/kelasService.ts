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
    async updateGuru(id: number, mapping_id: number, data: {
        guru_id: number; kitab_id?: number; jilid?: number; start_page?: number; end_page?: number; target_label?: string;
        start_date?: string; start_sesi_id?: number; target_date?: string; target_sesi_id?: number; periode_id?: number;
    }) {
        const res = await apiClient.put(`/api/kelas/${id}/guru/${mapping_id}`, data);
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
    },
    async getJadwalMengajar(id: number, params?: { periode_id?: string | number; guru_id?: string | number }) {
        const res = await apiClient.get(`/api/kelas/${id}/jadwal-mengajar`, { params });
        return res.data;
    },
    async addJadwalMengajar(id: number, data: {
        periode_id?: number; tanggal: string; sesi_id: number; guru_id: number; target_halaman?: number; catatan?: string;
    }) {
        const res = await apiClient.post(`/api/kelas/${id}/jadwal-mengajar`, data);
        return res.data;
    },
    async generateJadwalMengajar(id: number, data: {
        periode_id?: number;
        tanggal_mulai: string;
        tanggal_selesai: string;
        fajar_guru_id?: number;
        rotasi_guru_ids: number[];
        sesi_akhir_id?: number;
        total_halaman?: number;
        mode?: 'replace' | 'upsert';
        gunakan_aturan_pphb?: boolean;
    }) {
        const res = await apiClient.post(`/api/kelas/${id}/jadwal-mengajar/generate`, data);
        return res.data;
    },
    async deleteJadwalMengajar(id: number, item_id: number) {
        const res = await apiClient.delete(`/api/kelas/${id}/jadwal-mengajar/${item_id}`);
        return res.data;
    },
    async getTerobosan(id: number, params?: { periode_id?: string | number; guru_id?: string | number }) {
        const res = await apiClient.get(`/api/kelas/${id}/terobosan`, { params });
        return res.data;
    },
    async addTerobosan(id: number, data: {
        periode_id?: number; tanggal: string; sesi_id: number; guru_id?: number; jilid: number;
        hadits_dari: number; hadits_sampai: number; keterangan?: string;
    }) {
        const res = await apiClient.post(`/api/kelas/${id}/terobosan`, data);
        return res.data;
    },
    async updateTerobosan(id: number, item_id: number, data: {
        periode_id?: number; tanggal: string; sesi_id: number; guru_id?: number; jilid: number;
        hadits_dari: number; hadits_sampai: number; keterangan?: string;
    }) {
        const res = await apiClient.put(`/api/kelas/${id}/terobosan/${item_id}`, data);
        return res.data;
    },
    async deleteTerobosan(id: number, item_id: number) {
        const res = await apiClient.delete(`/api/kelas/${id}/terobosan/${item_id}`);
        return res.data;
    },
    async sendTerobosanWa(id: number, item_id: number) {
        const res = await apiClient.post(`/api/kelas/${id}/terobosan/${item_id}/kirim-wa`);
        return res.data;
    }
};
