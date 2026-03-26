import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { landingService } from '../../services/services';
import {
    Users, GraduationCap, BookOpen,
    Globe, Shield, MapPin, 
    ClipboardList, BookMarked, Settings, UserPlus,
    Instagram, Facebook, Youtube, MessageCircle
} from 'lucide-react';
import type { LandingContent } from '../../types/models';

export function LandingPage() {
    const [contents, setContents] = useState<LandingContent[]>([]);
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);

    useEffect(() => {
        const handleScroll = () => setScrolled(window.scrollY > 20);
        window.addEventListener('scroll', handleScroll);
        landingService.getAll().then(setContents).catch(() => { });
        return () => window.removeEventListener('scroll', handleScroll);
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
        <div style={{ backgroundColor: '#fff', color: '#1e293b', scrollBehavior: 'smooth', overflowX: 'hidden' }}>
            {/* Header / Navbar */}
            <nav style={{
                position: 'fixed', top: 0, left: 0, right: 0, zIndex: 1000,
                background: scrolled ? 'rgba(255, 255, 255, 0.85)' : 'transparent',
                backdropFilter: scrolled ? 'blur(20px)' : 'none',
                borderBottom: scrolled ? '1px solid rgba(0,0,0,0.05)' : 'none',
                transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                padding: scrolled ? '0' : '10px 0'
            }}>
                <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 80 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                        <div style={{ position: 'relative' }}>
                            <img src="/LOGO.png" alt="Logo" style={{ width: 48, height: 48, objectFit: 'contain', filter: 'drop-shadow(0 4px 6px rgba(0,0,0,0.1))' }} />
                        </div>
                        <div className="logo-group" style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
                            <div className="logo-text" style={{ 
                                color: scrolled ? 'var(--primary)' : '#0f172a', 
                                fontWeight: 950, 
                                fontSize: 'clamp(20px, 4vw, 26px)', 
                                letterSpacing: '-1.5px',
                                lineHeight: 1
                            }}>
                                MyAlbana
                            </div>
                            <div className="logo-subtext" style={{ 
                                color: scrolled ? '#64748b' : '#334155', 
                                fontSize: 'clamp(7px, 1.8vw, 10px)', 
                                fontWeight: 800, 
                                letterSpacing: '0.05em', 
                                lineHeight: 1.2,
                                textTransform: 'uppercase',
                                opacity: 0.8
                            }}>
                                Burhan Albana Islamic Boarding School
                            </div>
                        </div>
                    </div>

                    {/* Desktop Links */}
                    <div className="nav-links" style={{ display: 'flex', alignItems: 'center', gap: 32 }}>
                        <a href="#hero" className="nav-item">Beranda</a>
                        <a href="#tentang" className="nav-item">Profil</a>
                        <a href="#fitur" className="nav-item">Layanan</a>
                        <div style={{ width: 1, height: 24, background: 'rgba(0,0,0,0.1)', margin: '0 8px' }}></div>
                        <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 800, textDecoration: 'none', fontSize: 14 }}>Masuk</Link>
                        <Link to="/daftar" className="btn btn-primary" style={{ 
                            borderRadius: 12, 
                            padding: '10px 24px', 
                            fontWeight: 800, 
                            fontSize: 14,
                            boxShadow: '0 4px 12px rgba(22, 163, 74, 0.2)'
                        }}>Daftar</Link>
                    </div>

                    {/* Mobile Menu Toggle */}
                    <button className="mobile-toggle" onClick={() => setIsMenuOpen(!isMenuOpen)} style={{ background: 'white', padding: '12px', borderRadius: 12, border: '1px solid #e2e8f0', cursor: 'pointer', zIndex: 1001, boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4.5 }}>
                            <div style={{ width: 24, height: 2.5, background: 'var(--primary)', borderRadius: 2 }}></div>
                            <div style={{ width: 18, height: 2.5, background: 'var(--primary)', borderRadius: 2 }}></div>
                            <div style={{ width: 24, height: 2.5, background: 'var(--primary)', borderRadius: 2 }}></div>
                        </div>
                    </button>
                </div>
            </nav>

            {/* Mobile Menu Overlay */}
            {isMenuOpen && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                    background: 'white', zIndex: 1100, padding: 40,
                    display: 'flex', flexDirection: 'column', gap: 32,
                    animation: 'fadeIn 0.3s ease'
                }}>
                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                        <button onClick={() => setIsMenuOpen(false)} style={{ background: '#f1f5f9', width: 44, height: 44, borderRadius: 22, border: 'none', fontSize: 24, fontWeight: 300 }}>×</button>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                        <a href="#hero" onClick={() => setIsMenuOpen(false)} style={{ fontSize: 32, fontWeight: 900, color: '#0f172a', textDecoration: 'none', letterSpacing: '-1px' }}>Beranda</a>
                        <a href="#tentang" onClick={() => setIsMenuOpen(false)} style={{ fontSize: 32, fontWeight: 900, color: '#0f172a', textDecoration: 'none', letterSpacing: '-1px' }}>Profil</a>
                        <a href="#fitur" onClick={() => setIsMenuOpen(false)} style={{ fontSize: 32, fontWeight: 900, color: '#0f172a', textDecoration: 'none', letterSpacing: '-1px' }}>Layanan Terpadu</a>
                    </div>
                    <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
                        <Link to="/login" className="btn" style={{ borderRadius: 16, padding: 20, background: '#f1f5f9', fontWeight: 800 }}>Masuk Portal</Link>
                        <Link to="/daftar" className="btn btn-primary" style={{ borderRadius: 16, padding: 20, fontWeight: 800 }}>Daftar Sekarang</Link>
                    </div>
                </div>
            )}

            {/* Hero Section */}
            <section id="hero" style={{
                minHeight: '100vh',
                paddingTop: 'clamp(100px, 15vh, 160px)',
                paddingBottom: '60px',
                display: 'flex',
                alignItems: 'center',
                position: 'relative',
                overflow: 'hidden'
            }}>
                <div style={{
                    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
                    background: `linear-gradient(rgba(255,255,255,0.7), rgba(255,255,255,0.5)), url("/masjid-luar-2.jpg")`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                    filter: 'blur(4px)',
                    transform: 'scale(1.1)', // Prevents blurred edges from being visible
                    zIndex: 1
                }}></div>
                <div className="container" style={{ textAlign: 'center', position: 'relative', zIndex: 2 }}>
                    <div className="section-label" style={{ 
                        marginBottom: 16, 
                        fontSize: 14, 
                        fontWeight: 900, 
                        color: 'var(--primary)',
                        letterSpacing: '0.2em',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 12
                    }}>
                        <div style={{ width: 40, height: 1.5, background: 'var(--primary)', opacity: 0.3 }}></div>
                        SELAMAT DATANG DI
                        <div style={{ width: 40, height: 1.5, background: 'var(--primary)', opacity: 0.3 }}></div>
                    </div>
                    
                    <div style={{ 
                        fontSize: 'clamp(20px, 4vw, 28px)', 
                        fontWeight: 600, 
                        color: '#475569', 
                        marginBottom: 12, 
                        lineHeight: 1.2,
                        letterSpacing: '-0.02em'
                    }}>
                        Pondok Pesantren Kutubisittah
                    </div>
                    
                    <h1 style={{ 
                        fontSize: 'clamp(48px, 12vw, 100px)', 
                        fontWeight: 950, 
                        lineHeight: 0.85, 
                        letterSpacing: '-0.06em', 
                        marginBottom: 32, 
                        color: '#0f172a',
                        textShadow: '0 10px 40px rgba(0,0,0,0.05)'
                    }}>
                        <span style={{ color: 'var(--primary)' }}>BURHAN</span><br />ALBANA
                    </h1>

                    <div style={{ maxWidth: 880, margin: '0 auto 32px' }}>
                        <div style={{ 
                            fontSize: 'clamp(17px, 5vw, 24px)', 
                            fontWeight: 300, 
                            color: '#0f172a', 
                            marginBottom: 8,
                            letterSpacing: '0.05em',
                            textTransform: 'uppercase',
                            background: 'rgba(255,255,255,0.4)',
                            backdropFilter: 'blur(10px)',
                            display: 'inline-block',
                            padding: '4px 12px',
                            borderRadius: '8px'
                        }}>
                            Mengkaji <span style={{ fontWeight: 800 }}>Mengamalkan</span> Sunnah
                        </div>
                        <br />
                        <div style={{ 
                            fontSize: 'clamp(14px, 3.8vw, 19px)', 
                            fontWeight: 800, 
                            color: 'var(--primary)',
                            background: '#fff',
                            display: 'inline-flex',
                            alignItems: 'center',
                            padding: '8px 24px',
                            borderRadius: '100px',
                            boxShadow: '0 10px 25px rgba(0,0,0,0.05)',
                            border: '1.5px solid var(--primary)',
                            marginTop: 6
                        }}>
                            Menerampilkan 29 Karakter Luhur
                        </div>
                    </div>

                    <div style={{ display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap' }}>
                        <Link to="/login" className="btn btn-primary hero-btn" style={{ 
                            padding: '18px 48px', 
                            borderRadius: 16, 
                            fontSize: 16, 
                            fontWeight: 900, 
                            minWidth: 180,
                            boxShadow: '0 15px 35px rgba(22, 163, 74, 0.3)'
                        }}>
                            Masuk Portal
                        </Link>
                        <Link to="/daftar" className="btn hero-btn" style={{ 
                            padding: '18px 48px', 
                            borderRadius: 16, 
                            fontSize: 16, 
                            fontWeight: 900, 
                            minWidth: 180, 
                            background: '#fff', 
                            color: '#0f172a', 
                            border: '2px solid #e2e8f0',
                            boxShadow: '0 10px 20px rgba(0,0,0,0.03)'
                        }}>
                            Daftar Baru
                        </Link>
                    </div>
                </div>

                {/* Decorative Scroll Down */}
                <div style={{ 
                    position: 'absolute', bottom: 40, left: '50%', transform: 'translateX(-50%)',
                    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
                    opacity: scrolled ? 0 : 0.5, transition: 'all 0.3s ease'
                }}>
                    <div style={{ width: 1, height: 40, background: 'linear-gradient(to bottom, var(--primary), transparent)' }}></div>
                </div>
            </section>

            {/* Profil Section */}
            <section id="tentang" style={{ padding: '120px 0', background: 'white' }}>
                <div className="container">
                    <div className="responsive-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '80px', alignItems: 'center' }}>
                        <div style={{ 
                            position: 'relative', 
                            padding: 40, 
                            borderRadius: 48, 
                            background: '#f8fafc', 
                            display: 'flex', 
                            justifyContent: 'center',
                            boxShadow: 'inset 0 0 40px rgba(0,0,0,0.02)'
                        }}>
                            <img src="/LOGO.png" alt="Logo" style={{ width: '100%', maxWidth: 280, height: 'auto', filter: 'drop-shadow(0 20px 40px rgba(0,0,0,0.1))' }} />
                        </div>
                        <div style={{ textAlign: 'left' }}>
                            <div className="section-label" style={{ marginBottom: 16 }}>MANIFESTO KAMI</div>
                            <h2 style={{ fontSize: 'clamp(28px, 5vw, 44px)', fontWeight: 950, lineHeight: 1.1, marginBottom: 24, color: '#0f172a', letterSpacing: '-1.5px' }}>
                                Membentuk <span style={{ color: 'var(--primary)' }}>Muballigh Prefesional Religius</span> yang Memiliki 29 Karakter Luhur.
                            </h2>
                            <p style={{ fontSize: '18px', lineHeight: 1.8, color: '#475569', whiteSpace: 'pre-line', fontWeight: 500 }}>
                                {profil?.content || "Pondok Pesantren Kutubisittah Burhan Albana Lampung mencetak generasi unggul yang berkarakter luhur dan mendalami sunnah melalui kurikulum yang terintegrasi."}
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Fitur Section */}
            <section id="fitur" style={{ padding: '120px 0', background: '#f4f7f5' }}>
                <div className="container">
                    <div style={{ textAlign: 'center', maxWidth: 700, margin: '0 auto 64px' }}>
                        <div className="section-label" style={{ marginBottom: 16 }}>EKOSISTEM DIGITAL</div>
                        <h2 style={{ fontSize: 'clamp(28px, 4vw, 40px)', fontWeight: 950, letterSpacing: '-1px' }}>Layanan Terpadu & Modern.</h2>
                        <p style={{ color: '#64748b', fontSize: 18, marginTop: 12 }}>Satu platform untuk semua kebutuhan manajemen pendidikan pesantren.</p>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 24 }}>
                        {features.slice(0, 6).map((f, i) => (
                            <div key={i} className="feature-card" style={{ 
                                padding: 32, 
                                borderRadius: 32, 
                                background: 'white', 
                                border: '1px solid #e2e8f0',
                                transition: 'all 0.3s ease',
                                cursor: 'default'
                            }}>
                                <div style={{ width: 56, height: 56, borderRadius: 16, background: '#f0fdf4', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 24, color: '#22c55e' }}>
                                    <f.icon size={28} strokeWidth={1.5} />
                                </div>
                                <h3 style={{ fontSize: 20, fontWeight: 900, marginBottom: 12, color: '#0f172a' }}>{f.title}</h3>
                                <p style={{ fontSize: 15, color: '#64748b', lineHeight: 1.7, fontWeight: 500 }}>{f.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Visi Misi */}
            <section style={{ padding: '100px 0', background: 'white' }}>
                <div className="container">
                    <div className="responsive-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 32 }}>
                        <div style={{ padding: 48, borderRadius: 48, background: '#f8fafc', border: '1px solid #f1f5f9' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24 }}>
                                <div style={{ width: 48, height: 48, borderRadius: 12, background: 'var(--primary)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <Globe size={24} />
                                </div>
                                <h3 style={{ fontSize: 28, fontWeight: 950, letterSpacing: '-1px' }}>Visi</h3>
                            </div>
                            <div style={{ fontSize: 17, lineHeight: 1.8, color: '#475569', fontWeight: 500 }}>{visi?.content}</div>
                        </div>
                        <div style={{ padding: 48, borderRadius: 48, background: '#f8fafc', border: '1px solid #f1f5f9' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24 }}>
                                <div style={{ width: 48, height: 48, borderRadius: 12, background: 'var(--primary)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <Shield size={24} />
                                </div>
                                <h3 style={{ fontSize: 28, fontWeight: 950, letterSpacing: '-1px' }}>Misi</h3>
                            </div>
                            <div style={{ fontSize: 17, lineHeight: 1.8, color: '#475569', fontWeight: 500 }}>{misi?.content}</div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Warta */}
            <section id="berita" style={{ padding: '100px 0', background: '#f8fafc' }}>
                <div className="container">
                    <div className="section-label" style={{ marginBottom: 12 }}>KABAR PESANTREN</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 40, flexWrap: 'wrap', gap: 20 }}>
                        <h2 style={{ fontSize: 'clamp(32px, 4vw, 40px)', fontWeight: 950, letterSpacing: '-1px' }}>Update Terbaru.</h2>
                    </div>
                    
                    {beritaItems.length > 0 ? (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 32 }}>
                            {beritaItems.map((item, i) => (
                                <div key={i} className="berita-card" style={{ background: '#fff', borderRadius: 32, padding: 32, border: '1px solid #e2e8f0', boxShadow: '0 4px 20px rgba(0,0,0,0.02)' }}>
                                    <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--primary)', marginBottom: 16, textTransform: 'uppercase' }}>PENGUMUMAN</div>
                                    <h3 style={{ fontSize: 22, fontWeight: 900, marginBottom: 16, lineHeight: 1.3, color: '#0f172a' }}>{item.title}</h3>
                                    <p style={{ fontSize: 15, color: '#64748b', lineHeight: 1.7, fontWeight: 500 }}>{item.content.substring(0, 120)}...</p>
                                    <div style={{ marginTop: 24, padding: '12px 0', borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--primary)' }}>Baca Selengkapnya →</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div style={{ padding: 80, textAlign: 'center', background: '#fff', borderRadius: 40, border: '1px solid #e2e8f0' }}>
                            <div style={{ fontSize: 40, marginBottom: 20 }}>📰</div>
                            <p style={{ color: '#94a3b8', fontSize: 18, fontWeight: 600 }}>Belum ada pengumuman terbaru saat ini.</p>
                        </div>
                    )}
                </div>
            </section>

            {/* Footer */}
            <footer style={{ background: '#0f172a', color: '#94a3b8', padding: '100px 0 40px' }}>
                <div className="container">
                    <div className="responsive-grid" style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr 1fr 1.5fr', gap: '64px', marginBottom: 80 }}>
                        <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24 }}>
                                <div style={{ background: 'white', padding: 10, borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <img src="/LOGO.png" alt="Logo" style={{ width: 56, height: 56, objectFit: 'contain' }} />
                                </div>
                                <div>
                                    <div style={{ fontSize: 24, fontWeight: 950, color: '#fff', letterSpacing: '-1px' }}>MyAlbana</div>
                                    <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--primary)', letterSpacing: '0.1em' }}>ISLAMIC BOARDING SCHOOL</div>
                                </div>
                            </div>
                            <p style={{ fontSize: 14, lineHeight: 1.8, maxWidth: 300 }}>Mencetak generus unggul melalui perpaduan kurikulum klasik dan teknologi modern untuk masa depan yang beradab.</p>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 24, fontSize: 13 }}>
                                <a href="https://instagram.com/Hb.metro_" target="_blank" rel="noreferrer" style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'inherit', textDecoration: 'none' }}>
                                    <Instagram size={16} /> <span>Hb.metro_</span>
                                </a>
                                <a href="https://facebook.com/ponpesburhanalbana" target="_blank" rel="noreferrer" style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'inherit', textDecoration: 'none' }}>
                                    <Facebook size={16} /> <span>ponpes Burhan albana</span>
                                </a>
                                <a href="https://youtube.com/@Hbmetro" target="_blank" rel="noreferrer" style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'inherit', textDecoration: 'none' }}>
                                    <Youtube size={16} /> <span>Hb metro</span>
                                </a>
                                <a href="https://tiktok.com/@pphbburhanalbana" target="_blank" rel="noreferrer" style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'inherit', textDecoration: 'none' }}>
                                    <MessageCircle size={16} /> <span>pphbburhanalbana</span>
                                </a>
                            </div>
                        </div>
                        <div>
                            <h4 style={{ fontSize: 12, fontWeight: 900, color: '#fff', letterSpacing: '2px', marginBottom: 24, textTransform: 'uppercase' }}>Kanal Pintas</h4>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 14, fontSize: 14 }}>
                                <a href="#hero" className="footer-link">Beranda</a>
                                <a href="#tentang" className="footer-link">Profil Lulusan</a>
                                <a href="#fitur" className="footer-link">Layanan Akademik</a>
                                <a href="#berita" className="footer-link">Kabar Terbaru</a>
                            </div>
                        </div>
                        <div>
                            <h4 style={{ fontSize: 12, fontWeight: 900, color: '#fff', letterSpacing: '2px', marginBottom: 24, textTransform: 'uppercase' }}>Kontak Resmi</h4>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 16, fontSize: 13 }}>
                                <div>
                                    <div style={{ color: '#fff', fontWeight: 800, marginBottom: 4 }}>Saiful Bahruni</div>
                                    <div style={{ opacity: 0.7 }}>0823-7693-6354</div>
                                </div>
                                <div>
                                    <div style={{ color: '#fff', fontWeight: 800, marginBottom: 4 }}>Setiaji</div>
                                    <div style={{ opacity: 0.7 }}>0813-6727-5732</div>
                                </div>
                            </div>
                        </div>
                        <div>
                            <h4 style={{ fontSize: 12, fontWeight: 900, color: '#fff', letterSpacing: '2px', marginBottom: 24, textTransform: 'uppercase' }}>Alamat</h4>
                            <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                                <MapPin size={20} color="var(--primary)" />
                                <span style={{ fontSize: 13, lineHeight: 1.7 }}>
                                    Pondok Pesantren Burhan Al Bana Lampung (LDII), Pujoasri, Kec. Trimurjo, Kabupaten Lampung Tengah, Lampung
                                </span>
                            </div>
                        </div>
                    </div>
                    <div style={{ borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: 40, textAlign: 'center', fontSize: 12, opacity: 0.5, fontWeight: 600 }}>
                        © 2026 Burhan Albana Islamic Boarding School. All Rights Reserved. Terintegrasi dengan Sistem Keamanan MyAlbana Cloud.
                    </div>
                </div>
            </footer>

            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@200;300;400;500;600;700;800&display=swap');
                
                :root {
                    font-family: 'Plus Jakarta Sans', sans-serif;
                }

                .container { width: 100%; max-width: 1240px; margin: 0 auto; padding: 0 40px; }
                .section-label { font-size: 12px; font-weight: 900; letter-spacing: 0.15em; color: var(--primary); text-transform: uppercase; }
                
                .nav-item { 
                    color: #475569; 
                    text-decoration: none; 
                    fontSize: 14; 
                    font-weight: 700; 
                    transition: all 0.3s ease;
                }
                .nav-item:hover { color: var(--primary); }

                .hero-btn:hover { transform: translateY(-4px) scale(1.02); filter: brightness(1.1); }
                
                .feature-card:hover {
                    transform: translateY(-8px);
                    box-shadow: 0 30px 60px rgba(0,0,0,0.08);
                    border-color: var(--primary);
                }

                .berita-card { transition: all 0.3s ease; cursor: pointer; }
                .berita-card:hover { transform: translateY(-5px); box-shadow: 0 20px 40px rgba(0,0,0,0.05); }

                .footer-link { color: inherit; text-decoration: none; transition: all 0.3s ease; }
                .footer-link:hover { color: #fff; padding-left: 5px; }

                .mobile-toggle { display: none; }

                @media (max-width: 1000px) {
                    .container { padding: 0 24px; }
                    .nav-links { display: none !important; }
                    .mobile-toggle { display: flex !important; }
                    .responsive-grid { grid-template-columns: 1fr !important; gap: 40px !important; text-align: center; }
                    .responsive-grid div { display: flex; flex-direction: column; align-items: center; text-align: center; }
                    footer .responsive-grid { grid-template-columns: 1fr 1fr !important; gap: 40px; }
                }

                @media (max-width: 640px) {
                    .container { padding: 0 20px; }
                    footer .responsive-grid { grid-template-columns: 1fr !important; }
                }

                @keyframes fadeIn {
                    from { opacity: 0; transform: translateY(10px); }
                    to { opacity: 1; transform: translateY(0); }
                }
            `}</style>
        </div>
    );
}
