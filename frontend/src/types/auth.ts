export type UserRole = 'admin' | 'guru' | 'santri';

export interface User {
    id: number;
    email: string;
    name: string;
    role: UserRole;
}

export interface AuthState {
    user: User | null;
    token: string | null;
    isLoading: boolean;
    isAuthenticated: boolean;
}
