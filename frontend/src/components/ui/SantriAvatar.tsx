import React, { useState } from 'react';
import { User } from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8787';

interface SantriAvatarProps {
    santri: any;
    size?: number;
    width?: number | string;
    height?: number | string;
    borderRadius?: number;
    objectPosition?: string;
    objectFit?: 'cover' | 'contain';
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

export function resolveSantriPhotoUrl(santri: any): string | null {
    if (!santri) return null;
    let p: Record<string, any> = {};
    if (santri.profil_lengkap) {
        if (typeof santri.profil_lengkap === 'object') {
            p = santri.profil_lengkap;
        } else if (typeof santri.profil_lengkap === 'string') {
            try {
                p = JSON.parse(santri.profil_lengkap) || {};
            } catch {
                p = {};
            }
        }
    }

    const raw =
        santri.foto_url ||
        santri.foto ||
        p.foto_url ||
        p.foto ||
        p.foto_profil ||
        p.photo_url ||
        p.avatar ||
        null;

    return resolveMediaUrl(raw);
}

export const SantriAvatar: React.FC<SantriAvatarProps> = ({
    santri,
    size = 52,
    width,
    height,
    borderRadius = 14,
    objectPosition = 'top center',
    objectFit = 'cover'
}) => {
    const [imgError, setImgError] = useState(false);
    const photoUrl = resolveSantriPhotoUrl(santri);
    const resolvedW = width ?? size;
    const resolvedH = height ?? size;

    return (
        <div
            style={{
                width: resolvedW,
                height: resolvedH,
                borderRadius,
                background: 'var(--primary-glow)',
                color: 'var(--primary)',
                border: borderRadius === 0 ? 'none' : '1px solid var(--border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
                flexShrink: 0
            }}
        >
            {photoUrl && !imgError ? (
                <img
                    src={photoUrl}
                    alt={santri?.nama || 'Foto Santri'}
                    onError={() => setImgError(true)}
                    style={{
                        width: '100%',
                        height: '100%',
                        objectFit,
                        objectPosition,
                        display: 'block'
                    }}
                />
            ) : (
                <User size={Math.round((typeof size === 'number' ? size : 52) * 0.46)} strokeWidth={1.8} />
            )}
        </div>
    );
};
