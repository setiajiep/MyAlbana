const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8787';

export interface SantriMediaSource {
    nama?: string | null;
    foto_url?: string | null;
    foto?: string | null;
    profil_lengkap?: string | Record<string, unknown> | null;
}

export function resolveMediaUrl(raw?: string | null): string | null {
    if (!raw || typeof raw !== 'string') return null;
    const trimmed = raw.trim();
    if (!trimmed || trimmed === '-') return null;
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('data:')) {
        return trimmed;
    }
    if (trimmed.startsWith('/api/')) {
        return `${API_BASE}${trimmed}`;
    }
    const cleanPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
    return `https://generus.app${cleanPath}`;
}

export function resolveSantriPhotoUrl(santri: SantriMediaSource | null | undefined): string | null {
    if (!santri) return null;
    let p: Record<string, unknown> = {};
    if (santri.profil_lengkap) {
        if (typeof santri.profil_lengkap === 'object') {
            p = santri.profil_lengkap;
        } else if (typeof santri.profil_lengkap === 'string') {
            try {
                p = (JSON.parse(santri.profil_lengkap) as Record<string, unknown>) || {};
            } catch {
                p = {};
            }
        }
    }

    const raw =
        santri.foto_url ||
        santri.foto ||
        (p.foto_url as string | undefined) ||
        (p.foto as string | undefined) ||
        (p.foto_profil as string | undefined) ||
        (p.photo_url as string | undefined) ||
        (p.avatar as string | undefined) ||
        null;

    return resolveMediaUrl(raw);
}
