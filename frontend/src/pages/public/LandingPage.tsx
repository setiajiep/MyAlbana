import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { landingService } from '../../services/services';
import {
    MapPin, 
    Instagram, Facebook, Youtube, MessageCircle, BookOpen, Award,
    Target, Compass, Sparkles, CheckCircle2, Rocket, Quote
} from 'lucide-react';
import type { LandingContent } from '../../types/models';

const parseMisiItems = (rawContent?: string): string[] => {
    if (!rawContent || !rawContent.trim()) {
        return [
            "Menyelenggarakan pendidikan Al-Qur'an dan kutubisittah secara sistematis dan terstruktur.",
            "Membentuk karakter santri yang berakhlakul karimah, mandiri, dan berjiwa kepemimpinan.",
            "Mengembangkan potensi keilmuan agama dan wawasan umum santri secara seimbang.",
            "Membangun lingkungan pesantren yang kondusif, asri, dan berlandaskan tuntunan sunnah."
        ];
    }

    const lines = rawContent.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    const cleaned = lines.map(line => line.replace(/^(\d+[\.\)]|-|\*)\s*/, '').trim()).filter(Boolean);
    return cleaned.length > 0 ? cleaned : [rawContent.trim()];
};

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

    return (
        <div style={{ backgroundColor: '#fff', color: '#1e293b', scrollBehavior: 'smooth', overflowX: 'hidden' }}>
            {/* Header / Navbar */}
            <nav style={{
                position: 'fixed', top: 0, left: 0, right: 0, zIndex: 1000,
                background: scrolled ? 'rgba(255, 255, 255, 0.9)' : 'transparent',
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
                        <a href="#visi-misi" className="nav-item">Visi &amp; Misi</a>
                        <a href="#berita" className="nav-item">Warta</a>
                        <div style={{ width: 1, height: 24, background: 'rgba(0,0,0,0.1)', margin: '0 8px' }}></div>
                        <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 800, textDecoration: 'none', fontSize: 14 }}>Login</Link>
                        <Link to="/daftar" className="btn btn-primary" style={{ 
                            borderRadius: 12, 
                            padding: '10px 24px', 
                            fontWeight: 800, 
                            fontSize: 14,
                            boxShadow: '0 4px 12px rgba(22, 163, 74, 0.2)'
                        }}>Mendaftar</Link>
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
                        <a href="#visi-misi" onClick={() => setIsMenuOpen(false)} style={{ fontSize: 32, fontWeight: 900, color: '#0f172a', textDecoration: 'none', letterSpacing: '-1px' }}>Visi &amp; Misi</a>
                        <a href="#berita" onClick={() => setIsMenuOpen(false)} style={{ fontSize: 32, fontWeight: 900, color: '#0f172a', textDecoration: 'none', letterSpacing: '-1px' }}>Warta</a>
                    </div>
                    <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
                        <Link to="/login" className="btn" style={{ borderRadius: 16, padding: 20, background: '#f1f5f9', fontWeight: 800 }}>Login</Link>
                        <Link to="/daftar" className="btn btn-primary" style={{ borderRadius: 16, padding: 20, fontWeight: 800 }}>Mendaftar</Link>
                    </div>
                </div>
            )}

            {/* Hero Section */}
            <section id="hero" style={{
                minHeight: '100vh',
                paddingTop: 'clamp(110px, 16vh, 160px)',
                paddingBottom: '80px',
                display: 'flex',
                alignItems: 'center',
                position: 'relative',
                overflow: 'hidden'
            }}>
                <div style={{
                    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
                    background: `linear-gradient(180deg, rgba(255,255,255,0.75) 0%, rgba(248,250,252,0.85) 100%), url("/masjid-luar-2.jpg")`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                    filter: 'blur(3px)',
                    transform: 'scale(1.08)',
                    zIndex: 1
                }}></div>
                <div className="container" style={{ textAlign: 'center', position: 'relative', zIndex: 2 }}>
                    
                    {/* Welcome Header Tag */}
                    <div style={{ display: 'inline-flex', alignItems: 'center', padding: '6px 22px', borderRadius: 100, background: 'rgba(22, 163, 74, 0.08)', border: '1px solid rgba(22, 163, 74, 0.2)', marginBottom: 16 }}>
                        <span style={{ fontSize: 'clamp(13px, 2vw, 15px)', fontWeight: 800, color: 'var(--primary)', letterSpacing: '0.12em', textTransform: 'uppercase' }}>
                            Selamat Datang di
                        </span>
                    </div>
                    
                    {/* Subtitle Institution Name */}
                    <div style={{ 
                        fontSize: 'clamp(22px, 4.5vw, 32px)', 
                        fontWeight: 800, 
                        color: '#334155', 
                        marginBottom: 12, 
                        lineHeight: 1.3,
                        letterSpacing: '-0.02em'
                    }}>
                        Pondok Pesantren Kutubisittah
                    </div>
                    
                    {/* Main Title */}
                    <h1 style={{ 
                        fontSize: 'clamp(44px, 10vw, 92px)', 
                        fontWeight: 950, 
                        lineHeight: 0.92, 
                        letterSpacing: '-0.05em', 
                        marginBottom: 32, 
                        color: '#0f172a'
                    }}>
                        <span style={{ 
                            background: 'linear-gradient(135deg, #16a34a 0%, #15803d 100%)',
                            WebkitBackgroundClip: 'text',
                            WebkitTextFillColor: 'transparent'
                        }}>BURHAN</span> ALBANA
                    </h1>

                    {/* Motto Showcase Executive Card */}
                    <div style={{ 
                        maxWidth: 780, 
                        margin: '0 auto 40px',
                        padding: '24px 28px',
                        borderRadius: 24,
                        background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgba(240, 253, 244, 0.9) 100%)',
                        backdropFilter: 'blur(20px)',
                        border: '1.5px solid rgba(22, 163, 74, 0.25)',
                        boxShadow: '0 20px 45px -12px rgba(22, 163, 74, 0.15), 0 0 0 1px rgba(255, 255, 255, 0.8) inset',
                        textAlign: 'center'
                    }}>
                        {/* Dual Motto Layout */}
                        <div style={{ 
                            display: 'grid', 
                            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', 
                            gap: 16,
                            alignItems: 'stretch'
                        }}>
                            {/* Motto Pillar 1 */}
                            <div style={{
                                padding: '20px 18px',
                                borderRadius: 18,
                                background: '#ffffff',
                                border: '1px solid rgba(22, 163, 74, 0.18)',
                                boxShadow: '0 6px 20px rgba(0,0,0,0.03)',
                                display: 'flex',
                                alignItems: 'center',
                                gap: 14,
                                transition: 'all 0.3s ease'
                            }}>
                                <div style={{
                                    width: 44,
                                    height: 44,
                                    borderRadius: 12,
                                    background: 'linear-gradient(135deg, #16a34a, #15803d)',
                                    color: 'white',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    boxShadow: '0 6px 14px rgba(22, 163, 74, 0.25)',
                                    flexShrink: 0
                                }}>
                                    <BookOpen size={22} />
                                </div>
                                <div style={{
                                    fontSize: 'clamp(15px, 2.2vw, 18px)',
                                    fontWeight: 850,
                                    color: '#0f172a',
                                    lineHeight: 1.3,
                                    textAlign: 'left'
                                }}>
                                    Mengkaji &amp; Mengamalkan Sunnah
                                </div>
                            </div>

                            {/* Motto Pillar 2 */}
                            <div style={{
                                padding: '20px 18px',
                                borderRadius: 18,
                                background: '#ffffff',
                                border: '1px solid rgba(217, 119, 6, 0.2)',
                                boxShadow: '0 6px 20px rgba(0,0,0,0.03)',
                                display: 'flex',
                                alignItems: 'center',
                                gap: 14,
                                transition: 'all 0.3s ease'
                            }}>
                                <div style={{
                                    width: 44,
                                    height: 44,
                                    borderRadius: 12,
                                    background: 'linear-gradient(135deg, #d97706, #b45309)',
                                    color: 'white',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    boxShadow: '0 6px 14px rgba(217, 119, 6, 0.25)',
                                    flexShrink: 0
                                }}>
                                    <Award size={22} />
                                </div>
                                <div style={{
                                    fontSize: 'clamp(15px, 2.2vw, 18px)',
                                    fontWeight: 850,
                                    color: '#0f172a',
                                    lineHeight: 1.3,
                                    textAlign: 'left'
                                }}>
                                    Menerampilkan 29 Karakter Luhur
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div style={{ display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap' }}>
                        <Link to="/login" className="btn btn-primary hero-btn" style={{ 
                            padding: '18px 48px', 
                            borderRadius: 16, 
                            fontSize: 16, 
                            fontWeight: 900, 
                            minWidth: 180,
                            boxShadow: '0 15px 35px rgba(22, 163, 74, 0.3)'
                        }}>
                            Login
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
                            Mendaftar
                        </Link>
                    </div>
                </div>

                {/* Decorative Scroll Down Indicator */}
                <div style={{ 
                    position: 'absolute', bottom: 30, left: '50%', transform: 'translateX(-50%)',
                    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
                    opacity: scrolled ? 0 : 0.6, transition: 'all 0.3s ease'
                }}>
                    <div style={{ width: 1, height: 36, background: 'linear-gradient(to bottom, var(--primary), transparent)' }}></div>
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
                                Membentuk <span style={{ color: 'var(--primary)' }}>Muballigh Profesional Religius</span> yang Memiliki 29 Karakter Luhur.
                            </h2>
                            <p style={{ fontSize: '18px', lineHeight: 1.8, color: '#475569', whiteSpace: 'pre-line', fontWeight: 500 }}>
                                {profil?.content || "Pondok Pesantren Kutubisittah Burhan Albana Lampung mencetak generasi unggul yang berkarakter luhur dan mendalami sunnah melalui kurikulum yang terintegrasi."}
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Visi Misi Section */}
            <section id="visi-misi" style={{ padding: '100px 0', background: 'linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%)', position: 'relative', overflow: 'hidden' }}>
                {/* Decorative Background Accents */}
                <div style={{
                    position: 'absolute', top: '-10%', right: '-5%', width: '450px', height: '450px',
                    borderRadius: '50%', background: 'radial-gradient(circle, rgba(22, 163, 74, 0.07) 0%, rgba(255,255,255,0) 70%)',
                    pointerEvents: 'none'
                }} />
                <div style={{
                    position: 'absolute', bottom: '-10%', left: '-5%', width: '450px', height: '450px',
                    borderRadius: '50%', background: 'radial-gradient(circle, rgba(2, 132, 199, 0.07) 0%, rgba(255,255,255,0) 70%)',
                    pointerEvents: 'none'
                }} />

                <div className="container" style={{ position: 'relative', zIndex: 1 }}>
                    <div style={{ textAlign: 'center', maxWidth: 720, margin: '0 auto 60px' }}>
                        <div className="section-label" style={{
                            marginBottom: 14, display: 'inline-flex', alignItems: 'center', gap: 6,
                            padding: '6px 18px', borderRadius: 999, background: 'rgba(22, 163, 74, 0.1)',
                            color: 'var(--primary)', fontWeight: 800, fontSize: 13, letterSpacing: '0.05em'
                        }}>
                            <Sparkles size={14} /> PRINSIP & LANDASAN
                        </div>
                        <h2 style={{ fontSize: 'clamp(32px, 4.5vw, 42px)', fontWeight: 950, letterSpacing: '-1.5px', color: '#0f172a', lineHeight: 1.2, marginTop: 4 }}>
                            Visi & Misi Utama Pesantren.
                        </h2>
                        <p style={{ fontSize: 16, color: '#64748b', marginTop: 12, lineHeight: 1.7, fontWeight: 500 }}>
                            Pijakan dan langkah strategis Pondok Pesantren Burhan Albana dalam mencetak generasi Qur'ani berilmu dan berakhlak mulia.
                        </p>
                    </div>

                    <div className="responsive-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 32, alignItems: 'stretch' }}>
                        
                        {/* Visi Card */}
                        <div className="visi-misi-card" style={{
                            padding: '44px 40px', borderRadius: 36, background: '#ffffff',
                            border: '1px solid #e2e8f0', boxShadow: '0 10px 30px rgba(15, 23, 42, 0.03)',
                            display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
                            position: 'relative', overflow: 'hidden', transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
                        }}>
                            {/* Accent Top Border Bar */}
                            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 6, background: 'linear-gradient(90deg, #16a34a 0%, #22c55e 100%)' }} />
                            
                            <div>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                                        <div style={{
                                            width: 52, height: 52, borderRadius: 16,
                                            background: 'linear-gradient(135deg, #16a34a 0%, #15803d 100%)',
                                            color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                            boxShadow: '0 8px 20px rgba(22, 163, 74, 0.3)'
                                        }}>
                                            <Target size={26} />
                                        </div>
                                        <div>
                                            <span style={{ fontSize: 12, fontWeight: 800, textTransform: 'uppercase', color: '#16a34a', letterSpacing: '0.08em' }}>CITA-CITA UTAMA</span>
                                            <h3 style={{ fontSize: 28, fontWeight: 950, letterSpacing: '-1px', color: '#0f172a', margin: 0 }}>Visi</h3>
                                        </div>
                                    </div>
                                    <div style={{ padding: '6px 14px', borderRadius: 99, background: '#f0fdf4', color: '#16a34a', fontSize: 13, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                                        <Compass size={14} /> Goal
                                    </div>
                                </div>

                                <div style={{ position: 'relative', background: '#f8fafc', padding: 28, borderRadius: 24, border: '1px solid #f1f5f9', marginBottom: 28 }}>
                                    <Quote size={32} style={{ position: 'absolute', top: 16, right: 16, color: '#cbd5e1', opacity: 0.4 }} />
                                    <p style={{
                                        fontSize: 17, lineHeight: 1.8, color: '#334155', fontWeight: 600,
                                        position: 'relative', zIndex: 1, margin: 0, whiteSpace: 'pre-line'
                                    }}>
                                        {visi?.content || "Menjadi lembaga pendidikan Islam terkemuka yang melahirkan generasi Qur'ani, berilmu mandiri, berakhlak mulia, dan unggul dalam penguasaan Kitab Kuning serta sunnah."}
                                    </p>
                                </div>
                            </div>

                            {/* Visi Key Pillars */}
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 12 }}>
                                <span style={{ padding: '8px 16px', borderRadius: 99, background: 'rgba(22, 163, 74, 0.08)', color: '#15803d', fontSize: 13, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                                    <CheckCircle2 size={15} /> Generasi Qur'ani
                                </span>
                                <span style={{ padding: '8px 16px', borderRadius: 99, background: 'rgba(22, 163, 74, 0.08)', color: '#15803d', fontSize: 13, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                                    <CheckCircle2 size={15} /> Karakter Luhur
                                </span>
                                <span style={{ padding: '8px 16px', borderRadius: 99, background: 'rgba(22, 163, 74, 0.08)', color: '#15803d', fontSize: 13, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                                    <CheckCircle2 size={15} /> Keilmuan Mandiri
                                </span>
                            </div>
                        </div>

                        {/* Misi Card */}
                        <div className="visi-misi-card" style={{
                            padding: '44px 40px', borderRadius: 36, background: '#ffffff',
                            border: '1px solid #e2e8f0', boxShadow: '0 10px 30px rgba(15, 23, 42, 0.03)',
                            display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
                            position: 'relative', overflow: 'hidden', transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
                        }}>
                            {/* Accent Top Border Bar */}
                            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 6, background: 'linear-gradient(90deg, #0284c7 0%, #38bdf8 100%)' }} />

                            <div>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                                        <div style={{
                                            width: 52, height: 52, borderRadius: 16,
                                            background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                                            color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                            boxShadow: '0 8px 20px rgba(2, 132, 199, 0.3)'
                                        }}>
                                            <Rocket size={26} />
                                        </div>
                                        <div>
                                            <span style={{ fontSize: 12, fontWeight: 800, textTransform: 'uppercase', color: '#0284c7', letterSpacing: '0.08em' }}>LANGKAH STRATEGIS</span>
                                            <h3 style={{ fontSize: 28, fontWeight: 950, letterSpacing: '-1px', color: '#0f172a', margin: 0 }}>Misi</h3>
                                        </div>
                                    </div>
                                    <div style={{ padding: '6px 14px', borderRadius: 99, background: '#f0f9ff', color: '#0284c7', fontSize: 13, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                                        <Award size={14} /> Action
                                    </div>
                                </div>

                                {/* Formatted Mission List */}
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                                    {parseMisiItems(misi?.content).map((item, idx) => (
                                        <div key={idx} style={{
                                            display: 'flex', alignItems: 'flex-start', gap: 14,
                                            padding: '16px 20px', borderRadius: 20, background: '#f8fafc',
                                            border: '1px solid #f1f5f9', transition: 'all 0.2s ease'
                                        }}>
                                            <div className="misi-item-badge" style={{
                                                minWidth: 28, height: 28, borderRadius: 10,
                                                background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                                                color: 'white', fontWeight: 800, fontSize: 12,
                                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                boxShadow: '0 4px 10px rgba(2, 132, 199, 0.2)', marginTop: 2,
                                                transition: 'transform 0.2s ease'
                                            }}>
                                                {String(idx + 1).padStart(2, '0')}
                                            </div>
                                            <p style={{ margin: 0, fontSize: 15, lineHeight: 1.6, color: '#334155', fontWeight: 550, flex: 1 }}>
                                                {item}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                    </div>
                </div>
            </section>

            {/* Warta Section */}
            <section id="berita" style={{ padding: '100px 0', background: 'white' }}>
                <div className="container">
                    <div className="section-label" style={{ marginBottom: 12 }}>KABAR PESANTREN</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 40, flexWrap: 'wrap', gap: 20 }}>
                        <h2 style={{ fontSize: 'clamp(32px, 4vw, 40px)', fontWeight: 950, letterSpacing: '-1px' }}>Update Terbaru.</h2>
                    </div>
                    
                    {beritaItems.length > 0 ? (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 32 }}>
                            {beritaItems.map((item, i) => (
                                <div key={i} className="berita-card" style={{ background: '#f8fafc', borderRadius: 32, padding: 32, border: '1px solid #e2e8f0', boxShadow: '0 4px 20px rgba(0,0,0,0.02)' }}>
                                    <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--primary)', marginBottom: 16, textTransform: 'uppercase' }}>PENGUMUMAN</div>
                                    <h3 style={{ fontSize: 22, fontWeight: 900, marginBottom: 16, lineHeight: 1.3, color: '#0f172a' }}>{item.title}</h3>
                                    <p style={{ fontSize: 15, color: '#64748b', lineHeight: 1.7, fontWeight: 500 }}>{item.content.substring(0, 120)}...</p>
                                    <div style={{ marginTop: 24, padding: '12px 0', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--primary)' }}>Baca Selengkapnya →</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div style={{ padding: 80, textAlign: 'center', background: '#f8fafc', borderRadius: 40, border: '1px solid #e2e8f0' }}>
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
                                <a href="#tentang" className="footer-link">Profil</a>
                                <a href="#visi-misi" className="footer-link">Visi &amp; Misi</a>
                                <a href="#berita" className="footer-link">Warta Terbaru</a>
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
                @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@200;300;400;500;600;700;800;900&display=swap');
                
                :root {
                    font-family: 'Plus Jakarta Sans', sans-serif;
                }

                .container { width: 100%; max-width: 1240px; margin: 0 auto; padding: 0 40px; }
                .section-label { font-size: 12px; font-weight: 900; letter-spacing: 0.15em; color: var(--primary); text-transform: uppercase; }
                
                .nav-item { 
                    color: #475569; 
                    text-decoration: none; 
                    font-size: 14px; 
                    font-weight: 700; 
                    transition: all 0.3s ease;
                }
                .nav-item:hover { color: var(--primary); }

                .hero-btn:hover { transform: translateY(-4px) scale(1.02); filter: brightness(1.1); }
                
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
