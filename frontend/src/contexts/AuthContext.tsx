import { createContext, useContext, useState, type ReactNode } from 'react';
import type { User } from '../types/auth';
import { authService } from '../services/authService';

interface AuthContextType {
    user: User | null;
    token: string | null;
    isLoading: boolean;
    isAuthenticated: boolean;
    login: (email: string, password: string) => Promise<void>;
    logout: () => void;
    updateUser: (partial: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [token, setToken] = useState<string | null>(() => localStorage.getItem('myalbana_token'));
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

    const login = async (email: string, password: string) => {
        const data = await authService.login(email, password);
        setToken(data.token);
        setUser(data.user);
        localStorage.setItem('myalbana_token', data.token);
        localStorage.setItem('myalbana_user', JSON.stringify(data.user));
    };

    const logout = () => {
        setUser(null);
        setToken(null);
        localStorage.removeItem('myalbana_token');
        localStorage.removeItem('myalbana_user');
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
            login,
            logout,
            updateUser,
        }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used within AuthProvider');
    return ctx;
}
