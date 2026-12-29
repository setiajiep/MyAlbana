export function getErrorMessage(err: unknown, fallback = 'Terjadi kesalahan'): string {
    if (err && typeof err === 'object') {
        const maybeAxios = err as { response?: { data?: { message?: string; error?: string } }; message?: string };
        const apiMsg = maybeAxios.response?.data?.message || maybeAxios.response?.data?.error;
        if (apiMsg) return apiMsg;
        if (maybeAxios.message) return maybeAxios.message;
    }
    if (typeof err === 'string' && err) return err;
    return fallback;
}
