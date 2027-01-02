export interface Santri {
    id: number;
    user_id: number | null;
    nama: string;
    tanggal_lahir: string;
    alamat: string;
    daerah: string;
    desa: string;
    kelompok: string | null;
    wali: string;
    nomor_whatsapp: string;
    status: 'pending' | 'aktif' | 'ditolak';
    email?: string;
    profil_lengkap?: Record<string, unknown> | string | null;
    created_at: string;
    updated_at: string;
    [key: string]: unknown;
}

export interface GuruActiveAssignment {
    id: number;
    guru_id: number;
    kitab_id: number | null;
    nama_kitab: string | null;
    jilid: number | null;
    start_page: number | null;
    end_page: number | null;
    periode_id: number | null;
    nama_kelas: string | null;
    periode_keterangan: string | null;
}

export interface GuruActivePeriode {
    id: number;
    keterangan: string | null;
    nama_kitab: string;
    nama_kelas: string;
    tahun: number | null;
    status: string;
}

export interface Guru {
    id: number;
    user_id: number | null;
    nama: string;
    nomor_whatsapp: string | null;
    email?: string;
    user_status?: 'active' | 'inactive' | 'pending' | null;
    user_role?: 'admin' | 'guru' | 'santri' | null;
    kitab_assignments?: GuruKitab[];
    active_assignments?: GuruActiveAssignment[];
    created_at: string;
    updated_at: string;
}

export interface GuruKitab {
    id: number;
    guru_id: number;
    kitab_id: number;
    jilid_id: number | null;
    halaman_awal: number | null;
    halaman_akhir: number | null;
    nama_kitab?: string;
    nomor_jilid?: number | null;
}

export interface Kitab {
    id: number;
    nama_kitab: string;
    jumlah_jilid: number;
    jilid?: KitabJilid[];
    created_at: string;
    updated_at: string;
}

export interface KitabJilid {
    id: number;
    kitab_id: number;
    nomor_jilid: number;
    halaman_awal: number;
    halaman_akhir: number;
    jumlah_halaman?: number;
}

export interface Absensi {
    id: number;
    santri_id: number;
    guru_id: number | null;
    tanggal: string;
    sesi: 'fajar' | 'pagi' | 'siang' | 'malam';
    status: 'hadir' | 'izin' | 'sakit' | 'alfa';
    catatan: string | null;
    santri_nama?: string;
    kelompok?: string;
    guru_nama?: string;
    created_at: string;
}

export interface JurnalPengajian {
    id: number;
    guru_id: number;
    kitab_id: number | null;
    jilid_id: number | null;
    tanggal: string;
    sesi: 'fajar' | 'pagi' | 'siang' | 'malam';
    batas_halaman: number;
    catatan: string | null;
    guru_nama?: string;
    nama_kitab?: string;
    nomor_jilid?: number | null;
    created_at: string;
}

export interface LandingContent {
    id: number;
    section_key: string;
    title: string;
    content: string;
    image_url: string | null;
    sort_order: number;
    is_active: number;
    updated_at: string;
    updated_by?: number | null;
}

export interface RoleModel {
    key: string;
    label: string;
    description: string;
    base_role: 'admin' | 'guru' | 'santri';
    permissions: string[] | null;
    is_system: boolean;
    user_count: number;
    created_at?: string;
    updated_at?: string;
}

export interface UserModel {
    id: number;
    email: string;
    name: string;
    role: 'admin' | 'guru' | 'santri';
    role_key?: string | null;
    role_label?: string | null;
    permissions?: string[] | null;
    status: 'active' | 'inactive' | 'pending';
    created_at: string;
    updated_at: string;
}

export interface RekapAbsensi {
    id: number;
    nama: string;
    kelompok: string | null;
    hadir: number;
    izin: number;
    sakit: number;
    alfa: number;
    cuti?: number;
    total: number;
}

export interface RekapHarianSesiCol {
    id: number;
    nama_sesi: string;
    jam_mulai: string;
    jam_selesai: string;
    jadwal_tipe?: string | null;
    jadwal_nilai?: string | null;
}

export interface RekapHarianCounts {
    hadir: number;
    izin: number;
    sakit: number;
    alfa: number;
    cuti: number;
    total: number;
}

export interface RekapHarianRow {
    id: number;
    nama: string;
    desa?: string | null;
    daerah?: string | null;
    hadir: number;
    izin: number;
    sakit: number;
    alfa: number;
    cuti: number;
    total: number;
    by_sesi: Record<number, {
        status: 'hadir' | 'izin' | 'sakit' | 'alfa' | 'cuti';
        waktu_absen: string | null;
        keterangan_waktu?: 'tepat_waktu' | 'terlambat' | string | null;
        menit_terlambat?: number | null;
    }>;
}

export interface RekapHarianResponse {
    tanggal: string;
    kelas_id: number | null;
    sesi: RekapHarianSesiCol[];
    summary: {
        total_santri: number;
        hadir: number;
        izin: number;
        sakit: number;
        alfa: number;
        cuti: number;
        total_terisi: number;
        belum_diabsen: number;
        per_sesi: Record<number, RekapHarianCounts>;
    };
    rows: RekapHarianRow[];
}
