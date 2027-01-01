import type { User } from '../types/auth';

export function isFullAdmin(user: User | null | undefined): boolean {
    return !!user && user.role === 'admin' && (!user.permissions || user.permissions.length === 0);
}

export function isLimitedAdmin(user: User | null | undefined): boolean {
    return !!user && user.role === 'admin' && Array.isArray(user.permissions) && user.permissions.length > 0;
}

export function hasAdminAccess(user: User | null | undefined, module?: string): boolean {
    if (!user || user.role !== 'admin') return false;
    if (!user.permissions || user.permissions.length === 0) return true;
    return !!module && user.permissions.includes(module);
}

export function hasKeuanganRead(user: User | null | undefined): boolean {
    if (!user || user.role !== 'admin') return false;
    if (!user.permissions || user.permissions.length === 0) return true;
    return user.permissions.includes('keuangan') || user.permissions.includes('keuangan_view');
}

export function hasKeuanganWrite(user: User | null | undefined): boolean {
    if (!user || user.role !== 'admin') return false;
    if (!user.permissions || user.permissions.length === 0) return true;
    return user.permissions.includes('keuangan');
}

export function canManageAbsensi(user: User | null | undefined): boolean {
    if (!user) return false;
    if (user.role === 'guru') return true;
    return hasAdminAccess(user, 'absensi');
}

export function canManageTerobosan(user: User | null | undefined): boolean {
    if (!user) return false;
    if (user.role === 'guru') return true;
    return hasAdminAccess(user, 'terobosan');
}

export function canManageJurnal(user: User | null | undefined): boolean {
    if (!user) return false;
    if (user.role === 'guru') return true;
    return isFullAdmin(user);
}

export function canManagePengajuan(user: User | null | undefined): boolean {
    return hasAdminAccess(user, 'pengajuan');
}
