import React, { useState } from 'react';
import { User } from 'lucide-react';
import { resolveSantriPhotoUrl, type SantriMediaSource } from '../../utils/media';

interface SantriAvatarProps {
    santri: SantriMediaSource | null | undefined;
    size?: number;
    width?: number | string;
    height?: number | string;
    borderRadius?: number;
    objectPosition?: string;
    objectFit?: 'cover' | 'contain';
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
    const [failedUrl, setFailedUrl] = useState<string | null>(null);
    const photoUrl = resolveSantriPhotoUrl(santri);
    const imgError = !!photoUrl && failedUrl === photoUrl;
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
                    key={photoUrl}
                    src={photoUrl}
                    alt={santri?.nama || 'Foto Santri'}
                    onError={() => setFailedUrl(photoUrl)}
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
