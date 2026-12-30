import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { authService } from '../../services/authService';
import apiClient from '../../services/api';
import { resolveMediaUrl } from '../../utils/media';
import { ChevronRight, ChevronLeft, Phone, Mail, Lock, CheckCircle2, GraduationCap, Upload, ExternalLink } from 'lucide-react';

interface FormData {
    nama: string; nama_panggilan: string; jenis_kelamin: string;
    tempat_lahir: string; tanggal_lahir: string;
    nomor_identitas: string; kartu_keluarga: string;
    daerah: string; desa: string; kelompok: string;
    alamat: string; rt: string; rw: string; kode_pos: string;
    status_pelajar: string; jenjang_pendidikan: string; nama_instansi_pendidikan: string; jurusan_pendidikan: string;
    ukuran_baju: string; ukuran_songkok: string;
    ayah_nama: string; ayah_hp: string; ibu_nama: string; ibu_hp: string;
    wali: string; no_hp_santri: string; no_hp_wali: string;
    foto_url: string; berkas_ktp_url: string; berkas_kk_url: string;
    email: string; password: string; confirm_password: string;
}

const STEP_LABELS = ['Identitas & Sambung', 'Pendidikan & Keluarga', 'Foto & Berkas', 'Akun Portal'];

export function RegisterPage() {
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const [uploadingKey, setUploadingKey] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);
    const [error, setError] = useState('');
    const [form, setForm] = useState<FormData>({
        nama: '', nama_panggilan: '', jenis_kelamin: 'laki-laki',
        tempat_lahir: '', tanggal_lahir: '',
        nomor_identitas: '', kartu_keluarga: '',
        daerah: '', desa: '', kelompok: '',
        alamat: '', rt: '', rw: '', kode_pos: '',
        status_pelajar: 'pelajar', jenjang_pendidikan: '', nama_instansi_pendidikan: '', jurusan_pendidikan: '',
        ukuran_baju: '', ukuran_songkok: '',
        ayah_nama: '', ayah_hp: '', ibu_nama: '', ibu_hp: '',
        wali: '', no_hp_santri: '', no_hp_wali: '',
        foto_url: '', berkas_ktp_url: '', berkas_kk_url: '',
        email: '', password: '', confirm_password: '',
    });

    const update = (key: keyof FormData) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
        setForm(prev => ({ ...prev, [key]: e.target.value }));

    const handleUploadPublic = async (key: 'foto_url' | 'berkas_ktp_url' | 'berkas_kk_url', file?: File) => {
        if (!file) return;
        setError('');
        setUploadingKey(key);
        try {
            const fd = new FormData();
            fd.append('file', file);
            const res = await apiClient.post('/api/upload/public', fd, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            const url = res.data?.data?.url;
            if (url) setForm(prev => ({ ...prev, [key]: url }));
        } catch (err: unknown) {
            const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
            setError(msg || 'Gagal mengunggah berkas (maks 5 MB)');
        } finally {
            setUploadingKey(null);
        }
    };

    const handleNext = (e: FormEvent) => {
        e.preventDefault();
        setError('');
        if (step === 1) {
            if (!form.nama || !form.tanggal_lahir || !form.alamat || !form.daerah || !form.desa || !form.kelompok) {
                setError('Nama, tanggal lahir, alamat, daerah, desa, dan kelompok wajib diisi');
                return;
            }
            setStep(2);
            return;
        }
        if (step === 2) {
            if (!form.wali || !form.no_hp_wali || !form.no_hp_santri) {
                setError('Nama wali, no. HP santri, dan no. HP wali wajib diisi');
                return;
            }
            setStep(3);
            return;
        }
        if (step === 3) {
            setStep(4);
        }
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
                profil_lengkap: {
                    nama_panggilan: form.nama_panggilan || undefined,
                    jenis_kelamin: form.jenis_kelamin,
                    jenis_identitas: 'nik',
                    nomor_identitas: form.nomor_identitas || undefined,
                    kartu_keluarga: form.kartu_keluarga || undefined,
                    tempat_lahir: form.tempat_lahir || undefined,
                    rt: form.rt || undefined,
                    rw: form.rw || undefined,
                    kode_pos: form.kode_pos || undefined,
                    status_pelajar: form.status_pelajar || undefined,
                    jenjang_pendidikan: form.jenjang_pendidikan || undefined,
                    nama_instansi_pendidikan: form.nama_instansi_pendidikan || undefined,
                    jurusan_pendidikan: form.jurusan_pendidikan || undefined,
                    ukuran_baju: form.ukuran_baju || undefined,
                    ukuran_songkok: form.ukuran_songkok || undefined,
                    ayah_nama: form.ayah_nama || undefined,
                    ayah_hp: form.ayah_hp || undefined,
                    ibu_nama: form.ibu_nama || undefined,
                    ibu_hp: form.ibu_hp || undefined,
                    foto_url: form.foto_url || undefined,
                    berkas_ktp_url: form.berkas_ktp_url || undefined,
                    berkas_kk_url: form.berkas_kk_url || undefined,
                }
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
                background: 'var(--background)', padding: 24, fontFamily: 'var(--font-body)'
            }}>
                <div style={{
                    background: 'var(--surface)', borderRadius: 24, padding: 48, textAlign: 'center',
                    maxWidth: 480, boxShadow: 'var(--shadow-lg)',
                    border: '1px solid var(--border)'
                }}>
                    <div style={{
                        width: 80, height: 80, background: 'var(--primary-glow)', color: 'var(--primary)',
                        borderRadius: 40, display: 'flex', alignItems: 'center', justifyContent: 'center',
                        margin: '0 auto 24px', fontSize: 32
                    }}>
                        <CheckCircle2 size={40} />
                    </div>
                    <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 16 }}>Pendaftaran Berhasil</h2>
                    <p style={{ color: 'var(--text-secondary)', lineHeight: 1.8, marginBottom: 32 }}>
                        Data lengkap Anda telah kami terima dan sedang dalam antrean <strong>validasi admin</strong>.
                        Pemberitahuan resmi akan dikirimkan melalui WhatsApp atau email yang Anda daftarkan.
                    </p>
                    <Link to="/login" className="btn btn-primary" style={{ width: '100%', padding: '14px', borderRadius: 12, fontWeight: 700 }}>
                        Masuk ke Portal
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div style={{
            minHeight: '100vh',
            background: 'radial-gradient(circle at 80% 15%, rgba(180, 123, 43, 0.08), transparent 40%), var(--background)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: '32px 16px',
            fontFamily: 'var(--font-body)'
        }}>
            <div style={{ width: '100%', maxWidth: 640, background: 'var(--surface)', borderRadius: 24, boxShadow: 'var(--shadow-lg)', overflow: 'hidden', border: '1px solid var(--border)' }}>
                {/* Header Section */}
                <div style={{
                    padding: '28px 28px 22px', borderBottom: '1px solid var(--border)',
                    background: 'var(--surface-hover)'
                }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
                        <Link to="/beranda" style={{ color: 'var(--text-secondary)', textDecoration: 'none', fontSize: 13, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                            <ChevronLeft size={16} /> Beranda
                        </Link>
                        <Link to="/login" style={{ color: 'var(--primary)', textDecoration: 'none', fontSize: 13, fontWeight: 700 }}>
                            Sudah punya akun? Login
                        </Link>
                    </div>

                    <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                        <div style={{ padding: 10, background: 'var(--primary-glow)', borderRadius: 14 }}>
                            <img src="/LOGO.png" alt="Logo" style={{ width: 42, height: 42, objectFit: 'contain' }} />
                        </div>
                        <div>
                            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.02em', margin: 0 }}>Pendaftaran Santri</h1>
                            <p style={{ color: 'var(--text-secondary)', fontSize: 13, fontWeight: 500, margin: '2px 0 0' }}>
                                Langkah {step} dari 4 · {STEP_LABELS[step - 1]}
                            </p>
                        </div>
                    </div>

                    {/* Stepper Progress */}
                    <div style={{ display: 'flex', gap: 8, marginTop: 20 }}>
                        {[1, 2, 3, 4].map(s => (
                            <div key={s} style={{
                                flex: 1, height: 6, borderRadius: 3,
                                background: s <= step ? 'var(--primary)' : 'var(--border)',
                                transition: 'background-color 0.3s ease'
                            }} />
                        ))}
                    </div>
                </div>

                {/* Form Section */}
                <div style={{ padding: '28px' }}>
                    {error && (
                        <div style={{
                            padding: '12px 16px', background: '#FEF2F2', border: '1px solid #FECACA',
                            color: '#B91C1C', borderRadius: 12, fontSize: 13.5, fontWeight: 600, marginBottom: 20
                        }}>
                            {error}
                        </div>
                    )}

                    {step < 4 ? (
                        <form onSubmit={handleNext} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                            {step === 1 && (
                                <>
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
                                        <div>
                                            <label className="form-label">Nama Lengkap *</label>
                                            <input className="form-input" placeholder="Sesuai KTP/KK" value={form.nama} onChange={update('nama')} required />
                                        </div>
                                        <div>
                                            <label className="form-label">Nama Panggilan</label>
                                            <input className="form-input" placeholder="Nama sehari-hari" value={form.nama_panggilan} onChange={update('nama_panggilan')} />
                                        </div>
                                    </div>

                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 14 }}>
                                        <div>
                                            <label className="form-label">Jenis Kelamin</label>
                                            <select className="form-input" value={form.jenis_kelamin} onChange={update('jenis_kelamin')}>
                                                <option value="laki-laki">Laki-laki</option>
                                                <option value="perempuan">Perempuan</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className="form-label">Tempat Lahir</label>
                                            <input className="form-input" placeholder="Kota lahir" value={form.tempat_lahir} onChange={update('tempat_lahir')} />
                                        </div>
                                        <div>
                                            <label className="form-label">Tanggal Lahir *</label>
                                            <input className="form-input" type="date" value={form.tanggal_lahir} onChange={update('tanggal_lahir')} required />
                                        </div>
                                    </div>

                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
                                        <div>
                                            <label className="form-label">NIK</label>
                                            <input className="form-input" placeholder="16 digit NIK" value={form.nomor_identitas} onChange={update('nomor_identitas')} />
                                        </div>
                                        <div>
                                            <label className="form-label">No. Kartu Keluarga (KK)</label>
                                            <input className="form-input" placeholder="16 digit No. KK" value={form.kartu_keluarga} onChange={update('kartu_keluarga')} />
                                        </div>
                                    </div>

                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 14 }}>
                                        <div>
                                            <label className="form-label">Daerah Sambung *</label>
                                            <input className="form-input" placeholder="Bandar Lampung" value={form.daerah} onChange={update('daerah')} required />
                                        </div>
                                        <div>
                                            <label className="form-label">Desa *</label>
                                            <input className="form-input" placeholder="Nama desa" value={form.desa} onChange={update('desa')} required />
                                        </div>
                                        <div>
                                            <label className="form-label">Kelompok *</label>
                                            <input className="form-input" placeholder="Nama kelompok" value={form.kelompok} onChange={update('kelompok')} required />
                                        </div>
                                    </div>

                                    <div>
                                        <label className="form-label">Alamat Lengkap *</label>
                                        <textarea className="form-input" rows={2} placeholder="Jalan, Dusun, Kecamatan, Kabupaten" value={form.alamat} onChange={update('alamat')} required />
                                    </div>

                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 12 }}>
                                        <div>
                                            <label className="form-label">RT</label>
                                            <input className="form-input" placeholder="001" value={form.rt} onChange={update('rt')} />
                                        </div>
                                        <div>
                                            <label className="form-label">RW</label>
                                            <input className="form-input" placeholder="002" value={form.rw} onChange={update('rw')} />
                                        </div>
                                        <div>
                                            <label className="form-label">Kode Pos</label>
                                            <input className="form-input" placeholder="34111" value={form.kode_pos} onChange={update('kode_pos')} />
                                        </div>
                                    </div>
                                </>
                            )}

                            {step === 2 && (
                                <>
                                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                                        <GraduationCap size={16} /> Pendidikan &amp; Ukuran Perlengkapan
                                    </div>
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14 }}>
                                        <div>
                                            <label className="form-label">Status Pelajar</label>
                                            <select className="form-input" value={form.status_pelajar} onChange={update('status_pelajar')}>
                                                <option value="pelajar">Masih Pelajar / Mahasiswa</option>
                                                <option value="lulus">Sudah Lulus</option>
                                                <option value="tidak">Tidak Sekolah</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className="form-label">Jenjang Terakhir</label>
                                            <input className="form-input" placeholder="SMA / SMK / S1" value={form.jenjang_pendidikan} onChange={update('jenjang_pendidikan')} />
                                        </div>
                                    </div>
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
                                        <div>
                                            <label className="form-label">Asal Sekolah / Kampus</label>
                                            <input className="form-input" value={form.nama_instansi_pendidikan} onChange={update('nama_instansi_pendidikan')} />
                                        </div>
                                        <div>
                                            <label className="form-label">Jurusan</label>
                                            <input className="form-input" value={form.jurusan_pendidikan} onChange={update('jurusan_pendidikan')} />
                                        </div>
                                    </div>
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 14 }}>
                                        <div>
                                            <label className="form-label">Ukuran Baju</label>
                                            <input className="form-input" placeholder="S / M / L / XL" value={form.ukuran_baju} onChange={update('ukuran_baju')} />
                                        </div>
                                        <div>
                                            <label className="form-label">Ukuran Songkok</label>
                                            <input className="form-input" placeholder="6 / 7 / 8" value={form.ukuran_songkok} onChange={update('ukuran_songkok')} />
                                        </div>
                                    </div>

                                    <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: 12, fontSize: 13, fontWeight: 700, color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                                        <Phone size={16} /> Keluarga &amp; Kontak Wali
                                    </div>
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
                                        <div>
                                            <label className="form-label">Nama Ayah</label>
                                            <input className="form-input" value={form.ayah_nama} onChange={update('ayah_nama')} />
                                        </div>
                                        <div>
                                            <label className="form-label">No. HP Ayah</label>
                                            <input className="form-input" placeholder="08..." value={form.ayah_hp} onChange={update('ayah_hp')} />
                                        </div>
                                    </div>
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
                                        <div>
                                            <label className="form-label">Nama Ibu</label>
                                            <input className="form-input" value={form.ibu_nama} onChange={update('ibu_nama')} />
                                        </div>
                                        <div>
                                            <label className="form-label">No. HP Ibu</label>
                                            <input className="form-input" placeholder="08..." value={form.ibu_hp} onChange={update('ibu_hp')} />
                                        </div>
                                    </div>
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 14 }}>
                                        <div>
                                            <label className="form-label">Nama Wali *</label>
                                            <input className="form-input" placeholder="Nama penanggung jawab" value={form.wali} onChange={update('wali')} required />
                                        </div>
                                        <div>
                                            <label className="form-label">WA Santri *</label>
                                            <input className="form-input" placeholder="08..." value={form.no_hp_santri} onChange={update('no_hp_santri')} required />
                                        </div>
                                        <div>
                                            <label className="form-label">WA Wali *</label>
                                            <input className="form-input" placeholder="08..." value={form.no_hp_wali} onChange={update('no_hp_wali')} required />
                                        </div>
                                    </div>
                                </>
                            )}

                            {step === 3 && (
                                <>
                                    <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                                        Unggah pas foto dan scan berkas pendukung (opsional, maksimal 5 MB per file, tersimpan aman di Cloudflare R2).
                                    </div>
                                    {([
                                        { key: 'foto_url', label: 'Pas Foto Santri', accept: 'image/*' },
                                        { key: 'berkas_ktp_url', label: 'Scan KTP / Kartu Pelajar', accept: 'image/*,.pdf' },
                                        { key: 'berkas_kk_url', label: 'Scan Kartu Keluarga (KK)', accept: 'image/*,.pdf' }
                                    ] as const).map(item => {
                                        const currentUrl = resolveMediaUrl(form[item.key]);
                                        const isUp = uploadingKey === item.key;
                                        return (
                                            <div key={item.key} style={{
                                                padding: '12px 14px',
                                                borderRadius: 12,
                                                background: 'var(--surface-hover)',
                                                border: '1px solid var(--border-light)',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'space-between',
                                                flexWrap: 'wrap',
                                                gap: 10
                                            }}>
                                                <div>
                                                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>{item.label}</div>
                                                    <div style={{ fontSize: 12, color: currentUrl ? 'var(--primary)' : 'var(--text-muted)' }}>
                                                        {isUp ? 'Mengunggah ke R2...' : currentUrl ? 'Berhasil diunggah' : 'Belum diunggah'}
                                                    </div>
                                                </div>
                                                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                                                    {currentUrl && (
                                                        <a href={currentUrl} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm" style={{ height: 36, padding: '0 10px', border: '1px solid var(--border)', borderRadius: 8 }}>
                                                            <ExternalLink size={13} /> Lihat
                                                        </a>
                                                    )}
                                                    <label className="btn btn-secondary btn-sm" style={{ height: 36, padding: '0 12px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                                                        <Upload size={14} /> {currentUrl ? 'Ganti' : 'Pilih File'}
                                                        <input
                                                            type="file"
                                                            accept={item.accept}
                                                            style={{ display: 'none' }}
                                                            disabled={!!uploadingKey}
                                                            onChange={(e) => {
                                                                const f = e.target.files?.[0];
                                                                if (f) handleUploadPublic(item.key, f);
                                                                e.target.value = '';
                                                            }}
                                                        />
                                                    </label>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </>
                            )}

                            <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
                                {step > 1 && (
                                    <button type="button" className="btn btn-ghost" onClick={() => setStep(step - 1)} style={{ flex: 1, padding: '14px', borderRadius: 12, fontWeight: 700 }}>
                                        <ChevronLeft size={18} /> Kembali
                                    </button>
                                )}
                                <button type="submit" className="btn btn-primary" disabled={!!uploadingKey} style={{ flex: 2, padding: '14px', borderRadius: 12, fontWeight: 700 }}>
                                    Lanjut ke Langkah {step + 1} <ChevronRight size={18} />
                                </button>
                            </div>
                        </form>
                    ) : (
                        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                            <div>
                                <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                    <Mail size={14} style={{ color: 'var(--primary)' }} /> Email Aktif *
                                </label>
                                <input className="form-input" type="email" placeholder="email@contoh.com" value={form.email} onChange={update('email')} required />
                            </div>
                            <div>
                                <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                    <Lock size={14} style={{ color: 'var(--primary)' }} /> Password *
                                </label>
                                <input className="form-input" type="password" placeholder="Minimal 8 karakter" value={form.password} onChange={update('password')} required minLength={8} />
                            </div>
                            <div>
                                <label className="form-label">Konfirmasi Password *</label>
                                <input className="form-input" type="password" placeholder="Ulangi password" value={form.confirm_password} onChange={update('confirm_password')} required />
                            </div>

                            <div style={{ display: 'flex', gap: 12, marginTop: 12 }}>
                                <button type="button" className="btn btn-ghost" onClick={() => setStep(3)} style={{ flex: 1, padding: '14px', borderRadius: 12, fontWeight: 700 }}>
                                    <ChevronLeft size={18} /> Kembali
                                </button>
                                <button type="submit" className="btn btn-primary" disabled={loading} style={{ flex: 2, padding: '14px', borderRadius: 12, fontWeight: 700 }}>
                                    {loading ? 'Mendaftarkan...' : 'Selesaikan Pendaftaran'}
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
}
