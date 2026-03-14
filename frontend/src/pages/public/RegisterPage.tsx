import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { authService } from '../../services/authService';
import { ChevronRight, ChevronLeft, User, MapPin, Phone, Mail, Lock, CheckCircle2 } from 'lucide-react';

interface FormData {
    nama: string; tanggal_lahir: string; alamat: string;
    daerah: string; desa: string; kelompok: string;
    wali: string; no_hp_santri: string; no_hp_wali: string;
    email: string; password: string; confirm_password: string;
}

export function RegisterPage() {
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [error, setError] = useState('');
    const [form, setForm] = useState<FormData>({
        nama: '', tanggal_lahir: '', alamat: '',
        daerah: '', desa: '', kelompok: '',
        wali: '', no_hp_santri: '', no_hp_wali: '',
        email: '', password: '', confirm_password: '',
    });

    const update = (key: keyof FormData) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
        setForm(prev => ({ ...prev, [key]: e.target.value }));

    const handleNext = (e: FormEvent) => {
        e.preventDefault();
        if (!form.nama || !form.tanggal_lahir || !form.alamat || !form.daerah || !form.desa || !form.kelompok || !form.wali || !form.no_hp_wali || !form.no_hp_santri) {
            setError('Semua field data pribadi wajib diisi');
            return;
        }
        setError('');
        setStep(2);
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError('');
        if (form.password !== form.confirm_password) { setError('Konfirmasi password tidak cocok'); return; }
        if (form.password.length < 8) { setError('Password minimal 8 karakter'); return; }

        setLoading(true);
        try {
            await authService.register({
                nama: form.nama,
                tanggal_lahir: form.tanggal_lahir,
                alamat: form.alamat,
                daerah: form.daerah,
                desa: form.desa,
                kelompok: form.kelompok,
                wali: form.wali,
                no_hp_santri: form.no_hp_santri,
                no_hp_wali: form.no_hp_wali,
                email: form.email,
                password: form.password,
            });
            setSuccess(true);
        } catch (err: unknown) {
            const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
            setError(msg || 'Gagal mendaftar, silakan periksa kembali data Anda');
        } finally {
            setLoading(false);
        }
    };

    if (success) {
        return (
            <div style={{
                minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: '#f8fafc', padding: 24,
            }}>
                <div style={{
                    background: 'white', borderRadius: 32, padding: 48, textAlign: 'center',
                    maxWidth: 480, boxShadow: '0 20px 40px rgba(0,0,0,0.05)',
                    border: '1px solid #e2e8f0'
                }}>
                    <div style={{
                        width: 80, height: 80, background: '#f0fdf4', color: '#16a34a',
                        borderRadius: 40, display: 'flex', alignItems: 'center', justifyContent: 'center',
                        margin: '0 auto 24px', fontSize: 32
                    }}>
                        <CheckCircle2 size={40} />
                    </div>
                    <h2 style={{ fontSize: 26, fontWeight: 900, color: '#1e293b', marginBottom: 16 }}>Pendaftaran Berhasil!</h2>
                    <p style={{ color: '#64748b', lineHeight: 1.8, marginBottom: 32 }}>
                        Data Anda telah kami terima dan sedang dalam antrean **validasi admin**.
                        Pemberitahuan resmi akan dikirimkan melalui WhatsApp atau email yang Anda daftarkan.
                    </p>
                    <Link to="/login" className="btn btn-primary" style={{ width: '100%', padding: '14px', borderRadius: 14, fontWeight: 800 }}>
                        Masuk ke Portal
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div style={{
            minHeight: '100vh',
            background: 'linear-gradient(135deg, #f0fdf4 0%, #ffffff 50%, #f1f5f9 100%)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: '40px 24px',
        }}>
            <div style={{ width: '100%', maxWidth: 580, background: 'white', borderRadius: 32, boxShadow: '0 25px 50px rgba(0,0,0,0.06)', overflow: 'hidden', border: '1px solid #e2e8f0' }}>
                {/* Header Section */}
                <div style={{
                    padding: '40px 40px 32px', borderBottom: '1px solid #f1f5f9',
                    background: 'linear-gradient(to right, #ffffff, #f8fafc)'
                }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
                        <Link to="/" style={{ color: '#64748b', textDecoration: 'none', fontSize: 13, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                            <ChevronLeft size={16} /> Beranda
                        </Link>
                        <Link to="/login" style={{ color: 'var(--primary)', textDecoration: 'none', fontSize: 13, fontWeight: 800 }}>
                            Sudah punya akun? Login
                        </Link>
                    </div>

                    <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
                        <div style={{ padding: 10, background: '#f0fdf4', borderRadius: 16 }}>
                            <img src="/LOGO.png" alt="Logo" style={{ width: 44, height: 44, objectFit: 'contain' }} />
                        </div>
                        <div>
                            <h1 style={{ fontSize: 24, fontWeight: 900, color: '#1e293b', letterSpacing: '-0.5px' }}>Pendaftaran Santri</h1>
                            <p style={{ color: '#64748b', fontSize: 13, fontWeight: 500 }}>Sistem Management IBS Burhan Albana</p>
                        </div>
                    </div>

                    {/* Stepper Progress */}
                    <div style={{ display: 'flex', gap: 12, marginTop: 32 }}>
                        {[1, 2].map(s => (
                            <div key={s} style={{
                                flex: 1, height: 6, borderRadius: 3,
                                background: s === step ? 'var(--primary)' : s < step ? '#16a34a' : '#e2e8f0',
                                transition: 'all 0.4s ease'
                            }} />
                        ))}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10 }}>
                        <span style={{ fontSize: 11, fontWeight: 900, color: step === 1 ? 'var(--primary)' : '#64748b', letterSpacing: '1px' }}>DATA PRIBADI</span>
                        <span style={{ fontSize: 11, fontWeight: 900, color: step === 2 ? 'var(--primary)' : '#64748b', letterSpacing: '1px' }}>AKSES AKUN</span>
                    </div>
                </div>

                {/* Form Content */}
                <div style={{ padding: '40px' }}>
                    {error && (
                        <div style={{
                            background: '#fef2f2', border: '1px solid #fee2e2', borderRadius: 16,
                            padding: '14px 18px', marginBottom: 24, fontSize: 14, color: '#991B1B',
                            fontWeight: 600, display: 'flex', gap: 10, alignItems: 'center'
                        }}>
                            <span>⚠️</span> {error}
                        </div>
                    )}

                    {step === 1 ? (
                        <form onSubmit={handleNext}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                                <div className="form-group">
                                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 800, color: '#475569', marginBottom: 8 }}>
                                        <User size={14} color="var(--primary)" /> NAMA LENGKAP
                                    </label>
                                    <input className="form-input" style={{ borderRadius: 14, padding: '14px 18px' }} value={form.nama} onChange={update('nama')} required placeholder="Sesuai Akta Kelahiran/KTP" />
                                </div>

                                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                                    <div className="form-group" style={{ flex: 1 }}>
                                        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 800, color: '#475569', marginBottom: 8 }}>
                                            TANGGAL LAHIR
                                        </label>
                                        <input type="date" className="form-input" style={{ borderRadius: 14, padding: '14px 18px', width: '100%' }} value={form.tanggal_lahir} onChange={update('tanggal_lahir')} required />
                                    </div>
                                    <div className="form-group" style={{ flex: 1 }}>
                                        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 800, color: '#475569', marginBottom: 8 }}>
                                            NAMA WALI
                                        </label>
                                        <input className="form-input" style={{ borderRadius: 14, padding: '14px 18px', width: '100%' }} value={form.wali} onChange={update('wali')} required placeholder="Ayah / Ibu / Wali" />
                                    </div>
                                </div>

                                <div className="form-group">
                                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 800, color: '#475569', marginBottom: 8 }}>
                                        <MapPin size={14} color="var(--primary)" /> ALAMAT TINGGAL
                                    </label>
                                    <textarea className="form-input" style={{ borderRadius: 14, padding: '14px 18px', minHeight: 80, width: '100%' }} value={form.alamat} onChange={update('alamat')} required placeholder="Dusun, RT/RW, Desa..." />
                                </div>

                                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                                    <div className="form-group">
                                        <label style={{ fontSize: 11, fontWeight: 900, color: '#64748b', marginBottom: 8, display: 'block' }}>DAERAH SAMBUNG</label>
                                        <input className="form-input" style={{ borderRadius: 12, padding: '12px 14px', width: '100%' }} value={form.daerah} onChange={update('daerah')} required placeholder="Daerah" />
                                    </div>
                                    <div className="form-group">
                                        <label style={{ fontSize: 11, fontWeight: 900, color: '#64748b', marginBottom: 8, display: 'block' }}>DESA SAMBUNG</label>
                                        <input className="form-input" style={{ borderRadius: 12, padding: '12px 14px', width: '100%' }} value={form.desa} onChange={update('desa')} required placeholder="Desa" />
                                    </div>
                                    <div className="form-group">
                                        <label style={{ fontSize: 11, fontWeight: 900, color: '#64748b', marginBottom: 8, display: 'block' }}>KELOMPOK SAMBUNG</label>
                                        <input className="form-input" style={{ borderRadius: 12, padding: '12px 14px', width: '100%' }} value={form.kelompok} onChange={update('kelompok')} required placeholder="Kelompok" />
                                    </div>
                                </div>

                                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                                    <div className="form-group">
                                        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 800, color: '#475569', marginBottom: 8 }}>
                                            <Phone size={14} color="var(--primary)" /> NO. WHATSAPP WALI
                                        </label>
                                        <input type="tel" className="form-input" style={{ borderRadius: 14, padding: '14px 18px', width: '100%' }} value={form.no_hp_wali} onChange={update('no_hp_wali')} required placeholder="Contoh: 0812..." />
                                    </div>
                                    <div className="form-group">
                                        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 800, color: '#475569', marginBottom: 8 }}>
                                            <Phone size={14} color="var(--primary)" /> NO. WHATSAPP SANTRI
                                        </label>
                                        <input type="tel" className="form-input" style={{ borderRadius: 14, padding: '14px 18px', width: '100%' }} value={form.no_hp_santri} onChange={update('no_hp_santri')} required placeholder="Contoh: 0812..." />
                                    </div>
                                </div>

                                <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: 8, padding: 16, borderRadius: 16, fontWeight: 900, fontSize: 16 }}>
                                    Lanjut Langkah Terakhir <ChevronRight size={20} style={{ marginLeft: 8 }} />
                                </button>
                            </div>
                        </form>
                    ) : (
                        <form onSubmit={handleSubmit}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                                <div className="form-group">
                                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 800, color: '#475569', marginBottom: 8 }}>
                                        <Mail size={14} color="var(--primary)" /> EMAIL AKTIF
                                    </label>
                                    <input type="email" className="form-input" style={{ borderRadius: 14, padding: '14px 18px' }} value={form.email} onChange={update('email')} required placeholder="email@contoh.com" />
                                </div>

                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                                    <div className="form-group">
                                        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 800, color: '#475569', marginBottom: 8 }}>
                                            <Lock size={14} color="var(--primary)" /> PASSWORD
                                        </label>
                                        <input type="password" className="form-input" style={{ borderRadius: 14, padding: '14px 18px' }} value={form.password} onChange={update('password')} required placeholder="Min. 8 karakter" minLength={8} />
                                    </div>
                                    <div className="form-group">
                                        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 800, color: '#475569', marginBottom: 8 }}>
                                            KONFIRMASI
                                        </label>
                                        <input type="password" className="form-input" style={{ borderRadius: 14, padding: '14px 18px' }} value={form.confirm_password} onChange={update('confirm_password')} required placeholder="Ulangi password" />
                                    </div>
                                </div>

                                <div style={{
                                    padding: '20px', background: '#f8fafc', borderRadius: 20,
                                    border: '1px dashed #e2e8f0', fontSize: 12, color: '#64748b', lineHeight: 1.6
                                }}>
                                    <p style={{ fontWeight: 800, color: '#475569', marginBottom: 4 }}>Informasi Keamanan:</p>
                                    Data akun ini akan digunakan untuk login ke portal santri. Simpan email dan password Anda dengan aman. Pendaftaran Anda memerlukan pengecekan manual oleh Admin sebelum dapat digunakan.
                                </div>

                                <div style={{ display: 'flex', gap: 14 }}>
                                    <button type="button" className="btn btn-ghost" onClick={() => setStep(1)} style={{ padding: '0 24px', borderRadius: 16 }}>
                                        <ChevronLeft size={18} />
                                    </button>
                                    <button type="submit" className="btn btn-primary" disabled={loading} style={{ flex: 1, padding: 16, borderRadius: 16, fontWeight: 900, fontSize: 16 }}>
                                        {loading ? <span className="spinner" /> : '🚀 Selesaikan Pendaftaran'}
                                    </button>
                                </div>
                            </div>
                        </form>
                    )}
                </div>
            </div>

            <style>{`
                @keyframes fadeIn {
                    from { opacity: 0; transform: translateY(10px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .form-group { animation: fadeIn 0.4s ease-out; }
            `}</style>
        </div>
    );
}
