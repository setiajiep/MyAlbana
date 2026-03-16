import { Loader2 } from 'lucide-react';

interface LoadingSpinnerProps {
    size?: number;
    fullPage?: boolean;
    message?: string;
}

export function LoadingSpinner({ size = 32, fullPage = false, message }: LoadingSpinnerProps) {
    if (fullPage) {
        return (
            <div style={{
                position: 'fixed', inset: 0, display: 'flex', flexDirection: 'column',
                alignItems: 'center', justifyContent: 'center',
                background: 'var(--background)', zIndex: 1000
            }}>
                <div style={{ color: 'var(--primary)', marginBottom: 16 }}>
                    <Loader2 size={size} className="animate-spin" />
                </div>
                {message && (
                    <p className="text-secondary" style={{
                        fontSize: 14,
                        fontWeight: 500
                    }}>
                        {message}
                    </p>
                )}
            </div>
        );
    }
    return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 40 }}>
            <div style={{ color: 'var(--primary)' }}>
                <Loader2 size={size} className="animate-spin" />
            </div>
        </div>
    );
}

export function SkeletonRow({ cols = 5 }: { cols?: number }) {
    return (
        <tr style={{ animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite' }}>
            {Array.from({ length: cols }).map((_, i) => (
                <td key={i} style={{ padding: '14px 16px' }}>
                    <div style={{ height: 14, background: 'var(--border-light)', borderRadius: 4, width: i === 0 ? '40%' : '80%' }} />
                </td>
            ))}
        </tr>
    );
}

export function EmptyState({ message = 'Tidak ada data ditemukan', icon }: { message?: string; icon?: React.ReactNode }) {
    return (
        <div className="card" style={{
            padding: '48px 32px',
            textAlign: 'center'
        }}>
            <div style={{
                width: 56, height: 56, background: 'var(--surface-hover)', borderRadius: '50%',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 28, margin: '0 auto 16px'
            }}>
                {icon || '📁'}
            </div>
            <h3 style={{ fontSize: 16, color: 'var(--text-primary)', marginBottom: 6 }}>{message}</h3>
            <p className="text-muted" style={{ fontSize: 13 }}>Silakan coba filter lain atau muat ulang halaman.</p>
        </div>
    );
}
