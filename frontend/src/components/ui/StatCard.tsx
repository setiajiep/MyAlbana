import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
    title: string;
    value: string | number;
    icon: LucideIcon;
    trend?: {
        value: string | number;
        isUp: boolean;
    };
    className?: string;
    color?: 'primary' | 'success' | 'warning' | 'error' | 'info' | 'danger';
}

export const StatCard: React.FC<StatCardProps> = ({
    title,
    value,
    icon: Icon,
    trend,
    className = '',
    color = 'primary'
}) => {
    // Map color prop to CSS variables or literal colors if needed
    // However, the project seems to use var(--primary-glow) etc.
    const colorKey = color === 'danger' ? 'error' : color;
    const bgVar = `var(--${colorKey}-glow)`;
    const textVar = `var(--${colorKey})`;

    return (
        <div className={`card animate-fade-in ${className}`}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                <div style={{
                    padding: '10px',
                    borderRadius: '12px',
                    background: bgVar,
                    color: textVar
                }}>
                    <Icon size={20} />
                </div>
                {trend && (
                    <div style={{
                        fontSize: '12px',
                        fontWeight: 600,
                        color: trend.isUp ? '#16a34a' : '#ef4444',
                        background: trend.isUp ? 'rgba(22, 163, 74, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                        padding: '2px 8px',
                        borderRadius: '99px'
                    }}>
                        {trend.isUp ? '+' : '-'}{trend.value}
                    </div>
                )}
            </div>
            <div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '13px', fontWeight: 500 }}>{title}</p>
                <h2 style={{ fontSize: '24px', fontWeight: 700, marginTop: '4px' }}>{value}</h2>
            </div>
        </div>
    );
};
