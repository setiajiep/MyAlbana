import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { landingService } from '../../services/services';
import {
    Users, GraduationCap, BookOpen,
    Globe, Shield, MapPin, 
    ClipboardList, BookMarked, Settings, UserPlus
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
        <div style={{ backgroundColor: '#fff', color: '#1e293b', scrollBehavior: 'smooth' }}>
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
                            <div className="logo-subtext" style={{ color: '#64748b', fontSize: 9, fontWeight: 700, letterSpacing: '0.05em', lineHeight: 1.2 }}>BURHAN ALBANA ISLAMIC BOARDING SCHOOL</div>
                        </div>
                    </div>

                    {/* Desktop Links */}
                    <div className="nav-links" style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
                        <a href="#hero" style={{ color: '#0f172a', textDecoration: 'none', fontSize: 13, fontWeight: 700 }}>Beranda</a>
                        <a href="#tentang" style={{ color: '#64748b', textDecoration: 'none', fontSize: 13, fontWeight: 600 }}>Profil</a>
                        <a href="#fitur" style={{ color: '#64748b', textDecoration: 'none', fontSize: 13, fontWeight: 600 }}>Layanan</a>
                        <div style={{ width: 1, height: 20, background: '#e2e8f0', margin: '0 4px' }}></div>
                        <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 800, textDecoration: 'none', fontSize: 13 }}>Log In</Link>
                        <Link to="/daftar" className="btn btn-primary" style={{ borderRadius: 10, padding: '8px 20px', fontWeight: 800, fontSize: 13 }}>Daftar</Link>
                    </div>

                    {/* Mobile Menu Toggle */}
                    <button className="mobile-toggle" onClick={() => setIsMenuOpen(!isMenuOpen)} style={{ background: '#f8fafc', padding: '10px 12px', borderRadius: 10, border: '1px solid #e2e8f0', cursor: 'pointer', zIndex: 1001 }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                            <div style={{ width: 22, height: 2.5, background: 'var(--primary)', borderRadius: 2 }}></div>
                            <div style={{ width: 16, height: 2.5, background: 'var(--primary)', borderRadius: 2 }}></div>
                            <div style={{ width: 22, height: 2.5, background: 'var(--primary)', borderRadius: 2 }}></div>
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
                    <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
                        <Link to="/login" className="btn btn-ghost" style={{ borderRadius: 14, padding: 16 }}>Masuk Portal</Link>
                        <Link to="/daftar" className="btn btn-primary" style={{ borderRadius: 14, padding: 16 }}>Daftar Sekarang</Link>
                    </div>
                </div>
            )}

            {/* Hero Section */}
            <section id="hero" style={{
                paddingTop: 'clamp(80px, 12vh, 120px)',
                paddingBottom: 'clamp(40px, 8vh, 60px)',
                background: 'radial-gradient(circle at top right, #f0fdf4 0%, #ffffff 70%)',
                position: 'relative'
            }}>
                <div className="container" style={{ textAlign: 'center' }}>
                    <div className="section-label" style={{ marginBottom: 12 }}>Selamat Datang di</div>
                    <div style={{ 
                        fontSize: 'clamp(18px, 3.5vw, 28px)', 
                        fontWeight: 700, 
                        color: '#475569', 
                        marginBottom: 4, 
                        lineHeight: 1.2
                    }}>
                        Pondok Pesantren Kutubisittah
                    </div>
                    <h1 style={{ 
                        fontSize: 'clamp(38px, 10vw, 80px)', 
                        fontWeight: 900, 
                        lineHeight: 0.95, 
                        letterSpacing: '-0.04em', 
                        marginBottom: 20, 
                        color: '#0f172a' 
                    }}>
                        <span style={{ color: 'var(--primary)' }}>BURHAN</span> <br className="mobile-only" /> ALBANA
                    </h1>
                    <div style={{ maxWidth: 840, margin: '0 auto 32px', padding: '0 10px' }}>
                        <div style={{ 
                            fontSize: 'clamp(18px, 4vw, 22px)', 
                            fontWeight: 800, 
                            color: '#334155', 
                            marginBottom: 8
                        }}>
                            Mengkaji Mengamalkan Sunnah
                        </div>
                        <div style={{ 
                            fontSize: 'clamp(17px, 3.8vw, 24px)', 
                            fontWeight: 800, 
                            color: 'var(--primary)',
                            background: '#f0fdf4',
                            display: 'inline-block',
                            padding: '6px 16px',
                            borderRadius: '10px'
                        }}>
                            Menerampilkan 29 Karakter Luhur.
                        </div>
                    </div>
                    <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
                        <Link to="/login" className="btn btn-primary hero-btn" style={{ padding: '12px 28px', borderRadius: 10, fontSize: 14, fontWeight: 800, minWidth: 140 }}>
                            Portal Masuk
                        </Link>
                        <Link to="/daftar" className="btn hero-btn" style={{ padding: '12px 28px', borderRadius: 10, fontSize: 14, fontWeight: 800, minWidth: 140, background: '#fff', color: '#16a34a', border: '1.5px solid #dcfce7' }}>
                            Daftar
                        </Link>
                    </div>
                </div>
            </section>

            {/* Profil Section (Compact) */}
            <section id="tentang" style={{ padding: 'clamp(40px, 8vh, 70px) 0', background: 'white' }}>
                <div className="container">
                    <div className="responsive-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: '32px', alignItems: 'center' }}>
                        <div style={{ padding: 30, borderRadius: 32, background: '#f8fafc', display: 'flex', justifyContent: 'center' }}>
                            <img src="/LOGO.png" alt="Logo" style={{ width: '100%', maxWidth: 200, height: 'auto', filter: 'drop-shadow(0 10px 20px rgba(0,0,0,0.06))' }} />
                        </div>
                        <div style={{ textAlign: 'left' }}>
                            <div className="section-label" style={{ marginBottom: 12 }}>PENGENALAN</div>
                            <h2 style={{ fontSize: 'clamp(22px, 4vw, 32px)', fontWeight: 900, lineHeight: 1.2, marginBottom: 16, color: '#0f172a' }}>
                                Menjadi Muballigh <span style={{ color: 'var(--primary)' }}>Profesional Religius</span> dan Memiliki 29 Karakter Luhur
                            </h2>
                            <p style={{ fontSize: 'clamp(14px, 2vw, 15px)', lineHeight: 1.7, color: '#475569', whiteSpace: 'pre-line' }}>
                                {profil?.content || "Pondok Pesantren Kutubisittah Burhan Albana Lampung mencetak generasi unggul yang berkarakter luhur dan mendalami sunnah."}
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Fitur Section */}
            <section id="fitur" style={{ padding: '50px 0', background: '#f8fafc' }}>
                <div className="container">
                    <div style={{ textAlign: 'center', maxWidth: 600, margin: '0 auto 32px' }}>
                        <div className="section-label" style={{ marginBottom: 8 }}>LAYANAN TERPADU</div>
                        <h2 style={{ fontSize: 'clamp(22px, 3.5vw, 28px)', fontWeight: 900 }}>Sistem Modern.</h2>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 }}>
                        {features.slice(0, 6).map((f, i) => (
                            <div key={i} style={{ padding: 20, borderRadius: 16, background: 'white', border: '1px solid #f1f5f9' }}>
                                <div style={{ width: 36, height: 36, borderRadius: 8, background: '#f0fdf4', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12, color: '#22c55e' }}>
                                    <f.icon size={18} />
                                </div>
                                <h3 style={{ fontSize: 15, fontWeight: 800, marginBottom: 4 }}>{f.title}</h3>
                                <p style={{ fontSize: 13, color: '#64748b', lineHeight: 1.5 }}>{f.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Visi Misi */}
            <section style={{ padding: '50px 0' }}>
                <div className="container">
                    <div className="responsive-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                        <div style={{ padding: 24, borderRadius: 24, background: '#fff', border: '1px solid #f1f5f9' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                                <Globe size={20} color="#22c55e" />
                                <h3 style={{ fontSize: 18, fontWeight: 900 }}>Visi</h3>
                            </div>
                            <div style={{ fontSize: 13, lineHeight: 1.6, color: '#475569' }}>{visi?.content}</div>
                        </div>
                        <div style={{ padding: 24, borderRadius: 24, background: '#fff', border: '1px solid #f1f5f9' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                                <Shield size={20} color="#22c55e" />
                                <h3 style={{ fontSize: 18, fontWeight: 900 }}>Misi</h3>
                            </div>
                            <div style={{ fontSize: 13, lineHeight: 1.6, color: '#475569' }}>{misi?.content}</div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Warta */}
            <section id="berita" style={{ padding: '50px 0', background: 'white' }}>
                <div className="container">
                    <div className="section-label" style={{ marginBottom: 8 }}>WARTA</div>
                    <h2 style={{ fontSize: 28, fontWeight: 900, marginBottom: 24 }}>Kabar Terbaru.</h2>
                    {beritaItems.length > 0 ? (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
                            {beritaItems.map((item, i) => (
                                <div key={i} style={{ background: '#f8fafc', borderRadius: 20, padding: 20, border: '1px solid #f1f5f9' }}>
                                    <h3 style={{ fontSize: 17, fontWeight: 800, marginBottom: 10 }}>{item.title}</h3>
                                    <p style={{ fontSize: 13, color: '#64748b', lineHeight: 1.6 }}>{item.content.substring(0, 100)}...</p>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div style={{ padding: 40, textAlign: 'center', background: '#f8fafc', borderRadius: 20 }}>
                            <p style={{ color: '#94a3b8', fontSize: 13 }}>Belum ada pengumuman hari ini.</p>
                        </div>
                    )}
                </div>
            </section>

            {/* Footer */}
            <footer style={{ background: '#0f172a', color: '#94a3b8', padding: '60px 0 30px' }}>
                <div className="container">
                    <div className="responsive-grid" style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr 1fr 1.5fr', gap: '32px', marginBottom: 40 }}>
                        <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                                <img src="/LOGO.png" alt="Logo" style={{ width: 44, height: 44, objectFit: 'contain' }} />
                                <span style={{ fontSize: 18, fontWeight: 900, color: '#fff' }}>Burhan Albana.</span>
                            </div>
                            <p style={{ fontSize: 12, lineHeight: 1.6 }}>Mencetak generus unggul melalui perpaduan kurikulum klasik dan teknologi modern.</p>
                        </div>
                        <div>
                            <h4 style={{ fontSize: 11, fontWeight: 800, color: '#fff', letterSpacing: '1px', marginBottom: 16 }}>SOSIAL MEDIA</h4>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 12 }}>
                                <a href="https://tiktok.com/@pphbburhanalbana" target="_blank" rel="noreferrer" style={{ color: 'inherit', textDecoration: 'none' }}>Tiktok: @pphbburhanalbana</a>
                                <a href="https://instagram.com/Hb.metro_" target="_blank" rel="noreferrer" style={{ color: 'inherit', textDecoration: 'none' }}>IG: @Hb.metro_</a>
                                <a href="https://facebook.com/ponpesburhanalbana" target="_blank" rel="noreferrer" style={{ color: 'inherit', textDecoration: 'none' }}>FB: ponpes Burhan albana</a>
                                <a href="https://youtube.com/@Hbmetro" target="_blank" rel="noreferrer" style={{ color: 'inherit', textDecoration: 'none' }}>YT: Hb metro</a>
                            </div>
                        </div>
                        <div>
                            <h4 style={{ fontSize: 11, fontWeight: 800, color: '#fff', letterSpacing: '1px', marginBottom: 16 }}>KONTAK</h4>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 11 }}>
                                <div><b style={{ color: '#fff' }}>Saiful Bahruni</b><br/>0823-7693-6354</div>
                                <div><b style={{ color: '#fff' }}>Setiaji</b><br/>0813-6727-5732</div>
                            </div>
                        </div>
                        <div>
                            <h4 style={{ fontSize: 11, fontWeight: 800, color: '#fff', letterSpacing: '1px', marginBottom: 16 }}>LOKASI</h4>
                            <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                                <MapPin size={16} />
                                <span style={{ fontSize: 11, lineHeight: 1.5 }}>
                                    Pondok Pesantren Burhan Al Bana Lampung (LDII), Pujoasri, Kec. Trimurjo, Kabupaten Lampung Tengah, Lampung
                                </span>
                            </div>
                        </div>
                    </div>
                    <div style={{ borderTop: '1px solid #1e293b', paddingTop: 24, textAlign: 'center', fontSize: 10 }}>
                        © 2026 Burhan Albana Islamic Boarding School. All Rights Reserved.
                    </div>
                </div>
            </footer>

            <style>{`
                .container { width: 100%; max-width: 1100px; margin: 0 auto; padding: 0 20px; }
                .section-label { font-size: 10px; font-weight: 800; letter-spacing: 0.1em; color: var(--primary); text-transform: uppercase; }
                .mobile-only { display: none; }
                .hero-btn:hover { transform: translateY(-2px); filter: brightness(1.1); }
                @media (max-width: 900px) {
                    .nav-links { display: none !important; }
                    .mobile-toggle { display: flex !important; align-items: center; justify-content: center; }
                    .responsive-grid { grid-template-columns: 1fr !important; gap: 24px !important; text-align: center; }
                    .responsive-grid div { display: flex; flex-direction: column; align-items: center; text-align: center; }
                    footer .responsive-grid { grid-template-columns: 1fr 1fr !important; }
                }
                @media (max-width: 600px) {
                    .mobile-only { display: block; }
                    footer .responsive-grid { grid-template-columns: 1fr !important; gap: 32px; }
                }
            `}</style>
        </div>
    );
}
