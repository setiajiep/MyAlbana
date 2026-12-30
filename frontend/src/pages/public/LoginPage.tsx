import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Eye, EyeOff, Lock, Mail, ShieldCheck, ArrowLeft, LogIn, Smartphone } from 'lucide-react';

const ANDROID_APK_URL = 'https://github.com/setiajiep/MyAlbana/releases/download/android-v2.0.5/MyAlbana-v2.0.5.apk';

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
        } catch (err: unknown) {
            const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
            setError(msg || 'Email atau password salah. Silakan periksa kembali.');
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
                {/* Visual Top Bar */}
                <div style={{ height: 6, background: 'linear-gradient(90deg, var(--primary), var(--accent-gold))' }} />

                <div style={{ padding: '44px 36px' }}>
                    {/* Header */}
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
                        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8, letterSpacing: '-0.02em' }}>
                            Selamat Datang
                        </h1>
                        <p style={{ color: 'var(--text-secondary)', fontSize: 14, fontWeight: 500 }}>
                            Masuk ke Portal Manajemen MyAlbana
                        </p>
                    </div>

                    {error && (
                        <div style={{
                            background: '#fef2f2', border: '1px solid #fee2e2',
                            borderRadius: 12, padding: '12px 16px', marginBottom: 24,
                            fontSize: 14, color: '#991b1b', display: 'flex', gap: 10, alignItems: 'center'
                        }}>
                            <ShieldCheck size={18} />
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            <label style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)', marginLeft: 4 }}>Alamat Email</label>
                            <div style={{ position: 'relative' }}>
                                <Mail size={18} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                                <input
                                    type="email"
                                    className="form-input"
                                    style={{ paddingLeft: 44, height: 48, borderRadius: 12, border: '1px solid var(--border)', background: 'var(--background)' }}
                                    value={email}
                                    onChange={e => setEmail(e.target.value)}
                                    placeholder="nama@email.com"
                                    required
                                />
                            </div>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <label style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)', marginLeft: 4 }}>Kata Sandi</label>
                                <Link to="/forgot-password" style={{ fontSize: 12, color: 'var(--primary)', textDecoration: 'none', fontWeight: 600 }}>Lupa Password?</Link>
                            </div>
                            <div style={{ position: 'relative' }}>
                                <Lock size={18} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    className="form-input"
                                    style={{ paddingLeft: 44, paddingRight: 44, height: 48, borderRadius: 12, border: '1px solid var(--border)', background: 'var(--background)' }}
                                    value={password}
                                    onChange={e => setPassword(e.target.value)}
                                    placeholder="Masukkan kata sandi"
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
                            {loading ? <span className="spinner" /> : (
                                <>
                                    <LogIn size={18} /> Masuk Sekarang
                                </>
                            )}
                        </button>
                    </form>

                    <div style={{ textAlign: 'center', marginTop: 32, fontSize: 14, color: 'var(--text-secondary)' }}>
                        Belum punya akun?{' '}
                        <Link to="/daftar" style={{ color: 'var(--primary)', fontWeight: 700, textDecoration: 'none' }}>
                            Daftar Disini
                        </Link>
                    </div>
                    <div style={{ textAlign: 'center', marginTop: 12, fontSize: 13.5 }}>
                        <Link to="/ortu" style={{ color: 'var(--primary)', fontWeight: 700, textDecoration: 'none' }}>
                            Orang Tua / Wali? Pantau Kehadiran Anak &rarr;
                        </Link>
                    </div>
                </div>

                <div style={{ padding: '16px 28px', background: 'var(--surface-hover)', borderTop: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                    <Link to="/" style={{ color: 'var(--text-muted)', fontSize: 13, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 500, minHeight: 44 }}>
                        <ArrowLeft size={14} /> Kembali ke Beranda
                    </Link>
                    <a
                        href={ANDROID_APK_URL}
                        download="MyAlbana-v2.0.5.apk"
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: 'var(--primary)', fontSize: 13, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, minHeight: 44 }}
                    >
                        <Smartphone size={14} /> Unduh APK Android
                    </a>
                </div>
            </div>
        </div>
    );
}
