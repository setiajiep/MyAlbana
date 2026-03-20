import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { landingService } from '../../services/services';
import {
    Users, GraduationCap, BookOpen,
    ArrowRight,
    Globe, Shield, MapPin, Phone,
    ClipboardList, BookMarked, Settings, UserPlus,
    Calendar, Instagram, Facebook, Youtube
} from 'lucide-react';
import type { LandingContent } from '../../types/models';

export function LandingPage() {
    const [contents, setContents] = useState<LandingContent[]>([]);
    const [isMenuOpen, setIsMenuOpen] = useState(false);

    useEffect(() => {
        landingService.getAll().then(setContents).catch(() => { });
    }, []);

    const getContent = (key: string) => contents.find(c => c.section_key === key);

    // Dynamic Sections
    const profil = getContent('profil');
    const visi = getContent('visi');
    const misi = getContent('misi');
    const beritaItems = contents.filter(c => c.section_key === 'berita' && c.is_active);
    const alamat = getContent('alamat');
    const footerExtra = getContent('footer');

    const features = [
        { icon: Users, title: 'Manajemen Santri', desc: 'Pengelolaan data induk dan profil santri secara terpusat.' },
        { icon: ClipboardList, title: 'Absensi Digital', desc: 'Pencatatan kehadiran real-time untuk fajar, pagi, siang, dan malam.' },
        { icon: BookMarked, title: 'Jurnal Pengajian', desc: 'Monitoring progres kajian kitab dan hafalan santri secara harian.' },
        { icon: BookOpen, title: 'Manajemen Kitab', desc: 'Pengaturan jilid dan kurikulum kitab yang diajarkan di pesantren.' },
        { icon: GraduationCap, title: 'Dashboard Guru', desc: 'Akses khusus asatidz untuk input nilai dan absensi santri.' },
        { icon: Settings, title: 'Dashboard Admin', desc: 'Kendali penuh konfigurasi sistem dan manajemen pengguna.' },
        { icon: UserPlus, title: 'Registrasi Online', desc: 'Sistem pendaftaran santri baru terintegrasi dan transparan.' },
    ];

    return (
        <div style={{ backgroundColor: '#fff', color: 'var(--text-primary)', scrollBehavior: 'smooth' }}>
            {/* Header / Navbar */}
            <nav style={{
                position: 'fixed', top: 0, left: 0, right: 0, zIndex: 1000,
                background: 'rgba(255, 255, 255, 0.9)', backdropFilter: 'blur(20px)',
                borderBottom: '1px solid var(--border-light)',
            }}>
                <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 80 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <img src="/LOGO.png" alt="Logo" style={{ width: 42, height: 42, objectFit: 'contain' }} />
                        <div>
                            <div className="logo-text" style={{ color: 'var(--primary)', fontWeight: 900, fontSize: 22, letterSpacing: '-1px' }}>MyAlbana</div>
                            <div className="logo-subtext" style={{ color: 'var(--text-secondary)', fontSize: 10, fontWeight: 800, letterSpacing: '1px' }}>BURHAN ALBANA ISLAMIC BOARDING SCHOOL</div>
                        </div>
                    </div>

                    {/* Desktop Links */}
                    <div className="nav-links" style={{ display: 'flex', alignItems: 'center', gap: 32 }}>
                        <a href="#hero" style={{ color: 'var(--text-primary)', textDecoration: 'none', fontSize: 14, fontWeight: 700 }}>Beranda</a>
                        <a href="#tentang" style={{ color: 'var(--text-secondary)', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>Profil</a>
                        <a href="#fitur" style={{ color: 'var(--text-secondary)', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>Layanan</a>
                        <a href="#berita" style={{ color: 'var(--text-secondary)', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>Warta</a>
                        <div style={{ width: 1, height: 20, background: 'var(--border)', margin: '0 4px' }}></div>
                        <link rel="stylesheet" href="" />
                        <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 800, textDecoration: 'none', fontSize: 14 }}>Log In</Link>
                        <Link to="/daftar" className="btn btn-primary" style={{ borderRadius: 12, padding: '10px 24px', fontWeight: 800, fontSize: 14 }}>Daftar Santri</Link>
                    </div>

                    {/* Mobile Menu Toggle */}
                    <button className="mobile-toggle" onClick={() => setIsMenuOpen(!isMenuOpen)} style={{ background: 'var(--background)', padding: 8, borderRadius: 10, border: 'none', cursor: 'pointer' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                            <div style={{ width: 20, height: 2, background: 'var(--primary)', borderRadius: 2 }}></div>
                            <div style={{ width: 12, height: 2, background: 'var(--primary)', borderRadius: 2 }}></div>
                            <div style={{ width: 20, height: 2, background: 'var(--primary)', borderRadius: 2 }}></div>
                        </div>
                    </button>
                </div>
            </nav>

            {/* Mobile Menu Overlay */}
            {isMenuOpen && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                    background: 'white', zIndex: 1100, padding: 32,
                    display: 'flex', flexDirection: 'column', gap: 24,
                    animation: 'fadeIn 0.3s ease'
                }}>
                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                        <button onClick={() => setIsMenuOpen(false)} style={{ background: 'var(--background)', width: 40, height: 40, borderRadius: 20, border: 'none', fontSize: 20 }}>×</button>
                    </div>
                    <a href="#hero" onClick={() => setIsMenuOpen(false)} style={{ fontSize: 26, fontWeight: 900, color: 'var(--text-primary)', textDecoration: 'none' }}>Beranda</a>
                    <a href="#tentang" onClick={() => setIsMenuOpen(false)} style={{ fontSize: 26, fontWeight: 900, color: 'var(--text-primary)', textDecoration: 'none' }}>Profil</a>
                    <a href="#fitur" onClick={() => setIsMenuOpen(false)} style={{ fontSize: 26, fontWeight: 900, color: 'var(--text-primary)', textDecoration: 'none' }}>Layanan Terpadu</a>
                    <a href="#berita" onClick={() => setIsMenuOpen(false)} style={{ fontSize: 26, fontWeight: 900, color: 'var(--text-primary)', textDecoration: 'none' }}>Warta Pesantren</a>
                    <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
                        <Link to="/login" className="btn btn-ghost" style={{ borderRadius: 14, padding: 16 }}>Masuk Portal</Link>
                        <Link to="/daftar" className="btn btn-primary" style={{ borderRadius: 14, padding: 16 }}>Registrasi Santri Baru</Link>
                    </div>
                </div>
            )}

            {/* Hero Section */}
            <section id="hero" style={{
                paddingTop: 'clamp(100px, 15vh, 160px)',
                paddingBottom: 'clamp(60px, 10vh, 100px)',
                background: 'radial-gradient(circle at top right, #f0fdf4 0%, #ffffff 70%)',
                position: 'relative'
            }}>
                <div className="container" style={{ textAlign: 'center' }}>
                    <div style={{ 
                        fontSize: 'clamp(12px, 2vw, 14px)', 
                        fontWeight: 800, 
                        color: 'var(--primary)', 
                        letterSpacing: '0.25em', 
                        marginBottom: 16, 
                        textTransform: 'uppercase',
                        opacity: 0.9
                    }}>
                        Selamat Datang di
                    </div>
                    <div style={{ 
                        fontSize: 'clamp(20px, 4vw, 36px)', 
                        fontWeight: 700, 
                        color: '#1e293b', 
                        marginBottom: 4, 
                        letterSpacing: '-0.02em',
                        lineHeight: 1.2
                    }}>
                        Pondok Pesantren Kutubisittah
                    </div>
                    <h1 style={{ 
                        fontSize: 'clamp(44px, 12vw, 92px)', 
                        fontWeight: 900, 
                        lineHeight: 0.95, 
                        letterSpacing: '-0.05em', 
                        marginBottom: 32, 
                        color: '#0f172a' 
                    }}>
                        <span style={{ color: 'var(--primary)', display: 'inline-block' }}>BURHAN</span> <br className="mobile-only" /> ALBANA
                    </h1>
                    <div style={{ maxWidth: 840, margin: '0 auto 48px', padding: '0 10px' }}>
                        <div style={{ 
                            fontSize: 'clamp(17px, 3vw, 24px)', 
                            fontWeight: 700, 
                            color: '#334155', 
                            marginBottom: 8,
                            lineHeight: 1.3
                        }}>
                            Mengkaji Mengamalkan Sunnah
                        </div>
                        <div style={{ 
                            fontSize: 'clamp(14px, 2.2vw, 18px)', 
                            fontWeight: 500, 
                            color: '#64748b',
                            lineHeight: 1.6
                        }}>
                            Menerampilkan 29 Karakter Luhur.
                        </div>
                    </div>
                    <div style={{ 
                        display: 'flex', 
                        gap: 12, 
                        justifyContent: 'center', 
                        flexWrap: 'wrap',
                        padding: '0 20px'
                    }}>
                        <Link to="/login" className="btn btn-primary hero-btn" style={{ 
                            padding: '16px 36px', 
                            borderRadius: 14, 
                            fontSize: 16, 
                            fontWeight: 800,
                            minWidth: 'clamp(160px, 40vw, 200px)',
                            boxShadow: '0 10px 25px -5px rgba(22, 163, 74, 0.4)'
                        }}>
                            Mulai Sekarang
                        </Link>
                        <Link to="/daftar" className="btn hero-btn" style={{
                            padding: '16px 36px', 
                            borderRadius: 14, 
                            fontSize: 16, 
                            fontWeight: 800,
                            minWidth: 'clamp(160px, 40vw, 200px)',
                            background: '#ffffff', 
                            color: '#16a34a', 
                            border: '1.5px solid #dcfce7',
                            boxShadow: '0 4px 12px rgba(0,0,0,0.03)'
                        }}>
                            Pendaftaran Online
                        </Link>
                    </div>
                </div>
            </section>

            {/* Profil Section */}
            <section id="tentang" style={{ padding: 'clamp(60px, 10vh, 100px) 0', background: 'white' }}>
                <div className="container">
                    <div className="responsive-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.25fr)', gap: 'clamp(40px, 8vw, 100px)', alignItems: 'center' }}>
                        <div style={{ 
                            padding: 'clamp(40px, 8vw, 80px)', 
                            borderRadius: 'clamp(40px, 10vw, 64px)', 
                            background: '#f8fafc', 
                            border: '1px solid var(--border-light)', 
                            display: 'flex', 
                            justifyContent: 'center',
                            boxShadow: '0 20px 50px -20px rgba(0,0,0,0.05)',
                            position: 'relative',
                            overflow: 'hidden'
                        }}>
                            <img src="/LOGO.png" alt="Burhan Albana Logo" style={{ width: '100%', maxWidth: 280, height: 'auto', filter: 'drop-shadow(0 20px 40px rgba(0,0,0,0.08))' }} />
                        </div>
                        <div>
                            <div className="section-label" style={{ marginBottom: 16, opacity: 0.8 }}>{profil?.title || 'SEKILAS PROFIL'}</div>
                            <h2 style={{ 
                                fontSize: 'clamp(28px, 5vw, 42px)', 
                                fontWeight: 900, 
                                lineHeight: 1.15, 
                                marginBottom: 24,
                                color: '#0f172a'
                            }}>
                                Mencetak Generus <span style={{ color: 'var(--primary)' }}>Muballigh</span> <br /> yang Berkarakter Luhur.
                            </h2>
                            <div style={{ 
                                fontSize: 'clamp(15px, 2.5vw, 17px)', 
                                lineHeight: 1.8, 
                                color: '#475569', 
                                whiteSpace: 'pre-line' 
                            }}>
                                {profil?.content}
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Fitur Section (Light Version) */}
            <section id="fitur" style={{ padding: '80px 0', background: '#f8fafc' }}>
                <div className="container">
                    <div style={{ textAlign: 'center', maxWidth: 700, margin: '0 auto 60px' }}>
                        <div className="section-label" style={{ marginBottom: 12 }}>PLATFORM FEATURES</div>
                        <h2 style={{ fontSize: 36, fontWeight: 900 }}>Manajemen Terpadu.</h2>
                        <p style={{ color: 'var(--text-secondary)', marginTop: 12 }}>Solusi cerdas untuk efisiensi operasional dan transparansi akademik pesantren.</p>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20 }}>
                        {features.map((f, i) => (
                            <div key={i} className="card" style={{
                                padding: 32, borderRadius: 24, background: 'white',
                                border: '1px solid var(--border-light)', boxShadow: '0 4px 12px rgba(0,0,0,0.02)',
                                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
                            }}>
                                <div style={{
                                    width: 52, height: 52, borderRadius: 14, background: 'var(--primary-glow)',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20,
                                    color: 'var(--primary)'
                                }}>
                                    <f.icon size={26} />
                                </div>
                                <h3 style={{ fontSize: 18, fontWeight: 800, marginBottom: 12 }}>{f.title}</h3>
                                <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6 }}>{f.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Visi Misi Section (Unified Cards) */}
            <section style={{ padding: '80px 0' }}>
                <div className="container">
                    <div className="responsive-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 32 }}>
                        <div style={{ padding: 48, borderRadius: 32, background: 'white', border: '1px solid var(--border-light)', boxShadow: '0 10px 30px rgba(0,0,0,0.03)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24 }}>
                                <div style={{ background: '#f0fdf4', color: '#16a34a', padding: 12, borderRadius: 14 }}><Globe size={28} /></div>
                                <h3 style={{ fontSize: 26, fontWeight: 900 }}>Visi</h3>
                            </div>
                            <h4 style={{ fontSize: 18, fontWeight: 800, color: 'var(--primary)', marginBottom: 12 }}>{visi?.title}</h4>
                            <div style={{ fontSize: 16, lineHeight: 1.8, color: 'var(--text-secondary)', whiteSpace: 'pre-line' }}>
                                {visi?.content}
                            </div>
                        </div>
                        <div style={{ padding: 48, borderRadius: 32, background: 'white', border: '1px solid var(--border-light)', boxShadow: '0 10px 30px rgba(0,0,0,0.03)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24 }}>
                                <div style={{ background: '#f0fdf4', color: '#16a34a', padding: 12, borderRadius: 14 }}><Shield size={28} /></div>
                                <h3 style={{ fontSize: 26, fontWeight: 900 }}>Misi</h3>
                            </div>
                            <h4 style={{ fontSize: 18, fontWeight: 800, color: 'var(--primary)', marginBottom: 12 }}>{misi?.title}</h4>
                            <div style={{ fontSize: 15, lineHeight: 1.8, color: 'var(--text-secondary)', whiteSpace: 'pre-line' }}>
                                {misi?.content}
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Warta/News Section */}
            <section id="berita" style={{ padding: '80px 0', background: 'white' }}>
                <div className="container">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 48 }}>
                        <div>
                            <div className="section-label" style={{ marginBottom: 12 }}>WARTA</div>
                            <h2 style={{ fontSize: 36, fontWeight: 900 }}>Kabar Terbaru.</h2>
                        </div>
                    </div>
                    {beritaItems.length > 0 ? (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 24 }}>
                            {beritaItems.map((item, i) => (
                                <div key={i} style={{ background: '#fbfcfd', borderRadius: 28, padding: 28, border: '1px solid var(--border-light)' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
                                        <Calendar size={16} color="var(--primary)" />
                                        <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)' }}>{new Date(item.updated_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                                    </div>
                                    <h3 style={{ fontSize: 20, fontWeight: 800, marginBottom: 14, color: 'var(--text-primary)' }}>{item.title}</h3>
                                    <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 20, lineHeight: 1.7 }}>{item.content.substring(0, 140)}...</p>
                                    <button style={{ background: 'none', border: 'none', color: 'var(--primary)', fontWeight: 800, fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
                                        SELENGKAPNYA <ArrowRight size={14} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div style={{ textAlign: 'center', padding: 80, borderRadius: 32, background: '#f8fafc', border: '1px dashed var(--border)' }}>
                            <p style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Belum ada pengumuman hari ini.</p>
                        </div>
                    )}
                </div>
            </section>

            {/* Footer */}
            <footer style={{ background: '#f8fafc', color: 'var(--text-secondary)', padding: '80px 0 40px', borderTop: '1px solid var(--border-light)' }}>
                <div className="container">
                    <div className="responsive-grid" style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1.5fr', gap: 60, marginBottom: 60 }}>
                        <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
                                <img src="/LOGO.png" alt="Logo" style={{ width: 38, height: 38, objectFit: 'contain' }} />
                                <span style={{ fontSize: 28, fontWeight: 900, letterSpacing: '-1px', color: 'var(--text-primary)' }}>MyAlbana.</span>
                            </div>
                            <p style={{ fontSize: 14, lineHeight: 1.7, maxWidth: 320 }}>
                                {footerExtra?.content || 'Pionir manajemen sistem pondok pesantren berbasis digital untuk kemajuan generus.'}
                            </p>
                        </div>
                        <div>
                            <h4 style={{ fontSize: 12, fontWeight: 900, color: 'var(--text-primary)', letterSpacing: '1px', marginBottom: 24 }}>TAUTAN</h4>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 14, fontSize: 14 }}>
                                <Link to="/login" style={{ color: 'inherit', textDecoration: 'none' }}>Login Portal</Link>
                                <Link to="/daftar" style={{ color: 'inherit', textDecoration: 'none' }}>Pendaftaran</Link>
                                <a href="#tentang" style={{ color: 'inherit', textDecoration: 'none' }}>Profil</a>
                                <a href="#fitur" style={{ color: 'inherit', textDecoration: 'none' }}>Fitur</a>
                            </div>
                        </div>
                        <div>
                            <h4 style={{ fontSize: 12, fontWeight: 900, color: 'var(--text-primary)', letterSpacing: '1px', marginBottom: 24 }}>SOSIAL</h4>
                            <div style={{ display: 'flex', gap: 10 }}>
                                <div style={{ width: 40, height: 40, borderRadius: 12, background: 'white', border: '1px solid var(--border-light)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Instagram size={18} /></div>
                                <div style={{ width: 40, height: 40, borderRadius: 12, background: 'white', border: '1px solid var(--border-light)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Youtube size={18} /></div>
                                <div style={{ width: 40, height: 40, borderRadius: 12, background: 'white', border: '1px solid var(--border-light)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Facebook size={18} /></div>
                            </div>
                        </div>
                        <div>
                            <h4 style={{ fontSize: 12, fontWeight: 900, color: 'var(--text-primary)', letterSpacing: '1px', marginBottom: 24 }}>KONTAK</h4>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                                <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                                    <MapPin size={18} style={{ color: 'var(--primary)', flexShrink: 0 }} />
                                    <span style={{ fontSize: 13, lineHeight: 1.5 }}>{alamat?.title || 'Alamat Pesantren'}</span>
                                </div>
                                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                                    <Phone size={18} style={{ color: 'var(--primary)', flexShrink: 0 }} />
                                    <span style={{ fontSize: 13 }}>{alamat?.content || '+62 000 000 000'}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: 40, textAlign: 'center', color: 'var(--text-muted)', fontSize: 12, fontWeight: 600 }}>
                        © 2026 MyAlbana System. Crafted for Burhan Albana Islamic Boarding School.
                    </div>
                </div>
            </footer>

            <style>{`
                .container { width: 100%; max-width: 1240px; margin: 0 auto; padding: 0 clamp(20px, 5vw, 40px); }
                .section-label { font-size: 11px; font-weight: 800; letter-spacing: 0.2em; color: var(--primary); text-transform: uppercase; }
                
                .mobile-only { display: none; }
                
                .hero-btn {
                    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                }
                .hero-btn:hover {
                    transform: translateY(-4px);
                    filter: brightness(1.05);
                }

                @media (max-width: 1024px) {
                    .nav-links { display: none !important; }
                    .mobile-toggle { display: block !important; }
                    .responsive-grid { grid-template-columns: 1fr !important; gap: 40px !important; text-align: center; }
                    .responsive-grid div { display: flex; flex-direction: column; align-items: center; }
                    .footer-grid { grid-template-columns: 1fr 1fr !important; }
                }

                @media (max-width: 768px) {
                    .mobile-only { display: block; }
                    .container { padding: 0 24px; }
                    .responsive-grid { gap: 48px !important; }
                    footer { padding: 60px 0 30px !important; }
                }
            `}</style>
        </div>
    );
}
