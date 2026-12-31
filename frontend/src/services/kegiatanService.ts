import apiClient from './api';

export interface KegiatanPayload {
    tanggal: string;
    kelas_id: number;
    sesi_id: number;
    kitab_id: number;
    jilid: number;
    halaman: string;
    hadits_dari?: number | null;
    hadits_sampai?: number | null;
    audio_url?: string | null;
    audio_name?: string | null;
    audio_duration?: number | null;
    catatan?: string;
    guru_id?: number;
}

export const kegiatanService = {
    async getAll(params?: Record<string, string | number>) {
        const res = await apiClient.get('/api/kegiatan', { params });
        return res.data;
    },
    async create(data: KegiatanPayload) {
        const res = await apiClient.post('/api/kegiatan', data);
        return res.data;
    },
    async update(id: number, data: KegiatanPayload) {
        const res = await apiClient.put(`/api/kegiatan/${id}`, data);
        return res.data;
    },
    async delete(id: number) {
        const res = await apiClient.delete(`/api/kegiatan/${id}`);
        return res.data;
    },
    async uploadAudio(file: File, onProgress?: (percent: number) => void) {
        const formData = new FormData();
        formData.append('file', file);
        const res = await apiClient.post('/api/upload/audio', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
            timeout: 300000,
            onUploadProgress: (evt) => {
                if (onProgress && evt.total) {
                    onProgress(Math.min(100, Math.round((evt.loaded / evt.total) * 100)));
                }
            },
        });
        return res.data as {
            success: boolean;
            data: { key: string; url: string; name: string; size: number; contentType: string };
            message: string;
        };
    },
};
