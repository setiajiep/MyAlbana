import React from 'react';

interface BadgeProps {
    children: React.ReactNode;
    variant?: 'success' | 'warning' | 'error' | 'info' | 'neutral';
    className?: string;
    style?: React.CSSProperties;
}

const badgeStyles: Record<string, React.CSSProperties> = {
    success: { background: '#dcfce7', color: '#166534' },
    warning: { background: '#fef3c7', color: '#92400e' },
    error: { background: '#fee2e2', color: '#991b1b' },
    info: { background: '#dbeafe', color: '#1e40af' },
    neutral: { background: '#f3f4f6', color: '#6b7280' },
};

export const Badge: React.FC<BadgeProps> = ({
    children,
    variant = 'neutral',
    className = '',
    style = {}
}) => {
    return (
        <span
            className={`badge badge-${variant} ${className}`}
            style={{ ...badgeStyles[variant], ...style }}
        >
            {children}
        </span>
    );
};
