import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { landingService } from '../../services/services';
import {
    Users, GraduationCap, BookOpen,
    ArrowRight, CheckCircle2,
    Globe, Shield, MapPin, Phone, Mail,
    ClipboardList, BookMarked, Settings, UserPlus,
    Calendar, ExternalLink
} from 'lucide-react';
import type { LandingContent } from '../../types/models';

export function LandingPage() {
    const [contents, setContents] = useState<LandingContent[]>([]);

    const [isMenuOpen, setIsMenuOpen] = useState(false);

    useEffect(() => {
        landingService.getAll().then(setContents).catch(() => { });
    }, []);

    const getContent = (key: string) => contents.find(c => c.section_key === key);
    const profil = getContent('profil');
    const visiMisi = getContent('visi_misi');
    const infoPendaftaran = getContent('info_pendaftaran');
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
        <div style={{ backgroundColor: '#fff', color: 'var(--text-primary)', scrollBehavior: 'smooth' }}>
            {/* Header / Navbar */}
            <nav style={{
                position: 'fixed', top: 0, left: 0, right: 0, zIndex: 1000,
                background: 'rgba(255, 255, 255, 0.95)', backdropFilter: 'blur(10px)',
                borderBottom: '1px solid var(--border-light)',
                transition: 'var(--transition)'
            }}>
                <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 80 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                        <img src="/LOGO.png" alt="MyAlbana Logo" style={{ width: 44, height: 44, objectFit: 'contain' }} />
                        <div>
                            <div className="logo-text" style={{ color: 'var(--primary)', fontWeight: 800, fontSize: 22, letterSpacing: '-0.5px' }}>MyAlbana</div>
                            <div className="logo-subtext" style={{ color: 'var(--text-secondary)', fontSize: 11, fontWeight: 700, letterSpacing: '0.5px' }}>IBSMS SYSTEM</div>
                        </div>
                    </div>

                    {/* Desktop Links */}
                    <div className="nav-links" style={{ display: 'flex', alignItems: 'center', gap: 32 }}>
                        <a href="#hero" style={{ color: 'var(--text-primary)', textDecoration: 'none', fontSize: 15, fontWeight: 600 }}>Beranda</a>
                        <a href="#tentang" style={{ color: 'var(--text-secondary)', textDecoration: 'none', fontSize: 15, fontWeight: 500 }}>Profil</a>
                        <a href="#fitur" style={{ color: 'var(--text-secondary)', textDecoration: 'none', fontSize: 15, fontWeight: 500 }}>Fitur</a>
                        <a href="#berita" style={{ color: 'var(--text-secondary)', textDecoration: 'none', fontSize: 15, fontWeight: 500 }}>Berita</a>
                        <Link to="/login" className="btn btn-ghost" style={{ fontWeight: 600 }}>Masuk</Link>
                        <Link to="/daftar" className="btn btn-primary" style={{ borderRadius: 10, padding: '10px 24px' }}>Daftar Santri</Link>
                    </div>

                    {/* Mobile Menu Toggle */}
                    <button className="mobile-toggle" onClick={() => setIsMenuOpen(!isMenuOpen)} style={{ background: 'none', border: 'none', color: 'var(--text-primary)', display: 'none' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                            <div style={{ width: 24, height: 2, background: 'currentColor', transition: '0.3s', transform: isMenuOpen ? 'rotate(45deg) translate(5px, 5px)' : 'none' }}></div>
                            <div style={{ width: 24, height: 2, background: 'currentColor', opacity: isMenuOpen ? 0 : 1, transition: '0.3s' }}></div>
                            <div style={{ width: 24, height: 2, background: 'currentColor', transition: '0.3s', transform: isMenuOpen ? 'rotate(-45deg) translate(5px, -5px)' : 'none' }}></div>
                        </div>
                    </button>
                </div>

            </nav>

            {/* Mobile Menu Backdrop & Panel */}
            <div style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: 'white',
                zIndex: 999,
                padding: '100px 24px 40px',
                display: isMenuOpen ? 'flex' : 'none',
                flexDirection: 'column',
                gap: 24,
                boxShadow: '0 20px 40px rgba(0,0,0,0.1)',
                overflowY: 'auto',
                height: '100dvh', // Use dynamic viewport height
                maxHeight: '100dvh'
            }}>
                <a href="#hero" onClick={() => setIsMenuOpen(false)} style={{ fontSize: 24, fontWeight: 700, color: 'var(--text-primary)', flexShrink: 0 }}>Beranda</a>
                <a href="#tentang" onClick={() => setIsMenuOpen(false)} style={{ fontSize: 24, fontWeight: 700, color: 'var(--text-secondary)', flexShrink: 0 }}>Profil</a>
                <a href="#fitur" onClick={() => setIsMenuOpen(false)} style={{ fontSize: 24, fontWeight: 700, color: 'var(--text-secondary)', flexShrink: 0 }}>Fitur</a>
                <a href="#berita" onClick={() => setIsMenuOpen(false)} style={{ fontSize: 24, fontWeight: 700, color: 'var(--text-secondary)', flexShrink: 0 }}>Berita</a>
                <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '12px 0', flexShrink: 0 }} />
                <Link to="/login" className="btn btn-ghost btn-lg" style={{ width: '100%', fontSize: 20, flexShrink: 0 }}>Masuk Portal</Link>
                <Link to="/daftar" className="btn btn-primary btn-lg" style={{ width: '100%', fontSize: 20, flexShrink: 0 }}>Daftar Santri Baru</Link>
            </div>

            {/* Section 1: Hero */}
            <section id="hero" style={{
                paddingTop: 160, paddingBottom: 80,
                background: 'linear-gradient(135deg, #f8fafc 0%, #eff6ff 100%)',
                position: 'relative', overflow: 'hidden'
            }} className="hero-section">
                <div className="container" style={{ textAlign: 'center', maxWidth: 900, margin: '0 auto', position: 'relative', zIndex: 2 }}>
                    <div style={{
                        display: 'inline-flex', alignItems: 'center', gap: 8, padding: '8px 16px',
                        background: 'rgba(22, 163, 74, 0.08)', borderRadius: 100,
                        color: 'var(--primary)', fontSize: 13, fontWeight: 700, marginBottom: 32
                    }}>
                        Islamic Boarding School Management System
                    </div>
                    <h1 className="hero-title" style={{ fontSize: 64, fontWeight: 900, lineHeight: 1.1, marginBottom: 24, color: '#1e293b' }}>
                        Pondok Pesantren <br />
                        <span style={{ color: 'var(--primary)' }}>Burhan Albana</span>
                    </h1>
                    <p className="hero-desc" style={{ fontSize: 20, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 48, maxWidth: 700, margin: '0 auto 48px' }}>
                        Satu platform digital terpadu untuk efisiensi manajemen, transparansi akademik,
                        dan kemajuan pendidikan santri di era modern.
                    </p>
                    <div className="hero-btns" style={{ display: 'flex', gap: 16, justifyContent: 'center' }}>
                        <Link to="/login" className="btn btn-primary btn-lg" style={{ height: 58, padding: '0 36px', borderRadius: 12, fontSize: 16 }}>
                            Masuk Portal <ArrowRight size={20} style={{ marginLeft: 10 }} />
                        </Link>
                        <Link to="/daftar" className="btn btn-ghost btn-lg" style={{ height: 58, padding: '0 36px', borderRadius: 12, fontSize: 16 }}>
                            Daftar Santri Baru
                        </Link>
                    </div>
                </div>
            </section>

            {/* Section 2: Tentang Pesantren */}
            <section id="tentang" style={{ padding: '100px 0', background: 'white' }} className="section-padding">
                <div className="container">
                    <div className="responsive-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 80, alignItems: 'center' }}>
                        <div>
                            <div style={{
                                width: 60, height: 4, background: 'var(--primary)', marginBottom: 24
                            }} />
                            <h2 style={{ fontSize: 36, fontWeight: 800, marginBottom: 24, color: '#1e293b' }}>
                                Profil Pesantren & MyAlbana
                            </h2>
                            <div style={{ fontSize: 16, lineHeight: 1.8, color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: 20 }}>
                                <p>
                                    {profil?.content || 'Pondok Pesantren Burhan Albana adalah lembaga pendidikan formal dan non-formal yang berfokus pada pembentukan karakter Qurani dan penguasaan ilmu agama (Tafaqquh Fiddin) yang relevan dengan perkembangan zaman.'}
                                </p>
                                <p>
                                    <strong>MyAlbana</strong> hadir sebagai solusi digital untuk mendukung visi pesantren dalam menciptakan tata kelola pendidikan yang modern. Sistem ini mengintegrasikan seluruh aspek dari kehadiran santri hingga evaluasi kurikulum kitab secara real-time.
                                </p>
                            </div>
                        </div>
                        <div style={{ position: 'relative' }} className="image-wrapper">
                            <div style={{
                                background: '#f1f5f9', borderRadius: 32, height: 450,
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                padding: 60, boxShadow: 'var(--shadow-medium)'
                            }} className="image-container-inner">
                                <img src="/LOGO.png" alt="Pesantren Illustration" style={{ width: '100%', maxWidth: 280, filter: 'drop-shadow(0 20px 30px rgba(0,0,0,0.1))' }} />
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Section 3: Fitur Sistem */}
            <section id="fitur" style={{ padding: '100px 0', background: '#f8fafc' }} className="section-padding">
                <div className="container">
                    <div style={{ textAlign: 'center', marginBottom: 64 }}>
                        <h2 style={{ fontSize: 32, fontWeight: 800, marginBottom: 16 }}>Fitur Utama MyAlbana</h2>
                        <p style={{ color: 'var(--text-secondary)', fontSize: 16 }}>Ekosistem digital lengkap untuk seluruh warga pesantren.</p>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 30 }}>
                        {features.map((f, i) => (
                            <div key={i} style={{
                                background: 'white', padding: 32, borderRadius: 20,
                                border: '1px solid var(--border-light)', boxShadow: 'var(--shadow-soft)',
                                transition: 'var(--transition)'
                            }} className="feature-card">
                                <div style={{
                                    width: 56, height: 56, borderRadius: 14, background: 'var(--primary-glow)',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    color: 'var(--primary)', marginBottom: 24
                                }}>
                                    <f.icon size={28} />
                                </div>
                                <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 12 }}>{f.title}</h3>
                                <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6 }}>{f.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Section 4: Visi Misi */}
            <section style={{ padding: '100px 0', background: 'var(--primary)', color: 'white' }} className="section-padding">
                <div className="container">
                    <div style={{ textAlign: 'center', marginBottom: 64 }}>
                        <h2 style={{ fontSize: 40, fontWeight: 900, color: 'white' }}>Visi & Misi Kami</h2>
                    </div>
                    <div className="responsive-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 60 }}>
                        <div style={{ background: 'rgba(255,255,255,0.1)', padding: 48, borderRadius: 24, backdropFilter: 'blur(10px)' }} className="vision-card">
                            <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24 }}>
                                <Globe size={40} />
                                <h3 style={{ fontSize: 28, fontWeight: 800, color: 'white' }}>Visi</h3>
                            </div>
                            <p style={{ fontSize: 18, lineHeight: 1.8 }}>
                                {visiMisi?.title || "Menjadi lembaga pendidikan Islam unggulan yang melahirkan generasi hafidz, alim, dan berakhlak mulia melalui perpaduan tradisi dan teknologi."}
                            </p>
                        </div>
                        <div style={{ background: 'rgba(255,255,255,0.1)', padding: 48, borderRadius: 24, backdropFilter: 'blur(10px)' }} className="vision-card">
                            <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24 }}>
                                <Shield size={40} />
                                <h3 style={{ fontSize: 28, fontWeight: 800, color: 'white' }}>Misi</h3>
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 16, fontSize: 16, lineHeight: 1.7 }}>
                                {visiMisi?.content || (
                                    <>
                                        <div style={{ display: 'flex', gap: 12 }}>
                                            <CheckCircle2 size={20} style={{ flexShrink: 0 }} />
                                            <span>Menyelenggarakan pendidikan tahfidz Al-Quran dan kajian kitab kuning secara intensif.</span>
                                        </div>
                                        <div style={{ display: 'flex', gap: 12 }}>
                                            <CheckCircle2 size={20} style={{ flexShrink: 0 }} />
                                            <span>Mengembangkan sistem manajemen pendidikan modern untuk monitoring santri.</span>
                                        </div>
                                        <div style={{ display: 'flex', gap: 12 }}>
                                            <CheckCircle2 size={20} style={{ flexShrink: 0 }} />
                                            <span>Membekali santri dengan wawasan global dan keterampilan abad-21.</span>
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Section 5: Pendaftaran Santri */}
            <section id="pendaftaran" style={{ padding: '100px 0', background: 'white' }} className="section-padding">
                <div className="container">
                    <div style={{
                        background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
                        padding: 80, borderRadius: 32, color: 'white', textAlign: 'center'
                    }} className="promo-banner">
                        <h2 style={{ fontSize: 40, fontWeight: 900, marginBottom: 24, color: 'white' }}>Penerimaan Santri Baru</h2>
                        <p style={{ fontSize: 18, color: 'rgba(255,255,255,0.7)', marginBottom: 48, maxWidth: 640, margin: '0 auto 48px' }}>
                            {infoPendaftaran?.content || 'Pendaftaran kini dapat dilakukan secara online. Bergabunglah menjadi bagian dari keluarga besar Pondok Pesantren Burhan Albana.'}
                        </p>
                        <Link to="/daftar" className="btn btn-primary btn-lg" style={{ height: 64, padding: '0 48px', borderRadius: 16, fontSize: 18, fontWeight: 800 }}>
                            Daftar Sekarang
                        </Link>
                    </div>
                </div>
            </section>

            {/* Section 6: Berita */}
            <section id="berita" style={{ padding: '100px 0', background: '#f8fafc' }} className="section-padding">
                <div className="container">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 48 }} className="news-header">
                        <div>
                            <h2 style={{ fontSize: 32, fontWeight: 800, marginBottom: 12 }}>Warta Pesantren</h2>
                            <p style={{ color: 'var(--text-secondary)' }}>Berita dan pengumuman terbaru dari kami.</p>
                        </div>
                        <button className="btn btn-ghost" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            Lihat Semua <ArrowRight size={16} />
                        </button>
                    </div>
                    {beritaItems.length > 0 ? (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 32 }}>
                            {beritaItems.map((item, i) => (
                                <div key={i} style={{ background: 'white', borderRadius: 20, overflow: 'hidden', boxShadow: 'var(--shadow-soft)' }}>
                                    <div style={{ height: 200, background: '#e2e8f0', backgroundImage: item.image_url ? `url(${item.image_url})` : 'none', backgroundSize: 'cover', backgroundPosition: 'center' }} />
                                    <div style={{ padding: 24 }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-muted)', fontSize: 12, marginBottom: 12 }}>
                                            <Calendar size={14} /> {new Date(item.updated_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                                        </div>
                                        <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 12, lineHeight: 1.4 }}>{item.title}</h3>
                                        <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 20 }}>
                                            {item.content.length > 120 ? item.content.substring(0, 120) + '...' : item.content}
                                        </p>
                                        <button style={{ color: 'var(--primary)', fontWeight: 700, background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontSize: 14 }}>
                                            Baca Selengkapnya <ExternalLink size={14} />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div style={{ textAlign: 'center', padding: '60px', background: 'white', borderRadius: 20, border: '1px dashed var(--border)' }}>
                            <p style={{ color: 'var(--text-secondary)' }}>Belum ada warta terbaru saat ini.</p>
                        </div>
                    )}
                </div>
            </section>

            {/* Footer */}
            <footer style={{ background: '#0f172a', color: 'rgba(255,255,255,0.6)', padding: '80px 0 40px' }} className="footer-padding">
                <div className="container">
                    <div className="footer-grid" style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1.5fr', gap: 60, marginBottom: 80 }}>
                        <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 24 }}>
                                <img src="/LOGO.png" alt="MyAlbana Logo" style={{ width: 44, height: 44, objectFit: 'contain', filter: 'brightness(0) invert(1)' }} />
                                <div>
                                    <div style={{ color: 'white', fontWeight: 800, fontSize: 24 }}>MyAlbana</div>
                                    <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: 10, fontWeight: 700 }}>IBSMS SYSTEM</div>
                                </div>
                            </div>
                            <p style={{ fontSize: 15, lineHeight: 1.8 }}>
                                Solusi cerdas manajemen ekosistem pesantren yang modern, terintegrasi, dan mencerahkan.
                            </p>
                        </div>
                        <div>
                            <h4 style={{ color: 'white', fontWeight: 700, marginBottom: 24, fontSize: 16 }}>Tautan</h4>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                                <Link to="/login" style={{ color: 'inherit', textDecoration: 'none', fontSize: 14 }}>Login Portal</Link>
                                <Link to="/daftar" style={{ color: 'inherit', textDecoration: 'none', fontSize: 14 }}>Pendaftaran Santri</Link>
                                <a href="#tentang" style={{ color: 'inherit', textDecoration: 'none', fontSize: 14 }}>Profil Pesantren</a>
                                <a href="#fitur" style={{ color: 'inherit', textDecoration: 'none', fontSize: 14 }}>Fitur Sistem</a>
                            </div>
                        </div>
                        <div>
                            <h4 style={{ color: 'white', fontWeight: 700, marginBottom: 24, fontSize: 16 }}>Kebijakan</h4>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                                <div style={{ fontSize: 14 }}>Privasi Santri</div>
                                <div style={{ fontSize: 14 }}>Persyaratan Admisi</div>
                                <div style={{ fontSize: 14 }}>Kontak Admin</div>
                                <div style={{ fontSize: 14 }}>FAQ</div>
                            </div>
                        </div>
                        <div>
                            <h4 style={{ color: 'white', fontWeight: 700, marginBottom: 24, fontSize: 16 }}>Lokasi & Kontak</h4>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                                <div style={{ display: 'flex', gap: 12 }}>
                                    <MapPin size={20} style={{ flexShrink: 0 }} />
                                    <span style={{ fontSize: 14 }}>Jl. Raya Pesantren, Pondok Pesantren Burhan Albana, Indonesia</span>
                                </div>
                                <div style={{ display: 'flex', gap: 12 }}>
                                    <Phone size={20} style={{ flexShrink: 0 }} />
                                    <span style={{ fontSize: 14 }}>+62 812-xxxx-xxxx</span>
                                </div>
                                <div style={{ display: 'flex', gap: 12 }}>
                                    <Mail size={20} style={{ flexShrink: 0 }} />
                                    <span style={{ fontSize: 14 }}>admin@burhanalbana.com</span>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div style={{ borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: 40, textAlign: 'center', fontSize: 13 }}>
                        © 2026 MyAlbana. Developed for Pondok Pesantren Burhan Albana. All rights reserved.
                    </div>
                </div>
            </footer>

            <style>{`
                .container { width: 100%; max-width: 1200px; margin: 0 auto; padding: 0 24px; }
                .nav-links { display: flex; }
                .mobile-toggle { display: none !important; }
                
                @media (max-width: 1024px) {
                    .nav-links { display: none !important; }
                    .mobile-toggle { display: block !important; }
                    .responsive-grid { grid-template-columns: 1fr !important; gap: 40px !important; }
                    .hero-title { font-size: 48px !important; }
                    .footer-grid { grid-template-columns: 1fr 1fr !important; }
                }

                @media (max-width: 768px) {
                    .container { padding: 0 16px; }
                    .hero-section { padding-top: 120px !important; padding-bottom: 60px !important; }
                    .hero-title { font-size: 32px !important; line-height: 1.2 !important; }
                    .hero-desc { font-size: 16px !important; margin-bottom: 32px !important; }
                    .hero-btns { flex-direction: column; gap: 12px !important; }
                    .hero-btns .btn { width: 100%; height: 50px !important; }
                    
                    .section-padding { padding: 60px 0 !important; }
                    .footer-padding { padding: 60px 0 30px !important; }
                    .footer-grid { grid-template-columns: 1fr !important; gap: 40px !important; }
                    
                    .promo-banner { padding: 40px 20px !important; border-radius: 20px !important; }
                    .promo-banner h2 { font-size: 24px !important; }
                    .promo-banner p { font-size: 14px !important; }
                    
                    .feature-card { padding: 24px !important; }
                    .vision-card { padding: 32px 20px !important; }
                    
                    .image-container-inner { height: 260px !important; padding: 30px !important; }
                    
                    .news-header { flex-direction: column; align-items: flex-start !important; gap: 16px; }
                    .news-header .btn { align-self: flex-start; }
                    
                    .logo-text { font-size: 18px !important; }
                    .logo-subtext { font-size: 9px !important; }
                }

                @media (max-width: 380px) {
                    .hero-title { font-size: 28px !important; }
                    .logo-text { font-size: 16px !important; }
                    .logo-subtext { display: none; }
                }
            `}</style>
        </div>
    );
}
