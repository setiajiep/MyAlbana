import apiClient from './api';

export interface PerizinanKeluarItem {
    id: number;
    santri_id: number;
    santri_nama: string;
    daerah?: string;
    desa?: string;
    profil_lengkap?: string | null;
    rfid_uid?: string | null;
    kategori: 'keluar' | 'pulang' | 'sakit';
    kategori_custom?: string | null;
    tujuan: string;
    penjemput?: string;
    waktu_keluar: string;
    estimasi_kembali: string;
    waktu_kembali?: string | null;
    status: 'pending' | 'keluar' | 'kembali' | 'ditolak';
    catatan_kembali?: string;
    disetujui_oleh_nama?: string | null;
    created_by_nama?: string | null;
}

export interface SambangItem {
    id: number;
    santri_id: number;
    santri_nama: string;
    daerah?: string;
    desa?: string;
    profil_lengkap?: string | null;
    nama_penjenguk: string;
    hubungan: string;
    no_hp?: string;
    tanggal: string;
    waktu_datang: string;
    waktu_pulang?: string | null;
    keperluan?: string;
    status: 'berlangsung' | 'selesai';
    created_by_nama?: string | null;
}

export const perizinanService = {
    async getKeluar(params?: { status?: string; search?: string }): Promise<PerizinanKeluarItem[]> {
        const res = await apiClient.get('/api/perizinan/keluar', { params });
        return res.data.data || [];
    },
    async createKeluar(payload: {
        santri_id?: number;
        kategori: 'keluar' | 'pulang' | 'sakit' | 'lainnya';
        kategori_custom?: string;
        tujuan: string;
        penjemput?: string;
        waktu_keluar: string;
        estimasi_kembali: string;
    }) {
        const res = await apiClient.post('/api/perizinan/keluar', payload);
        return res.data;
    },
    async updateKeluarStatus(id: number, payload: { status: 'keluar' | 'kembali' | 'ditolak'; catatan_kembali?: string }) {
        const res = await apiClient.put(`/api/perizinan/keluar/${id}/status`, payload);
        return res.data;
    },
    async rfidReturn(rfid_uid: string) {
        const res = await apiClient.post('/api/perizinan/keluar/rfid-return', { rfid_uid });
        return res.data;
    },
    async rfidScan(rfid_uid: string, mode: 'keluar' | 'sambang' = 'keluar') {
        const res = await apiClient.post('/api/perizinan/rfid-scan', { rfid_uid, mode });
        return res.data;
    },
    async deleteKeluar(id: number) {
        const res = await apiClient.delete(`/api/perizinan/keluar/${id}`);
        return res.data;
    },
    async getSambang(params?: { status?: string; tanggal?: string; search?: string }): Promise<SambangItem[]> {
        const res = await apiClient.get('/api/perizinan/sambang', { params });
        return res.data.data || [];
    },
    async createSambang(payload: {
        santri_id: number;
        nama_penjenguk: string;
        hubungan: string;
        no_hp?: string;
        tanggal: string;
        waktu_datang?: string;
        keperluan?: string;
    }) {
        const res = await apiClient.post('/api/perizinan/sambang', payload);
        return res.data;
    },
    async finishSambang(id: number) {
        const res = await apiClient.put(`/api/perizinan/sambang/${id}/selesai`, {});
        return res.data;
    },
    async deleteSambang(id: number) {
        const res = await apiClient.delete(`/api/perizinan/sambang/${id}`);
        return res.data;
    },
};
