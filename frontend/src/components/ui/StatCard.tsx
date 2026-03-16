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
    const colorStyles: Record<string, { bg: string; color: string }> = {
        primary: { bg: 'var(--primary-glow)', color: 'var(--primary)' },
        success: { bg: 'rgba(34, 197, 94, 0.08)', color: '#16a34a' },
        warning: { bg: 'rgba(245, 158, 11, 0.08)', color: '#d97706' },
        error: { bg: 'rgba(239, 68, 68, 0.08)', color: '#dc2626' },
        info: { bg: 'rgba(59, 130, 246, 0.08)', color: '#2563eb' },
        danger: { bg: 'rgba(239, 68, 68, 0.08)', color: '#dc2626' },
    };

    const style = colorStyles[color];

    return (
        <div className={`card animate-fade-in ${className}`}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                <div style={{
                    padding: '10px',
                    borderRadius: '8px',
                    background: style.bg,
                    color: style.color
                }}>
                    <Icon size={20} />
                </div>
                {trend && (
                    <div style={{
                        fontSize: '12px',
                        fontWeight: 600,
                        color: trend.isUp ? '#16a34a' : '#dc2626',
                        background: trend.isUp ? 'rgba(22, 163, 74, 0.08)' : 'rgba(220, 38, 38, 0.08)',
                        padding: '2px 8px',
                        borderRadius: '99px'
                    }}>
                        {trend.isUp ? '+' : '-'}{trend.value}
                    </div>
                )}
            </div>
            <div>
                <p className="text-secondary" style={{ fontSize: '13px', fontWeight: 500 }}>{title}</p>
                <h2 style={{ fontSize: '24px', fontWeight: 700, marginTop: '4px' }}>{value}</h2>
            </div>
        </div>
    );
};
