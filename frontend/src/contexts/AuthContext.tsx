import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { User } from '../types/auth';
import { authService } from '../services/authService';

interface AuthContextType {
    user: User | null;
    token: string | null;
    isLoading: boolean;
    isAuthenticated: boolean;
    isPreviewing: boolean;
    login: (email: string, password: string) => Promise<void>;
    loginWithSession: (token: string, user: User) => void;
    logout: () => void;
    updateUser: (partial: Partial<User>) => void;
    startPreview: (payload: { user_id?: number; santri_id?: number }) => Promise<void>;
    stopPreview: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [token, setToken] = useState<string | null>(() => localStorage.getItem('myalbana_token'));
    const [isPreviewing, setIsPreviewing] = useState<boolean>(() => !!localStorage.getItem('myalbana_admin_token'));
    const [user, setUser] = useState<User | null>(() => {
        const storedToken = localStorage.getItem('myalbana_token');
        const storedUser = localStorage.getItem('myalbana_user');
        if (!storedToken || !storedUser) return null;
        try {
            return JSON.parse(storedUser) as User;
        } catch {
            localStorage.removeItem('myalbana_token');
            localStorage.removeItem('myalbana_user');
            return null;
        }
    });
    const isLoading = false;

    useEffect(() => {
        if (!token || isPreviewing) return;
        let cancelled = false;
        authService.refresh().then((data) => {
            if (cancelled) return;
            setToken(data.token);
            setUser(data.user);
            localStorage.setItem('myalbana_token', data.token);
            localStorage.setItem('myalbana_user', JSON.stringify(data.user));
        }).catch(() => {
            // Biarkan tetap login jika hanya gangguan jaringan
        });
        return () => { cancelled = true; };
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    const login = async (email: string, password: string) => {
        const data = await authService.login(email, password);
        setToken(data.token);
        setUser(data.user);
        localStorage.setItem('myalbana_token', data.token);
        localStorage.setItem('myalbana_user', JSON.stringify(data.user));
    };

    const loginWithSession = (nextToken: string, nextUser: User) => {
        localStorage.removeItem('myalbana_admin_token');
        localStorage.removeItem('myalbana_admin_user');
        setIsPreviewing(false);
        setToken(nextToken);
        setUser(nextUser);
        localStorage.setItem('myalbana_token', nextToken);
        localStorage.setItem('myalbana_user', JSON.stringify(nextUser));
    };

    const logout = () => {
        setUser(null);
        setToken(null);
        localStorage.removeItem('myalbana_token');
        localStorage.removeItem('myalbana_user');
        localStorage.removeItem('myalbana_admin_token'); localStorage.removeItem('myalbana_admin_user'); setIsPreviewing(false);
    };

    const startPreview = async (payload: { user_id?: number; santri_id?: number }) => {
        const data = await authService.impersonate(payload);
        if (!localStorage.getItem('myalbana_admin_token') && token && user) { localStorage.setItem('myalbana_admin_token', token); localStorage.setItem('myalbana_admin_user', JSON.stringify(user)); }
        setToken(data.token); setUser(data.user); setIsPreviewing(true);
        localStorage.setItem('myalbana_token', data.token); localStorage.setItem('myalbana_user', JSON.stringify(data.user));
    };

    const stopPreview = () => {
        const t = localStorage.getItem('myalbana_admin_token'), u = localStorage.getItem('myalbana_admin_user');
        localStorage.removeItem('myalbana_admin_token'); localStorage.removeItem('myalbana_admin_user'); setIsPreviewing(false);
        if (t && u) { setToken(t); setUser(JSON.parse(u) as User); localStorage.setItem('myalbana_token', t); localStorage.setItem('myalbana_user', u); }
        else logout();
    };

    const updateUser = (partial: Partial<User>) => {
        setUser(prev => {
            if (!prev) return prev;
            const next = { ...prev, ...partial };
            localStorage.setItem('myalbana_user', JSON.stringify(next));
            return next;
        });
    };

    return (
        <AuthContext.Provider value={{
            user,
            token,
            isLoading,
            isAuthenticated: !!token && !!user,
            isPreviewing,
            login,
            loginWithSession,
            logout,
            updateUser,
            startPreview,
            stopPreview,
        }}>
            {children}
        </AuthContext.Provider>
    );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used within AuthProvider');
    return ctx;
}
