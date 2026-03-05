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
                background: 'rgba(248,250,252,0.95)', zIndex: 1000,
                backdropFilter: 'blur(8px)'
            }}>
                <div style={{ color: 'var(--primary)', marginBottom: 20 }}>
                    <Loader2 size={size} className="animate-spin" />
                </div>
                {message && (
                    <p style={{
                        color: 'var(--secondary)',
                        fontSize: 15,
                        fontWeight: 600,
                        fontFamily: 'Outfit'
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
                <td key={i} style={{ padding: '16px 20px' }}>
                    <div style={{ height: 16, background: '#E2E8F0', borderRadius: 6, width: i === 0 ? '40%' : '80%' }} />
                </td>
            ))}
        </tr>
    );
}

export function EmptyState({ message = 'Tidak ada data ditemukan', icon }: { message?: string; icon?: React.ReactNode }) {
    return (
        <div className="empty-state" style={{
            background: 'white',
            borderRadius: 'var(--radius-lg)',
            border: '1px border dashed var(--border)',
            padding: '60px 40px'
        }}>
            <div style={{
                width: 64, height: 64, background: '#F1F5F9', borderRadius: '50%',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 32, margin: '0 auto 20px'
            }}>
                {icon || '📁'}
            </div>
            <h3 style={{ fontSize: 18, color: 'var(--secondary)', marginBottom: 8 }}>{message}</h3>
            <p style={{ fontSize: 14, color: 'var(--text-muted)' }}>Silakan coba filter lain atau muat ulang halaman.</p>
        </div>
    );
}
