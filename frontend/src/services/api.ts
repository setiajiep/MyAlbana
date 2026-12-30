import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8787';

const apiClient = axios.create({
    baseURL: API_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Request interceptor - attach token
apiClient.interceptors.request.use((config) => {
    const token = localStorage.getItem('myalbana_token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Response interceptor - handle auth errors
apiClient.interceptors.response.use(
    (response) => response,
    (error) => {
        const url = String(error.config?.url || '');
        const isAuthVerify = url.includes('/api/auth/me') || url.includes('/api/auth/refresh');
        const isPreviewing = !!localStorage.getItem('myalbana_admin_token');

        // Hanya paksa logout jika verifikasi sesi inti (/me atau /refresh) menolak token (401)
        if (error.response?.status === 401 && isAuthVerify && !isPreviewing) {
            localStorage.removeItem('myalbana_token');
            localStorage.removeItem('myalbana_user');
            if (window.location.pathname !== '/login') {
                window.location.href = '/login';
            }
        }
        return Promise.reject(error);
    }
);

export default apiClient;
