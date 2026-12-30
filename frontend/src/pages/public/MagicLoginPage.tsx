import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ShieldAlert, LogIn } from 'lucide-react';
import { authService } from '../../services/authService';
import { useAuth } from '../../contexts/AuthContext';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';

export function MagicLoginPage() {
    const { token } = useParams<{ token: string }>();
    const navigate = useNavigate();
    const { loginWithSession } = useAuth();
    const [error, setError] = useState('');
    const attemptedRef = useRef<string | null>(null);

    useEffect(() => {
        if (!token || attemptedRef.current === token) return;
        attemptedRef.current = token;

        authService.magicLogin(token)
            .then((data) => {
                loginWithSession(data.token, data.user);
                navigate('/dashboard', { replace: true });
            })
            .catch((err: unknown) => {
                const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
                setError(msg || 'Link login sekali pakai sudah digunakan atau kedaluwarsa.');
            });
    }, [token, loginWithSession, navigate]);

    if (!error) {
        return <LoadingSpinner fullPage message="Memproses masuk otomatis MyAlbana..." />;
    }

    return (
        <div style={{
            minHeight: '100vh',
            background: 'linear-gradient(135deg, #f0fdf4 0%, #f7faf8 50%, #ecfdf5 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
        }}>
            <div style={{
                width: '100%',
                maxWidth: 420,
                background: 'var(--surface)',
                borderRadius: 20,
                boxShadow: '0 20px 45px rgba(15, 23, 42, 0.08)',
                border: '1px solid var(--border)',
                padding: '32px 28px',
                textAlign: 'center',
            }}>
                <div style={{
                    width: 56, height: 56, borderRadius: 16, margin: '0 auto 16px',
                    background: '#fef2f2', color: '#dc2626',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                    <ShieldAlert size={28} />
                </div>
                <h1 style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8 }}>
                    Link Login Tidak Berlaku
                </h1>
                <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: 24 }}>
                    {error}
                </p>
                <Link
                    to="/login"
                    className="btn btn-primary"
                    style={{
                        display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                        minHeight: 44, padding: '10px 20px', borderRadius: 12, fontWeight: 700, width: '100%',
                    }}
                >
                    <LogIn size={16} /> Masuk dengan Email &amp; Password
                </Link>
            </div>
        </div>
    );
}
