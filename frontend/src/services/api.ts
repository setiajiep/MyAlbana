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
        if (error.response?.status === 401) {
            localStorage.removeItem('myalbana_token');
            localStorage.removeItem('myalbana_user');
            window.location.href = '/login';
        }
        return Promise.reject(error);
    }
);

export default apiClient;
