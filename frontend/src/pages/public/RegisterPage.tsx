import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { authService } from '../../services/authService';
import { ChevronRight, ChevronLeft } from 'lucide-react';

interface FormData {
    nama: string; tanggal_lahir: string; alamat: string; daerah: string;
    desa: string; kelompok: string; wali: string; nomor_whatsapp: string;
    email: string; password: string; confirm_password: string;
}

export function RegisterPage() {
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [error, setError] = useState('');
    const [form, setForm] = useState<FormData>({
        nama: '', tanggal_lahir: '', alamat: '', daerah: '', desa: '', kelompok: '',
        wali: '', nomor_whatsapp: '', email: '', password: '', confirm_password: '',
    });

    const update = (key: keyof FormData) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
        setForm(prev => ({ ...prev, [key]: e.target.value }));

    const handleNext = (e: FormEvent) => {
        e.preventDefault();
        if (!form.nama || !form.tanggal_lahir || !form.alamat || !form.daerah || !form.desa || !form.wali || !form.nomor_whatsapp) {
            setError('Semua field wajib diisi');
            return;
        }
        setError('');
        setStep(2);
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError('');
        if (form.password !== form.confirm_password) { setError('Password tidak sama'); return; }
        if (form.password.length < 8) { setError('Password minimal 8 karakter'); return; }

        setLoading(true);
        try {
            await authService.register({
                nama: form.nama, tanggal_lahir: form.tanggal_lahir, alamat: form.alamat,
                daerah: form.daerah, desa: form.desa, kelompok: form.kelompok || undefined,
                wali: form.wali, email: form.email, password: form.password,
                nomor_whatsapp: form.nomor_whatsapp,
            });
            setSuccess(true);
        } catch (err: unknown) {
            const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
            setError(msg || 'Gagal mendaftar, coba lagi');
        } finally {
            setLoading(false);
        }
    };

    if (success) {
        return (
            <div style={{
                minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: 'linear-gradient(135deg, var(--secondary), var(--primary-dark))',
                padding: 24,
            }}>
                <div style={{
                    background: 'white', borderRadius: 24, padding: 48, textAlign: 'center',
                    maxWidth: 440, boxShadow: '0 25px 50px rgba(0,0,0,0.2)',
                }}>
                    <div style={{ fontSize: 64, marginBottom: 20 }}>✅</div>
                    <h2 style={{ fontSize: 24, fontWeight: 800, color: 'var(--primary)', marginBottom: 12 }}>Pendaftaran Berhasil!</h2>
                    <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: 28 }}>
                        Terima kasih telah mendaftar. Akun Anda sedang menunggu validasi dari admin pesantren.
                        Anda akan mendapat konfirmasi melalui WhatsApp atau email.
                    </p>
                    <Link to="/login" className="btn btn-primary btn-md" style={{ width: '100%', justifyContent: 'center' }}>
                        Kembali ke Login
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div style={{
            minHeight: '100vh',
            background: 'linear-gradient(135deg, var(--secondary) 0%, #0D2137 60%, var(--primary-dark) 100%)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: 24,
        }}>
            <div style={{ width: '100%', maxWidth: 540, background: 'white', borderRadius: 24, boxShadow: '0 25px 50px rgba(0,0,0,0.2)', overflow: 'hidden' }}>
                {/* Header */}
                <div style={{
                    background: 'linear-gradient(135deg, var(--primary-dark), var(--primary))',
                    padding: '36px 40px 28px', color: 'white',
                }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                        <Link to="/" style={{ color: 'rgba(255,255,255,0.6)', textDecoration: 'none', fontSize: 13 }}>← Beranda</Link>
                        <Link to="/login" style={{ color: 'rgba(255,255,255,0.6)', textDecoration: 'none', fontSize: 13 }}>Login →</Link>
                    </div>
                    <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                        <img src="/LOGO.png" alt="Logo" style={{ width: 44, height: 44, objectFit: 'contain', background: 'white', borderRadius: 8, padding: 4 }} />
                        <div>
                            <h1 style={{ fontSize: 22, fontWeight: 800 }}>Pendaftaran Santri</h1>
                            <p style={{ color: 'rgba(255,255,255,0.65)', fontSize: 13, marginTop: 2 }}>Pondok Pesantren Burhan Albana</p>
                        </div>
                    </div>
                    {/* Steps */}
                    <div style={{ display: 'flex', gap: 8, marginTop: 20 }}>
                        {[1, 2].map(s => (
                            <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                <div style={{
                                    width: 28, height: 28, borderRadius: '50%',
                                    background: s <= step ? 'white' : 'rgba(255,255,255,0.2)',
                                    color: s <= step ? 'var(--primary)' : 'rgba(255,255,255,0.5)',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    fontSize: 12, fontWeight: 700,
                                }}>
                                    {s}
                                </div>
                                <span style={{ fontSize: 12, color: s === step ? 'white' : 'rgba(255,255,255,0.5)' }}>
                                    {s === 1 ? 'Data Pribadi' : 'Data Akun'}
                                </span>
                                {s < 2 && <ChevronRight size={14} style={{ color: 'rgba(255,255,255,0.3)' }} />}
                            </div>
                        ))}
                    </div>
                </div>

                {/* Form */}
                <div style={{ padding: '32px 40px 40px' }}>
                    {error && (
                        <div style={{
                            background: '#FEE2E2', border: '1px solid #FECACA', borderRadius: 8,
                            padding: '10px 14px', marginBottom: 20, fontSize: 14, color: '#991B1B',
                        }}>
                            ⚠️ {error}
                        </div>
                    )}

                    {step === 1 ? (
                        <form onSubmit={handleNext}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                                <div className="form-group">
                                    <label className="form-label form-required">Nama Lengkap</label>
                                    <input className="form-input" value={form.nama} onChange={update('nama')} required placeholder="Masukkan nama lengkap" />
                                </div>
                                <div className="form-group">
                                    <label className="form-label form-required">Tanggal Lahir</label>
                                    <input type="date" className="form-input" value={form.tanggal_lahir} onChange={update('tanggal_lahir')} required />
                                </div>
                                <div className="form-group">
                                    <label className="form-label form-required">Alamat Lengkap</label>
                                    <input className="form-input" value={form.alamat} onChange={update('alamat')} required placeholder="Jl. ... No. ..." />
                                </div>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                                    <div className="form-group">
                                        <label className="form-label form-required">Daerah</label>
                                        <input className="form-input" value={form.daerah} onChange={update('daerah')} required placeholder="Kab/Kota" />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label form-required">Desa</label>
                                        <input className="form-input" value={form.desa} onChange={update('desa')} required placeholder="Nama desa" />
                                    </div>
                                </div>
                                <div className="form-group">
                                    <label className="form-label form-required">Nama Wali</label>
                                    <input className="form-input" value={form.wali} onChange={update('wali')} required placeholder="Nama ayah/ibu/wali" />
                                </div>
                                <div className="form-group">
                                    <label className="form-label form-required">Nomor WhatsApp</label>
                                    <input type="tel" className="form-input" value={form.nomor_whatsapp} onChange={update('nomor_whatsapp')} required placeholder="08xxx" />
                                </div>
                                <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%', marginTop: 8 }}>
                                    Lanjut <ChevronRight size={16} />
                                </button>
                            </div>
                        </form>
                    ) : (
                        <form onSubmit={handleSubmit}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                                <div className="form-group">
                                    <label className="form-label form-required">Email</label>
                                    <input type="email" className="form-input" value={form.email} onChange={update('email')} required placeholder="email@example.com" />
                                </div>
                                <div className="form-group">
                                    <label className="form-label form-required">Password</label>
                                    <input type="password" className="form-input" value={form.password} onChange={update('password')} required placeholder="Minimal 8 karakter" minLength={8} />
                                </div>
                                <div className="form-group">
                                    <label className="form-label form-required">Konfirmasi Password</label>
                                    <input type="password" className="form-input" value={form.confirm_password} onChange={update('confirm_password')} required placeholder="Ulangi password" />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Kelompok (opsional)</label>
                                    <input className="form-input" value={form.kelompok} onChange={update('kelompok')} placeholder="Akan ditentukan admin" />
                                </div>
                                <div style={{ display: 'flex', gap: 12 }}>
                                    <button type="button" className="btn btn-ghost btn-md" onClick={() => setStep(1)}>
                                        <ChevronLeft size={16} /> Kembali
                                    </button>
                                    <button type="submit" className="btn btn-primary btn-lg" disabled={loading} style={{ flex: 1 }}>
                                        {loading ? <span className="spinner" /> : '✅ Daftar Sekarang'}
                                    </button>
                                </div>
                            </div>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
}
