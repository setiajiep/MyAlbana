import apiClient from './api';

export const alumniService = {
    async getAll() {
        const res = await apiClient.get('/api/alumni');
        return res.data;
    },
    async convertFromSantri(santriId: number, data: {
        tahun_lulus: number;
        kegiatan_setelah_lulus?: string;
        pekerjaan?: string;
        alamat?: string;
    }) {
        const res = await apiClient.post(`/api/alumni/from-santri/${santriId}`, data);
        return res.data;
    }
};
