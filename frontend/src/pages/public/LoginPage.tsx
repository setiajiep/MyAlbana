import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Eye, EyeOff, Lock, Mail, ShieldCheck, ArrowLeft } from 'lucide-react';
import { Button } from '../../components/ui/Button';

export function LoginPage() {
    const { login } = useAuth();
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            await login(email, password);
            navigate('/dashboard');
        } catch (err: any) {
            const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
            setError(msg || 'Email atau password salah. Silakan periksa kembali.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{
            minHeight: '100vh',
            background: 'radial-gradient(circle at top right, #1E293B, #0F172A)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: 24,
            position: 'relative',
            overflow: 'hidden',
            fontFamily: 'Plus Jakarta Sans'
        }}>
            {/* Background elements */}
            <div className="hero-glow" style={{ top: '-10%', right: '-5%', opacity: 0.6 }} />
            <div className="hero-glow" style={{ bottom: '-15%', left: '-10%', width: 500, height: 500, background: 'radial-gradient(circle, rgba(59, 130, 246, 0.08) 0%, transparent 70%)' }} />

            <div style={{
                width: '100%', maxWidth: 460,
                background: 'rgba(255, 255, 255, 0.02)',
                backdropFilter: 'blur(20px)',
                borderRadius: 'var(--radius-xl)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                boxShadow: 'var(--shadow-xl)',
                overflow: 'hidden', zIndex: 10
            }}>
                <div style={{ padding: '48px 40px' }}>
                    {/* Header */}
                    <div style={{ textAlign: 'center', marginBottom: 40 }}>
                        <div style={{
                            width: 64, height: 64, borderRadius: 20,
                            background: 'linear-gradient(135deg, var(--primary), var(--accent))',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: 32, margin: '0 auto 20px',
                            boxShadow: '0 12px 24px rgba(14, 124, 97, 0.3)'
                        }}>🕌</div>
                        <h1 style={{ color: 'white', fontSize: 32, fontWeight: 800, fontFamily: 'Outfit', letterSpacing: -1, marginBottom: 8 }}>
                            MyAlbana
                        </h1>
                        <p style={{ color: '#94A3B8', fontSize: 14 }}>
                            Akses Portal Manajemen Pesantren
                        </p>
                    </div>

                    {error && (
                        <div style={{
                            background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.2)',
                            borderRadius: 'var(--radius-md)', padding: '12px 16px', marginBottom: 24,
                            fontSize: 14, color: '#FCA5A5', display: 'flex', gap: 10, alignItems: 'center'
                        }}>
                            <ShieldCheck size={18} />
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                        <div className="form-group">
                            <label className="form-label" style={{ color: '#E2E8F0' }}>Alamat Email</label>
                            <div style={{ position: 'relative' }}>
                                <Mail size={18} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#64748B' }} />
                                <input
                                    type="email"
                                    className="form-input"
                                    style={{ background: 'rgba(15, 23, 42, 0.5)', border: '1px solid rgba(255,255,255,0.1)', color: 'white', paddingLeft: 44 }}
                                    value={email}
                                    onChange={e => setEmail(e.target.value)}
                                    placeholder="nama@domain.com"
                                    required
                                />
                            </div>
                        </div>

                        <div className="form-group" style={{ marginBottom: 4 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                                <label className="form-label" style={{ color: '#E2E8F0', margin: 0 }}>Kata Sandi</label>
                                <a href="#" style={{ fontSize: 13, color: 'var(--primary)', textDecoration: 'none', fontWeight: 600 }}>Lupa?</a>
                            </div>
                            <div style={{ position: 'relative' }}>
                                <Lock size={18} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#64748B' }} />
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    className="form-input"
                                    style={{ background: 'rgba(15, 23, 42, 0.5)', border: '1px solid rgba(255,255,255,0.1)', color: 'white', paddingLeft: 44, paddingRight: 44 }}
                                    value={password}
                                    onChange={e => setPassword(e.target.value)}
                                    placeholder="••••••••"
                                    required
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    style={{
                                        position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
                                        background: 'none', border: 'none', cursor: 'pointer',
                                        color: '#64748B', display: 'flex'
                                    }}
                                >
                                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>
                        </div>

                        <Button
                            type="submit"
                            variant="primary"
                            size="lg"
                            loading={loading}
                            style={{ width: '100%', height: 52, fontSize: 16 }}
                        >
                            Masuk Portal
                        </Button>
                    </form>

                    <div style={{ textAlign: 'center', marginTop: 32, fontSize: 14, color: '#94A3B8' }}>
                        Belum terdaftar?{' '}
                        <Link to="/daftar" style={{ color: 'white', fontWeight: 700, textDecoration: 'none', borderBottom: '1px solid var(--primary)' }}>
                            Buat Akun Santri
                        </Link>
                    </div>
                </div>

                <div style={{ padding: '20px 40px', background: 'rgba(0,0,0,0.15)', borderTop: '1px solid rgba(255,255,255,0.05)', textAlign: 'center' }}>
                    <Link to="/" style={{ color: '#64748B', fontSize: 13, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <ArrowLeft size={14} /> Kembali ke Beranda
                    </Link>
                </div>
            </div>
        </div>
    );
}
