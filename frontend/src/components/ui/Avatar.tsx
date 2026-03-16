import React from 'react';

interface AvatarProps {
    src?: string;
    name: string;
    size?: number;
    className?: string;
    style?: React.CSSProperties;
}

export const Avatar: React.FC<AvatarProps> = ({
    src,
    name,
    size = 32,
    className = '',
    style = {}
}) => {
    const initials = name
        .split(' ')
        .map(n => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase();

    return (
        <div
            className={`avatar ${className}`}
            style={{
                width: size,
                height: size,
                fontSize: size * 0.4,
                ...style
            }}
        >
            {src ? (
                <img src={src} alt={name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
                <span>{initials}</span>
            )}
        </div>
    );
};
