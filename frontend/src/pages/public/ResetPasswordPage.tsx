import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { authService } from '../../services/authService';
import { Lock, ArrowLeft, ShieldCheck, CheckCircle, Eye, EyeOff } from 'lucide-react';

export function ResetPasswordPage() {
    const navigate = useNavigate();
    const { token } = useParams<{ token: string }>();
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);

    useEffect(() => {
        if (!token) {
            setError('Token tidak valid');
        }
    }, [token]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (newPassword.length < 8) {
            setError('Password baru minimal 8 karakter');
            return;
        }

        if (newPassword !== confirmPassword) {
            setError('Password tidak sesuai');
            return;
        }

        if (!token) {
            setError('Token tidak valid');
            return;
        }

        setLoading(true);
        try {
            await authService.resetPassword(token, newPassword);
            setSuccess(true);
        } catch (err: unknown) {
            const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
            setError(msg || 'Gagal mereset password. Silakan coba lagi.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{
            minHeight: '100vh',
            background: 'radial-gradient(circle at 80% 15%, rgba(180, 123, 43, 0.08), transparent 40%), var(--background)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: 24,
            fontFamily: 'var(--font-body)'
        }}>
            <div style={{
                width: '100%', maxWidth: 440,
                background: 'var(--surface)',
                borderRadius: 24,
                boxShadow: 'var(--shadow-lg)',
                border: '1px solid var(--border)',
                overflow: 'hidden',
                position: 'relative'
            }}>
                <div style={{ height: 6, background: 'linear-gradient(90deg, var(--primary), var(--accent-gold))' }} />

                <div style={{ padding: '44px 36px' }}>
                    <div style={{ textAlign: 'center', marginBottom: 36 }}>
                        <div style={{
                            width: 72, height: 72, borderRadius: 16,
                            background: 'var(--surface)',
                            padding: 12,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            margin: '0 auto 20px',
                            boxShadow: 'var(--shadow-sm)',
                            border: '1px solid var(--border)'
                        }}>
                            <img src="/LOGO.png" alt="MyAlbana Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                        </div>
                        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8, letterSpacing: '-0.02em' }}>
                            Reset Password
                        </h1>
                        <p style={{ color: 'var(--text-secondary)', fontSize: 14, fontWeight: 500 }}>
                            Masukkan password baru Anda
                        </p>
                    </div>

                    {error && !success && (
                        <div style={{
                            background: '#fef2f2', border: '1px solid #fee2e2',
                            borderRadius: 12, padding: '12px 16px', marginBottom: 24,
                            fontSize: 14, color: '#991b1b', display: 'flex', gap: 10, alignItems: 'center'
                        }}>
                            <ShieldCheck size={18} />
                            {error}
                        </div>
                    )}

                    {success ? (
                        <div style={{
                            background: '#f0fdf4', border: '1px solid #dcfce7',
                            borderRadius: 12, padding: '24px 16px', marginBottom: 24,
                            textAlign: 'center'
                        }}>
                            <CheckCircle size={48} style={{ color: '#16a34a', margin: '0 auto 16px' }} />
                            <h3 style={{ fontSize: 16, fontWeight: 700, color: '#166534', marginBottom: 8 }}>
                                Password Berhasil Direset!
                            </h3>
                            <p style={{ fontSize: 14, color: '#166534', marginBottom: 24 }}>
                                Password Anda telah berhasil diubah. Silakan login dengan password baru.
                            </p>
                            <button
                                onClick={() => navigate('/login')}
                                className="btn btn-primary"
                                style={{ width: '100%', height: 48, fontSize: 14, fontWeight: 700, borderRadius: 12 }}
                            >
                                Login Sekarang
                            </button>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                <label style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)', marginLeft: 4 }}>Password Baru</label>
                                <div style={{ position: 'relative' }}>
                                    <Lock size={18} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        className="form-input"
                                        style={{ paddingLeft: 44, paddingRight: 44, height: 48, borderRadius: 12, border: '1px solid var(--border)', background: '#f8fafc' }}
                                        value={newPassword}
                                        onChange={e => setNewPassword(e.target.value)}
                                        placeholder="Minimal 8 karakter"
                                        required
                                    />
                                </div>
                            </div>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                <label style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)', marginLeft: 4 }}>Konfirmasi Password</label>
                                <div style={{ position: 'relative' }}>
                                    <Lock size={18} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        className="form-input"
                                        style={{ paddingLeft: 44, paddingRight: 44, height: 48, borderRadius: 12, border: '1px solid var(--border)', background: '#f8fafc' }}
                                        value={confirmPassword}
                                        onChange={e => setConfirmPassword(e.target.value)}
                                        placeholder="Ulangi password baru"
                                        required
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        style={{
                                            position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
                                            background: 'none', border: 'none', cursor: 'pointer',
                                            color: 'var(--text-muted)', display: 'flex'
                                        }}
                                    >
                                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                    </button>
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={loading}
                                className="btn btn-primary"
                                style={{
                                    width: '100%', height: 52, fontSize: 15, fontWeight: 700, borderRadius: 12,
                                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
                                    marginTop: 8
                                }}
                            >
                                {loading ? <span className="spinner" /> : 'Reset Password'}
                            </button>
                        </form>
                    )}

                    <div style={{ textAlign: 'center', marginTop: 32, fontSize: 14, color: 'var(--text-secondary)' }}>
                        Ingat password?{' '}
                        <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 700, textDecoration: 'none' }}>
                            Login Disini
                        </Link>
                    </div>
                </div>

                <div style={{ padding: '20px 40px', background: '#f8fafc', borderTop: '1px solid var(--border-light)', textAlign: 'center' }}>
                    <Link to="/beranda" style={{ color: 'var(--text-muted)', fontSize: 13, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 500 }}>
                        <ArrowLeft size={14} /> Kembali ke Beranda
                    </Link>
                </div>
            </div>
        </div>
    );
}
