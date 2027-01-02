import apiClient from './api';

export interface BarangKategori {
    id: number;
    kode: string;
    nama: string;
    wajib_titip: number;
    is_default: number;
    aktif: number;
}

export interface BarangTitipanItem {
    id: number;
    santri_id: number;
    santri_nama?: string;
    daerah?: string;
    desa?: string;
    profil_lengkap?: string | null;
    rfid_uid?: string | null;
    kategori_id: number;
    kategori_kode: string;
    kategori_nama: string;
    wajib_titip: number;
    label_barang: string;
    kode_loker?: string;
    status: 'dititipkan' | 'diambil' | 'nonaktif';
    catatan?: string;
    active_log_id?: number | null;
    active_waktu_ambil?: string | null;
    active_estimasi_kembali?: string | null;
    active_keperluan?: string | null;
    active_metode_ambil?: 'rfid' | 'manual' | null;
}

export interface PenitipanLogItem {
    id: number;
    barang_id: number;
    santri_id: number;
    santri_nama: string;
    daerah?: string;
    desa?: string;
    profil_lengkap?: string | null;
    kategori_id: number;
    kategori_kode: string;
    kategori_nama: string;
    label_barang: string;
    kode_loker?: string;
    waktu_ambil: string;
    estimasi_kembali?: string | null;
    waktu_kembali?: string | null;
    durasi_menit?: number | null;
    durasi_berjalan_menit?: number;
    terlambat: number;
    is_overdue?: boolean;
    keperluan?: string;
    metode_ambil: 'rfid' | 'manual';
    metode_kembali?: 'rfid' | 'manual' | null;
    petugas_ambil_nama?: string | null;
    petugas_kembali_nama?: string | null;
    status: 'diambil' | 'dikembalikan';
    catatan_kembali?: string;
}

export interface RfidLookupResult {
    santri: {
        id: number;
        nama: string;
        daerah?: string;
        desa?: string;
        profil_lengkap?: string | null;
        rfid_uid?: string | null;
    };
    barang: BarangTitipanItem[];
}

export interface PenitipanAnalyticsResponse {
    periode: string;
    summary: {
        total_transaksi: number;
        total_santri_unik: number;
        total_durasi_menit: number;
        total_terlambat: number;
    };
    ranking: Array<{
        santri_id: number;
        santri_nama: string;
        daerah: string;
        desa: string;
        profil_lengkap: string | null;
        jumlah_ambil: number;
        masih_diambil: number;
        total_durasi_menit: number;
        jumlah_terlambat: number;
        terakhir_ambil: string;
    }>;
}

export function formatDurasi(menit: number | null | undefined): string {
    if (menit === null || menit === undefined || !Number.isFinite(menit)) return '-';
    if (menit < 60) return `${menit} mnt`;
    const jam = Math.floor(menit / 60);
    const sisa = menit % 60;
    if (jam < 24) return sisa > 0 ? `${jam} j ${sisa} mnt` : `${jam} jam`;
    const hari = Math.floor(jam / 24);
    const sisaJam = jam % 24;
    return sisaJam > 0 ? `${hari} hr ${sisaJam} j` : `${hari} hari`;
}

export function formatCompactDateTime(value: string | null | undefined): string {
    if (!value) return '-';
    const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}:\d{2})/.exec(String(value).trim());
    if (!m) return String(value);
    return `${m[3]}/${m[2]} ${m[4]}`;
}

export function defaultDateTimeLocal(addHours = 0): string {
    const d = new Date(Date.now() + addHours * 3600 * 1000);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function defaultEstimasiKembali(): string {
    const dayWib = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Jakarta', weekday: 'short' }).format(new Date());
    return defaultDateTimeLocal(dayWib === 'Sat' ? 8.5 : 2);
}

export const penitipanService = {
    async getKategori(): Promise<BarangKategori[]> {
        const res = await apiClient.get('/api/penitipan/kategori');
        return res.data.data || [];
    },
    async createKategori(payload: { nama: string; kode?: string; wajib_titip?: boolean }) {
        const res = await apiClient.post('/api/penitipan/kategori', payload);
        return res.data;
    },
    async getBarang(params?: { status?: string; kategori_id?: number; search?: string }): Promise<BarangTitipanItem[]> {
        const res = await apiClient.get('/api/penitipan/barang', { params });
        return res.data.data || [];
    },
    async createBarang(payload: {
        santri_id: number;
        kategori_id: number;
        label_barang: string;
        kode_loker?: string;
        catatan?: string;
    }) {
        const res = await apiClient.post('/api/penitipan/barang', payload);
        return res.data;
    },
    async updateBarang(id: number, payload: {
        kategori_id?: number;
        label_barang?: string;
        kode_loker?: string;
        catatan?: string;
        status?: 'dititipkan' | 'nonaktif';
    }) {
        const res = await apiClient.put(`/api/penitipan/barang/${id}`, payload);
        return res.data;
    },
    async deleteBarang(id: number) {
        const res = await apiClient.delete(`/api/penitipan/barang/${id}`);
        return res.data;
    },
    async rfidScan(rfid_uid: string): Promise<{ data: RfidLookupResult; message: string }> {
        const res = await apiClient.post('/api/penitipan/rfid-scan', { rfid_uid });
        return res.data;
    },
    async ambilBarang(payload: {
        barang_id: number;
        keperluan?: string;
        estimasi_kembali?: string;
        waktu_ambil?: string;
        metode: 'rfid' | 'manual';
    }) {
        const res = await apiClient.post('/api/penitipan/ambil', payload);
        return res.data;
    },
    async kembaliBarang(payload: {
        barang_id?: number;
        log_id?: number;
        catatan_kembali?: string;
        metode: 'rfid' | 'manual';
    }) {
        const res = await apiClient.post('/api/penitipan/kembali', payload);
        return res.data;
    },
    async getBelumKembali(params?: { kategori_id?: number; search?: string }): Promise<PenitipanLogItem[]> {
        const res = await apiClient.get('/api/penitipan/belum-kembali', { params });
        return res.data.data || [];
    },
    async getLogs(params?: { kategori_id?: number; status?: string; search?: string }): Promise<PenitipanLogItem[]> {
        const res = await apiClient.get('/api/penitipan/logs', { params });
        return res.data.data || [];
    },
    async getAnalytics(params: { periode: '7d' | '30d' | '90d' | 'all'; kategori_id?: number }): Promise<PenitipanAnalyticsResponse> {
        const res = await apiClient.get('/api/penitipan/analytics', { params });
        return res.data.data;
    },
    async deleteLog(id: number) {
        const res = await apiClient.delete(`/api/penitipan/logs/${id}`);
        return res.data;
    },
};
