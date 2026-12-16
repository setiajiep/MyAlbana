import { useNavigate } from 'react-router-dom';
import { Eye, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

export function PreviewBanner() {
    const { isPreviewing, user, stopPreview } = useAuth();
    const navigate = useNavigate();

    if (!isPreviewing) return null;

    return (
        <div
            style={{
                background: 'var(--primary-glow)',
                borderBottom: '1px solid var(--border)',
                padding: '10px 20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                flexWrap: 'wrap',
            }}
        >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)' }}>
                <Eye size={16} style={{ color: 'var(--primary)' }} />
                <span>Mode Preview: {user?.name} ({user?.role})</span>
            </div>
            <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => { stopPreview(); navigate('/dashboard', { replace: true }); }}
                style={{ minHeight: 36, display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
                <ArrowLeft size={14} /> Kembali ke Admin
            </button>
        </div>
    );
}
