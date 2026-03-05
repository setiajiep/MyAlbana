import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { landingService } from '../../services/services';
import type { LandingContent } from '../../types/models';

export function LandingPage() {
    const [contents, setContents] = useState<LandingContent[]>([]);
    const stats = { santri: '120+', guru: '15+', kitab: '25+' };

    useEffect(() => {
        landingService.getAll().then(setContents).catch(() => { });
    }, []);

    const getContent = (key: string) => contents.find(c => c.section_key === key);
    const profil = getContent('profil');
    const visiMisi = getContent('visi_misi');
    const infoPendaftaran = getContent('info_pendaftaran');
    const berita = getContent('berita');

    return (
        <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
            {/* Navbar */}
            <nav style={{
                position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100,
                background: 'rgba(30, 58, 95, 0.95)', backdropFilter: 'blur(12px)',
                borderBottom: '1px solid rgba(255,255,255,0.1)',
            }}>
                <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 68 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span style={{ fontSize: 24 }}>🕌</span>
                        <div>
                            <div style={{ color: 'white', fontWeight: 800, fontSize: 18, fontFamily: 'Inter' }}>MyAlbana</div>
                            <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: 10 }}>Burhan Albana</div>
                        </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
                        <a href="#tentang" style={{ color: 'rgba(255,255,255,0.7)', textDecoration: 'none', fontSize: 14 }}>Tentang</a>
                        <a href="#pendaftaran" style={{ color: 'rgba(255,255,255,0.7)', textDecoration: 'none', fontSize: 14 }}>Pendaftaran</a>
                        <Link to="/login" className="btn btn-ghost btn-sm" style={{ color: 'white', borderColor: 'rgba(255,255,255,0.3)' }}>
                            Login
                        </Link>
                        <Link to="/daftar" className="btn btn-primary btn-sm">Daftar</Link>
                    </div>
                </div>
            </nav>

            {/* Hero */}
            <section className="landing-hero" style={{ paddingTop: 148 }}>
                <div className="container" style={{ position: 'relative', zIndex: 1 }}>
                    <div style={{ maxWidth: 680 }}>
                        <div style={{
                            display: 'inline-flex', alignItems: 'center', gap: 8, padding: '6px 14px',
                            background: 'rgba(245,158,11,0.2)', borderRadius: 20,
                            border: '1px solid rgba(245,158,11,0.3)', marginBottom: 24,
                        }}>
                            <span style={{ color: 'var(--accent)', fontSize: 12, fontWeight: 600 }}>✨ Sistem Informasi Pesantren Digital</span>
                        </div>
                        <h1 style={{ fontSize: 52, fontWeight: 900, color: 'white', lineHeight: 1.1, marginBottom: 20 }}>
                            Pondok Pesantren<br />
                            <span style={{ color: 'var(--accent)' }}>Burhan Albana</span>
                        </h1>
                        <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: 18, lineHeight: 1.7, marginBottom: 36, maxWidth: 520 }}>
                            Membentuk generasi Qurani yang berilmu, berakhlak mulia, dan siap menghadapi tantangan zaman.
                        </p>
                        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                            <Link to="/daftar" className="btn btn-accent btn-lg">
                                📝 Daftar Sekarang
                            </Link>
                            <a href="#tentang" className="btn btn-ghost btn-lg" style={{ color: 'white', borderColor: 'rgba(255,255,255,0.3)' }}>
                                Selengkapnya →
                            </a>
                        </div>
                    </div>

                    {/* Ornamental element */}
                    <div style={{
                        position: 'absolute', right: 0, top: -40,
                        width: 320, height: 320,
                        background: 'radial-gradient(circle, rgba(14,124,97,0.3) 0%, transparent 70%)',
                        borderRadius: '50%',
                    }} />
                </div>
            </section>

            {/* Stats */}
            <section style={{ background: 'white', padding: '0 0 0' }}>
                <div className="container">
                    <div style={{
                        display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 0,
                        background: 'white', borderRadius: '0 0 20px 20px',
                        boxShadow: '0 8px 30px rgba(0,0,0,0.08)',
                        overflow: 'hidden',
                    }}>
                        {[
                            { icon: '👨‍🎓', label: 'Santri Aktif', value: stats.santri, color: 'var(--primary)' },
                            { icon: '👨‍🏫', label: 'Tenaga Guru', value: stats.guru, color: 'var(--secondary)' },
                            { icon: '📚', label: 'Kitab Diajarkan', value: stats.kitab, color: 'var(--accent)' },
                        ].map((s, i) => (
                            <div key={i} style={{
                                padding: '32px 24px', textAlign: 'center',
                                borderRight: i < 2 ? '1px solid var(--border)' : 'none',
                            }}>
                                <div style={{ fontSize: 32, marginBottom: 8 }}>{s.icon}</div>
                                <div style={{ fontSize: 36, fontWeight: 900, color: s.color, fontFamily: 'Inter' }}>{s.value}</div>
                                <div style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 4 }}>{s.label}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Profil */}
            <section id="tentang" style={{ padding: '80px 0', background: 'var(--bg)' }}>
                <div className="container">
                    <div style={{ textAlign: 'center', marginBottom: 48 }}>
                        <div style={{
                            display: 'inline-block', padding: '4px 14px', borderRadius: 20,
                            background: 'var(--primary-light)', color: 'var(--primary)',
                            fontSize: 12, fontWeight: 700, marginBottom: 12,
                        }}>PROFIL PESANTREN</div>
                        <h2 style={{ fontSize: 36, fontWeight: 800 }}>{profil?.title || 'Tentang Kami'}</h2>
                    </div>
                    <div style={{
                        display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 48, alignItems: 'center',
                    }}>
                        <div>
                            <p style={{ color: 'var(--text-secondary)', lineHeight: 1.8, fontSize: 16 }}>
                                {profil?.content || 'Pondok Pesantren Burhan Albana adalah lembaga pendidikan Islam yang berdiri untuk mencetak generasi Qurani.'}
                            </p>
                        </div>
                        <div style={{
                            background: 'linear-gradient(135deg, var(--primary) 0%, var(--primary-dark) 100%)',
                            borderRadius: 20, padding: 40, color: 'white', textAlign: 'center',
                        }}>
                            <div style={{ fontSize: 60, marginBottom: 16 }}>🕌</div>
                            <h3 style={{ fontSize: 22, fontWeight: 700 }}>Burhan Albana</h3>
                            <p style={{ color: 'rgba(255,255,255,0.7)', marginTop: 8 }}>Lembaga Pendidikan Islam</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Visi Misi */}
            <section style={{ padding: '80px 0', background: 'var(--secondary)' }}>
                <div className="container">
                    <div style={{ textAlign: 'center', marginBottom: 48 }}>
                        <div style={{
                            display: 'inline-block', padding: '4px 14px', borderRadius: 20,
                            background: 'rgba(245,158,11,0.2)', color: 'var(--accent)',
                            fontSize: 12, fontWeight: 700, marginBottom: 12,
                        }}>VISI & MISI</div>
                        <h2 style={{ fontSize: 36, fontWeight: 800, color: 'white' }}>{visiMisi?.title || 'Visi & Misi'}</h2>
                    </div>
                    <div style={{
                        background: 'rgba(255,255,255,0.07)', borderRadius: 20,
                        padding: '40px', color: 'rgba(255,255,255,0.85)',
                        lineHeight: 1.9, fontSize: 15, whiteSpace: 'pre-line',
                    }}>
                        {visiMisi?.content || 'Menjadi lembaga pendidikan Islam terkemuka yang melahirkan generasi Qurani.'}
                    </div>
                </div>
            </section>

            {/* Info Pendaftaran */}
            <section id="pendaftaran" style={{ padding: '80px 0', background: 'var(--bg)' }}>
                <div className="container">
                    <div style={{ textAlign: 'center', marginBottom: 48 }}>
                        <div style={{
                            display: 'inline-block', padding: '4px 14px', borderRadius: 20,
                            background: 'var(--primary-light)', color: 'var(--primary)',
                            fontSize: 12, fontWeight: 700, marginBottom: 12,
                        }}>INFORMASI PENDAFTARAN</div>
                        <h2 style={{ fontSize: 36, fontWeight: 800 }}>{infoPendaftaran?.title || 'Cara Mendaftar'}</h2>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 40 }}>
                        <div className="card" style={{ padding: 32 }}>
                            <div style={{ color: 'var(--text-secondary)', lineHeight: 1.9, fontSize: 15, whiteSpace: 'pre-line' }}>
                                {infoPendaftaran?.content || 'Silakan mendaftar melalui formulir online.'}
                            </div>
                        </div>
                        <div style={{
                            background: 'linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%)',
                            borderRadius: 20, padding: 40, color: 'white', display: 'flex',
                            flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center',
                        }}>
                            <div style={{ fontSize: 48, marginBottom: 20 }}>📝</div>
                            <h3 style={{ fontSize: 24, fontWeight: 800, marginBottom: 12 }}>Daftar Sekarang</h3>
                            <p style={{ color: 'rgba(255,255,255,0.75)', marginBottom: 24, lineHeight: 1.6 }}>
                                Pendaftaran online tersedia sepanjang tahun. Isi formulir dan tunggu konfirmasi dari admin.
                            </p>
                            <Link to="/daftar" className="btn btn-accent btn-lg" style={{ width: '100%', justifyContent: 'center' }}>
                                Mulai Pendaftaran
                            </Link>
                        </div>
                    </div>
                </div>
            </section>

            {/* Berita */}
            <section style={{ padding: '80px 0', background: 'white' }}>
                <div className="container">
                    <div style={{ textAlign: 'center', marginBottom: 48 }}>
                        <div style={{
                            display: 'inline-block', padding: '4px 14px', borderRadius: 20,
                            background: '#FEF3C7', color: '#92400E',
                            fontSize: 12, fontWeight: 700, marginBottom: 12,
                        }}>BERITA & PENGUMUMAN</div>
                        <h2 style={{ fontSize: 36, fontWeight: 800 }}>{berita?.title || 'Informasi Terkini'}</h2>
                    </div>
                    <div className="card" style={{ padding: 40, maxWidth: 800, margin: '0 auto' }}>
                        <div style={{ color: 'var(--text-secondary)', lineHeight: 1.9, fontSize: 15, whiteSpace: 'pre-line' }}>
                            {berita?.content || 'Tidak ada berita terbaru.'}
                        </div>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer style={{ background: '#0D1B2A', padding: '48px 0 32px', color: 'rgba(255,255,255,0.6)' }}>
                <div className="container">
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 40, marginBottom: 40 }}>
                        <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                                <span style={{ fontSize: 24 }}>🕌</span>
                                <div>
                                    <div style={{ color: 'white', fontWeight: 800, fontSize: 16 }}>MyAlbana</div>
                                </div>
                            </div>
                            <p style={{ fontSize: 13, lineHeight: 1.7 }}>
                                Sistem manajemen digital Pondok Pesantren Burhan Albana.
                            </p>
                        </div>
                        <div>
                            <h4 style={{ color: 'white', fontWeight: 700, marginBottom: 16, fontSize: 14 }}>Tautan</h4>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                <a href="#tentang" style={{ color: 'rgba(255,255,255,0.5)', textDecoration: 'none', fontSize: 14 }}>Tentang Pesantren</a>
                                <a href="#pendaftaran" style={{ color: 'rgba(255,255,255,0.5)', textDecoration: 'none', fontSize: 14 }}>Pendaftaran</a>
                                <Link to="/login" style={{ color: 'rgba(255,255,255,0.5)', textDecoration: 'none', fontSize: 14 }}>Login</Link>
                            </div>
                        </div>
                        <div>
                            <h4 style={{ color: 'white', fontWeight: 700, marginBottom: 16, fontSize: 14 }}>Kontak</h4>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 14 }}>
                                <span>📍 Jl. Pesantren Burhan Albana</span>
                                <span>📞 Hubungi via WhatsApp</span>
                            </div>
                        </div>
                    </div>
                    <div style={{ borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: 24, textAlign: 'center', fontSize: 13 }}>
                        © 2026 Pondok Pesantren Burhan Albana. All rights reserved.
                    </div>
                </div>
            </footer>
        </div>
    );
}
