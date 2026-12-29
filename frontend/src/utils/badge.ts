export const statusBadge = (s: string): 'success' | 'warning' | 'error' | 'neutral' => {
    switch (s?.toLowerCase()) {
        case 'active': case 'aktif': case 'hadir': case 'validated': return 'success';
        case 'pending': case 'izin': case 'permisi': return 'warning';
        case 'inactive': case 'nonaktif': case 'sakit': case 'alfa': return 'error';
        default: return 'neutral';
    }
};

export const statusLabel = (s: string): string => {
    const labels: Record<string, string> = {
        active: 'Aktif', inactive: 'Nonaktif', pending: 'Pending',
        hadir: 'Hadir', izin: 'Izin', sakit: 'Sakit', alfa: 'Alpha',
        validated: 'Tervalidasi'
    };
    return labels[s?.toLowerCase()] || s;
};
