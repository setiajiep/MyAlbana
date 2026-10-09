import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { landingService } from '../../services/services';
import {
    MapPin, Instagram, Facebook, Youtube, MessageCircle,
    BookOpen, Award, Target, Compass, Sparkles, CheckCircle2,
    Rocket, Quote, ChevronRight, ShieldCheck, HeartHandshake,
    Building2, Users, CalendarCheck, HelpCircle, ArrowUpRight,
    GraduationCap, ChevronDown, Clock, Activity
} from 'lucide-react';
import type { LandingContent } from '../../types/models';

const parseMisiItems = (rawContent?: string): string[] => {
    if (!rawContent || !rawContent.trim()) {
        return [
            "Menyelenggarakan pendidikan Al-Qur'an dan Kutubus Sittah secara sistematis dan terstruktur.",
            "Membentuk karakter santri yang berakhlakul karimah, mandiri, dan berjiwa kepemimpinan.",
            "Mengembangkan potensi keilmuan agama dan wawasan santri secara seimbang.",
            "Membangun lingkungan pesantren yang kondusif, asri, dan berlandaskan tuntunan sunnah."
        ];
    }
    const lines = rawContent.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    const cleaned = lines.map(line => line.replace(/^(\d+[\.\)]|-|\*|✅)\s*/, '').trim()).filter(Boolean);
    return cleaned.length > 0 ? cleaned : [rawContent.trim()];
};

export function LandingPage() {
    const [contents, setContents] = useState<LandingContent[]>([]);
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const [openFaq, setOpenFaq] = useState<number | null>(null);

    useEffect(() => {
        const handleScroll = () => setScrolled(window.scrollY > 20);
        window.addEventListener('scroll', handleScroll);
        landingService.getAll().then(setContents).catch(() => { });
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    const getContent = (key: string) => contents.find(c => c.section_key === key);

    const profil = getContent('profil');
    const visi = getContent('visi');
    const misi = getContent('misi');
    const beritaItems = contents.filter(c => c.section_key === 'berita' && c.is_active);

    const dewanGuru = [
        {
            nama: "Ust. Saiful Bahruni",
            peran: "Pengasuh Pondok & Pengampu Hadits",
            deskripsi: "Membimbing kajian sanad hadits, pembinaan ta'lim santri harian, serta pengayoman adab dan akhlakul karimah di pondok.",
            inisial: "SB"
        },
        {
            nama: "Ust. Setiaji Eka Putra",
            peran: "Dewan Asatidz & Pembina Karakter",
            deskripsi: "Membina implementasi 29 Karakter Luhur, pemantauan kurikulum terobosan, serta tata kelola sistem ekosistem santri.",
            inisial: "SE"
        },
        {
            nama: "Ust. Zurdan",
            peran: "Dewan Asatidz Pengampu Hadits",
            deskripsi: "Pengampu halaqah talaqqi hadits Kutubus Sittah, bimbingan tartil bacaan matan, dan pembiasaan pemahaman makna kata.",
            inisial: "ZD"
        },
        {
            nama: "Ust. Fajrin",
            peran: "Dewan Asatidz Pengampu Hadits",
            deskripsi: "Pengampu sesi terobosan hadits, pemantauan target halaman harian santri, serta penguatan hafalan dalil praktis.",
            inisial: "FJ"
        }
    ];

    const jadwalSesi = [
        {
            sesi: "Sesi Fajar",
            waktu: "Ba'da Subuh — 06.30 WIB",
            fokus: "Tahsin Al-Qur'an & Makna Hadits Pagi",
            badge: "Fajar"
        },
        {
            sesi: "Sesi Pagi",
            waktu: "08.00 — 11.00 WIB",
            fokus: "Kajian Terobosan Utama Kutubus Sittah",
            badge: "Pagi"
        },
        {
            sesi: "Sesi Siang",
            waktu: "13.30 — 15.00 WIB",
            fokus: "Sorogan, Pendalaman Makna & Catatan Santri",
            badge: "Siang"
        },
        {
            sesi: "Sesi Malam",
            waktu: "20.00 — 22.00 WIB",
            fokus: "Muthala'ah, Pemantapan Dalil & Evaluasi Target",
            badge: "Malam"
        }
    ];

    const faqs = [
        {
            q: "Siapa yang dapat mendaftar sebagai santri di Pondok Pesantren Burhan Albana?",
            a: "Pendaftaran terbuka bagi generasi muda yang memiliki kemauan kuat menimba ilmu Al-Qur'an dan Sunnah, baik yang sudah berstatus muballigh maupun lulusan yang ingin memperdalam hadits Kutubus Sittah."
        },
        {
            q: "Bagaimana sistem kurikulum yang diajarkan?",
            a: "Kurikulum mengintegrasikan pengkajian hadits Kutubus Sittah secara talaqqi bersanad, tahfidz Al-Qur'an, pembinaan 29 Karakter Luhur, dan pemantauan capaian target santri berbasis cloud MyAlbana."
        },
        {
            q: "Apakah legalitas Pondok Pesantren Burhan Albana resmi terdaftar?",
            a: "Ya, resmi berbadan hukum di bawah Yayasan Burhan Albana Badri dengan SK Kemenkumham RI No. AHU-0006326.AH.01.04.Tahun 2022 (Pendirian: 22 Januari 2019) dan terafiliasi dengan LDII."
        },
        {
            q: "Fasilitas apa saja yang disediakan bagi santri?",
            a: "Santri mendapatkan asrama representatif, masjid jami yang luas, ruang KBM kondusif, sarana olahraga futsal dan sepak bola, serta wisma tamu untuk kunjungan keluarga."
        }
    ];

    return (
        <div className="landing-wrapper">
            {/* Header / Navbar */}
            <nav className={`navbar-root ${scrolled ? 'navbar-scrolled' : ''}`}>
                <div className="nav-container">
                    <div className="brand-logo-wrap">
                        <img src="/LOGO.png" alt="Logo Burhan Albana" className="brand-logo-img" />
                        <div className="brand-titles">
                            <span className="brand-main">MyAlbana</span>
                            <span className="brand-sub">PONPES BURHAN ALBANA</span>
                        </div>
                    </div>

                    {/* Desktop Navigation Links */}
                    <div className="nav-menu-desktop">
                        <a href="#hero" className="nav-link">Beranda</a>
                        <a href="#keunggulan" className="nav-link">Keunggulan</a>
                        <a href="#profil" className="nav-link">Profil</a>
                        <a href="#asatidz" className="nav-link">Dewan Asatidz</a>
                        <a href="#jadwal" className="nav-link">Jadwal Ta'lim</a>
                        <a href="#fasilitas" className="nav-link">Fasilitas</a>
                        <a href="#kegiatan" className="nav-link">Aktivitas</a>
                        <a href="#alur-pendaftaran" className="nav-link">Alur Masuk</a>
                        <div className="nav-divider"></div>
                        <Link to="/login" className="nav-btn-login">Login</Link>
                        <Link to="/daftar" className="nav-btn-register">
                            Daftar Santri <ArrowUpRight size={16} />
                        </Link>
                    </div>

                    {/* Mobile Hamburger Toggle */}
                    <button
                        className="mobile-hamburger-btn"
                        onClick={() => setIsMenuOpen(!isMenuOpen)}
                        aria-label="Toggle Menu"
                    >
                        <div className="hamburger-bar"></div>
                        <div className="hamburger-bar short"></div>
                        <div className="hamburger-bar"></div>
                    </button>
                </div>
            </nav>

            {/* Mobile Drawer Overlay */}
            {isMenuOpen && (
                <div className="mobile-drawer">
                    <div className="drawer-header">
                        <div className="brand-logo-wrap">
                            <img src="/LOGO.png" alt="Logo" className="brand-logo-img-sm" />
                            <span className="brand-main-sm">MyAlbana</span>
                        </div>
                        <button className="drawer-close-btn" onClick={() => setIsMenuOpen(false)}>×</button>
                    </div>
                    <div className="drawer-links">
                        <a href="#hero" onClick={() => setIsMenuOpen(false)}>Beranda</a>
                        <a href="#keunggulan" onClick={() => setIsMenuOpen(false)}>Keunggulan</a>
                        <a href="#profil" onClick={() => setIsMenuOpen(false)}>Profil Pesantren</a>
                        <a href="#asatidz" onClick={() => setIsMenuOpen(false)}>Dewan Asatidz</a>
                        <a href="#jadwal" onClick={() => setIsMenuOpen(false)}>Jadwal Ta'lim</a>
                        <a href="#fasilitas" onClick={() => setIsMenuOpen(false)}>Fasilitas</a>
                        <a href="#kegiatan" onClick={() => setIsMenuOpen(false)}>Aktivitas &amp; Olahraga</a>
                        <a href="#alur-pendaftaran" onClick={() => setIsMenuOpen(false)}>Alur Masuk</a>
                        <a href="#faq" onClick={() => setIsMenuOpen(false)}>FAQ</a>
                    </div>
                    <div className="drawer-actions">
                        <Link to="/login" className="btn-mobile-login" onClick={() => setIsMenuOpen(false)}>Login Portal</Link>
                        <Link to="/daftar" className="btn-mobile-register" onClick={() => setIsMenuOpen(false)}>Daftar Santri Baru</Link>
                    </div>
                </div>
            )}

            {/* Hero Section */}
            <section id="hero" className="hero-section">
                <div className="hero-mesh-glow"></div>
                <div className="hero-container">
                    <div className="hero-grid">
                        {/* Hero Left Content */}
                        <div className="hero-content-col">
                            <div className="hero-badge">
                                <Sparkles size={16} className="badge-sparkle" />
                                <span>YAYASAN BURHAN ALBANA BADRI • SK KEMENKUMHAM RI 2022</span>
                            </div>

                            <h1 className="hero-headline">
                                Membina Muballigh <span className="headline-gradient">Qur'ani, Unggul &amp; Mandiri</span>
                            </h1>

                            <p className="hero-lead">
                                Pondok Pesantren Kutubus Sittah Burhan Albana memadukan pengkajian hadits shahih bersanad, adab 29 Karakter Luhur, dan pemantauan sistem pacing target santri modern.
                            </p>

                            <div className="hero-cta-group">
                                <Link to="/daftar" className="hero-btn-primary">
                                    <span>Pendaftaran Santri Baru</span>
                                    <ChevronRight size={18} />
                                </Link>
                                <a href="#asatidz" className="hero-btn-secondary">
                                    <span>Kenali Dewan Asatidz</span>
                                </a>
                            </div>

                            {/* Trust Stats Counter */}
                            <div className="hero-trust-row">
                                <div className="trust-item">
                                    <div className="trust-icon-box bg-green">
                                        <BookOpen size={20} />
                                    </div>
                                    <div>
                                        <div className="trust-number">6 Kitab Induk</div>
                                        <div className="trust-label">Kutubus Sittah Bersanad</div>
                                    </div>
                                </div>
                                <div className="trust-item">
                                    <div className="trust-icon-box bg-amber">
                                        <Award size={20} />
                                    </div>
                                    <div>
                                        <div className="trust-number">29 Adab Luhur</div>
                                        <div className="trust-label">Internalisasi Karakter Santri</div>
                                    </div>
                                </div>
                                <div className="trust-item">
                                    <div className="trust-icon-box bg-blue">
                                        <ShieldCheck size={20} />
                                    </div>
                                    <div>
                                        <div className="trust-number">Est. 2019</div>
                                        <div className="trust-label">Resmi SK Kemenkumham 2022</div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Hero Right Visual Showcase */}
                        <div className="hero-visual-col">
                            <div className="visual-card-wrap">
                                <div className="visual-image-container">
                                    <img
                                        src="/images/masjid.jpg"
                                        alt="Masjid Pondok Pesantren Burhan Albana"
                                        className="visual-main-img"
                                    />
                                    <div className="visual-overlay"></div>
                                </div>

                                {/* Floating Glass Badge 1: Location */}
                                <div className="floating-glass-badge badge-top-right">
                                    <div className="f-badge-icon bg-green">
                                        <MapPin size={18} />
                                    </div>
                                    <div>
                                        <div className="f-badge-title">Trimurjo, Lampung Tengah</div>
                                        <div className="f-badge-sub">Lingkungan Asri &amp; Nyaman</div>
                                    </div>
                                </div>

                                {/* Floating Glass Badge 2: Real Motto */}
                                <div className="floating-glass-badge badge-bottom-left">
                                    <div className="f-badge-icon bg-amber">
                                        <HeartHandshake size={18} />
                                    </div>
                                    <div>
                                        <div className="f-badge-title">Kader Muballigh Tugasan</div>
                                        <div className="f-badge-sub">Berilmu, Bertaqwa &amp; Beradab</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* 4 Core Pillars Section */}
            <section id="keunggulan" className="section-pillars">
                <div className="section-container">
                    <div className="section-header-center">
                        <span className="section-pill-tag">
                            <Award size={14} /> KEUNGGULAN POKOK
                        </span>
                        <h2 className="section-title">Pilar Pembinaan Santri Burhan Albana</h2>
                        <p className="section-desc">
                            Mencetak kader muballigh tangguh berfondasi aqidah kokoh, sanad hadits shahih, dan adab pekerti mulia.
                        </p>
                    </div>

                    <div className="pillars-grid">
                        <div className="pillar-card">
                            <div className="pillar-icon bg-emerald">
                                <BookOpen size={28} />
                            </div>
                            <h3 className="pillar-heading">Kutubus Sittah Bersanad</h3>
                            <p className="pillar-text">
                                Pendalaman 6 kitab hadits induk (Shahih Bukhari, Muslim, Sunan Abi Dawud, At-Tirmidzi, An-Nasa'i, Ibnu Majah) secara talaqqi berurutan.
                            </p>
                        </div>

                        <div className="pillar-card">
                            <div className="pillar-icon bg-amber">
                                <Award size={28} />
                            </div>
                            <h3 className="pillar-heading">29 Karakter Luhur</h3>
                            <p className="pillar-text">
                                Penerapan pembinaan akhlak nyata: rukun, kompak, kerjasama yang baik, jujur, amanah, dan hemat (Mujhid Muzhid).
                            </p>
                        </div>

                        <div className="pillar-card">
                            <div className="pillar-icon bg-sky">
                                <GraduationCap size={28} />
                            </div>
                            <h3 className="pillar-heading">Tahfidz &amp; Makna Al-Qur'an</h3>
                            <p className="pillar-text">
                                Penguasaan bacaan tajwid tartil, kajian tafsir makna perkata, serta hafalan ayat-ayat hukum dan dalil fiqih esensial.
                            </p>
                        </div>

                        <div className="pillar-card">
                            <div className="pillar-icon bg-violet">
                                <Activity size={28} />
                            </div>
                            <h3 className="pillar-heading">Jasmani &amp; Kemandirian</h3>
                            <p className="pillar-text">
                                Mengasah kepemimpinan dakwah, adab bersosial, olahraga fisik rutin (futsal &amp; bola), serta pembentukan mental mandiri.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Profil / Manifesto Section */}
            <section id="profil" className="section-manifesto">
                <div className="section-container">
                    <div className="manifesto-grid">
                        <div className="manifesto-visual-wrap">
                            <img
                                src="/images/gathering.jpg"
                                alt="Kebersamaan Santri Burhan Albana"
                                className="manifesto-img"
                            />
                            <div className="manifesto-badge-card">
                                <div className="m-badge-number">100%</div>
                                <div className="m-badge-text">Fokus Pendidikan &amp; Karakter Dakwah</div>
                            </div>
                        </div>

                        <div className="manifesto-content">
                            <span className="section-pill-tag">
                                <Compass size={14} /> TENTANG KAMI
                            </span>
                            <h2 className="manifesto-title">
                                Menumbuhkan Jiwa Pembelajar yang <span className="highlight-green">Berakhlak &amp; Tangguh</span>
                            </h2>
                            <p className="manifesto-body">
                                {profil?.content || "Pondok Pesantren Burhan Albana berdiri di bawah naungan Yayasan Burhan Albana Badri (Didirikan 22 Januari 2019, SK Kemenkumham RI No. AHU-0006326.AH.01.04.Tahun 2022) berlokasi di Trimurjo, Lampung Tengah. Kami berkomitmen mencetak kader muballigh yang unggul dan mendalami sunnah Rasulullah SAW."}
                            </p>

                            <div className="manifesto-features">
                                <div className="m-feat-item">
                                    <CheckCircle2 size={20} className="check-icon" />
                                    <span>Kurikulum Terpadu Hadits Kutubus Sittah &amp; Al-Qur'an</span>
                                </div>
                                <div className="m-feat-item">
                                    <CheckCircle2 size={20} className="check-icon" />
                                    <span>Internalisasi 29 Karakter Luhur Santri Keseharian</span>
                                </div>
                                <div className="m-feat-item">
                                    <CheckCircle2 size={20} className="check-icon" />
                                    <span>Pemantauan Akademik Cloud Terintegrasi MyAlbana</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Dewan Asatidz Section (Real Data SSOT) */}
            <section id="asatidz" className="section-asatidz">
                <div className="section-container">
                    <div className="section-header-center">
                        <span className="section-pill-tag">
                            <Users size={14} /> DEWAN ASATIDZ &amp; PENGASUH
                        </span>
                        <h2 className="section-title">Dibimbing Langsung Dewan Asatidz Berkompeten</h2>
                        <p className="section-desc">
                            Para pengasuh dan dewan asatidz mengampu pembelajaran talaqqi dengan penuh dedikasi dan pengawasan adab santri.
                        </p>
                    </div>

                    <div className="asatidz-grid">
                        {dewanGuru.map((guru, idx) => (
                            <div key={idx} className="asatidz-card">
                                <div className="asatidz-avatar-badge">
                                    <span>{guru.inisial}</span>
                                </div>
                                <h3 className="asatidz-name">{guru.nama}</h3>
                                <span className="asatidz-role">{guru.peran}</span>
                                <p className="asatidz-desc">{guru.deskripsi}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Jadwal Ta'lim 4 Sesi Harian Section */}
            <section id="jadwal" className="section-schedule">
                <div className="section-container">
                    <div className="section-header-center">
                        <span className="section-pill-tag">
                            <Clock size={14} /> POLA HARIAN TA'LIM
                        </span>
                        <h2 className="section-title">4 Sesi Halaqah Pengajian Terstruktur</h2>
                        <p className="section-desc">
                            Setiap sesi memiliki target capaian halaman (pacing system) untuk memastikan seluruh kitab khatam tepat waktu.
                        </p>
                    </div>

                    <div className="schedule-grid">
                        {jadwalSesi.map((s, idx) => (
                            <div key={idx} className="schedule-card">
                                <div className="schedule-badge">{s.badge}</div>
                                <h3 className="schedule-title">{s.sesi}</h3>
                                <div className="schedule-time">
                                    <Clock size={16} />
                                    <span>{s.waktu}</span>
                                </div>
                                <p className="schedule-focus">{s.fokus}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Visi & Misi Section */}
            <section id="visi-misi" className="section-vision">
                <div className="section-container">
                    <div className="section-header-center">
                        <span className="section-pill-tag">
                            <Sparkles size={14} /> LANDASAN STRATEGIS
                        </span>
                        <h2 className="section-title">Visi &amp; Misi Pesantren</h2>
                        <p className="section-desc">
                            Arah komitmen dan panduan langkah kami dalam mencetak generasi muttaqin yang siap berkontribusi bagi umat dan bangsa.
                        </p>
                    </div>

                    <div className="vision-grid">
                        {/* Visi Box */}
                        <div className="vision-card">
                            <div className="vision-card-header">
                                <div className="v-header-left">
                                    <div className="v-icon-badge bg-emerald">
                                        <Target size={24} />
                                    </div>
                                    <div>
                                        <span className="v-sub">CITA-CITA UTAMA</span>
                                        <h3 className="v-title">Visi</h3>
                                    </div>
                                </div>
                                <span className="v-tag bg-emerald-light">Tujuan Jangka Panjang</span>
                            </div>

                            <div className="v-quote-box">
                                <Quote size={28} className="quote-watermark" />
                                <p className="v-quote-text">
                                    {visi?.content || "Terbentuknya Insan yang Berilmu, Bertaqwa, Berakhlakul Karimah, Unggul dan Mandiri."}
                                </p>
                            </div>

                            <div className="v-pills-row">
                                <span className="pill-check"><CheckCircle2 size={14} /> Berilmu</span>
                                <span className="pill-check"><CheckCircle2 size={14} /> Bertaqwa</span>
                                <span className="pill-check"><CheckCircle2 size={14} /> Berakhlak Mulia</span>
                                <span className="pill-check"><CheckCircle2 size={14} /> Mandiri</span>
                            </div>
                        </div>

                        {/* Misi Box */}
                        <div className="vision-card">
                            <div className="vision-card-header">
                                <div className="v-header-left">
                                    <div className="v-icon-badge bg-sky">
                                        <Rocket size={24} />
                                    </div>
                                    <div>
                                        <span className="v-sub">LANGKAH OPERASIONAL</span>
                                        <h3 className="v-title">Misi</h3>
                                    </div>
                                </div>
                                <span className="v-tag bg-sky-light">Aksi Nyata</span>
                            </div>

                            <div className="misi-list-container">
                                {parseMisiItems(misi?.content).map((item, idx) => (
                                    <div key={idx} className="misi-item-row">
                                        <div className="misi-index">{String(idx + 1).padStart(2, '0')}</div>
                                        <p className="misi-text">{item}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Fasilitas Pesantren Representatif */}
            <section id="fasilitas" className="section-facilities">
                <div className="section-container">
                    <div className="section-header-center">
                        <span className="section-pill-tag">
                            <Building2 size={14} /> SARANA &amp; PRASARANA
                        </span>
                        <h2 className="section-title">Fasilitas Pesantren Representatif</h2>
                        <p className="section-desc">
                            Mendukung kenyamanan santri dalam beribadah, menuntut ilmu, dan beristirahat dengan fasilitas yang bersih dan terawat.
                        </p>
                    </div>

                    <div className="facilities-grid">
                        <div className="facility-card">
                            <div className="fac-img-wrap">
                                <img src="/images/masjid.jpg" alt="Masjid Jami" className="fac-img" />
                                <span className="fac-badge">Masjid Jami</span>
                            </div>
                            <div className="fac-body">
                                <h4>Masjid Pusat Ibadah &amp; Halaqah</h4>
                                <p>Tempat sholat berjamaah lima waktu, pengajian hadits umum, serta halaqah tahsin dan tadarrus santri.</p>
                            </div>
                        </div>

                        <div className="facility-card">
                            <div className="fac-img-wrap">
                                <img src="/images/kbm.jpg" alt="Ruang KBM" className="fac-img" />
                                <span className="fac-badge">Ruang KBM</span>
                            </div>
                            <div className="fac-body">
                                <h4>Kelas Pembelajaran Kondusif</h4>
                                <p>Ruang kelas terstruktur rapi untuk pendalaman Kutubus Sittah dan interaksi aktif santri bersama dewan guru.</p>
                            </div>
                        </div>

                        <div className="facility-card">
                            <div className="fac-img-wrap">
                                <img src="/images/asrama.jpg" alt="Asrama Santri" className="fac-img" />
                                <span className="fac-badge">Asrama Putra</span>
                            </div>
                            <div className="fac-body">
                                <h4>Asrama Bersih &amp; Terjaga</h4>
                                <p>Lingkungan tempat tinggal santri yang asri, mengajarkan kedisiplinan dan kebersihan harian.</p>
                            </div>
                        </div>

                        <div className="facility-card">
                            <div className="fac-img-wrap">
                                <img src="/images/wisma.jpg" alt="Wisma Tamu" className="fac-img" />
                                <span className="fac-badge">Wisma Tamu</span>
                            </div>
                            <div className="fac-body">
                                <h4>Wisma Tamu &amp; Kunjungan Wali</h4>
                                <p>Akomodasi yang nyaman bagi orang tua dan wali santri saat berkunjung ke lingkungan pesantren.</p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Aktivitas Olahraga & Keakraban Santri Section */}
            <section id="kegiatan" className="section-activities">
                <div className="section-container">
                    <div className="section-header-center">
                        <span className="section-pill-tag">
                            <Activity size={14} /> KEBUGARAN &amp; KEAKRABAN
                        </span>
                        <h2 className="section-title">Olahraga &amp; Harmoni Kehidupan Santri</h2>
                        <p className="section-desc">
                            Keseimbangan antara kecerdasan ruhiyah, intelektual hadits, dan kesehatan fisik melalui aktivitas kebersamaan.
                        </p>
                    </div>

                    <div className="activities-grid">
                        <div className="activity-card">
                            <div className="act-img-wrap">
                                <img src="/images/futsal.jpg" alt="Sparing Futsal" className="act-img" />
                                <span className="act-badge">Futsal Santri</span>
                            </div>
                            <div className="act-body">
                                <h4>Sparing Futsal Rutin</h4>
                                <p>Aktivitas kebugaran jasmani mingguan untuk membangun kekompakan, stamina, dan sportivitas.</p>
                            </div>
                        </div>

                        <div className="activity-card">
                            <div className="act-img-wrap">
                                <img src="/images/bola.jpg" alt="Sepak Bola Lapangan" className="act-img" />
                                <span className="act-badge">Sepak Bola</span>
                            </div>
                            <div className="act-body">
                                <h4>Latihan Sepak Bola</h4>
                                <p>Melatih kerja sama tim dan daya juang fisik santri di lapangan hijau yang luas.</p>
                            </div>
                        </div>

                        <div className="activity-card">
                            <div className="act-img-wrap">
                                <img src="/images/karakter.jpg" alt="Keakraban 29 Karakter" className="act-img" />
                                <span className="act-badge">29 Karakter Luhur</span>
                            </div>
                            <div className="act-body">
                                <h4>Halaqah Keakraban Santri</h4>
                                <p>Momen ramah tamah untuk menumbuhkan kerukunan, keterbukaan, dan rasa persaudaraan sesama santri.</p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Alur Pendaftaran Section */}
            <section id="alur-pendaftaran" className="section-admission">
                <div className="section-container">
                    <div className="section-header-center">
                        <span className="section-pill-tag">
                            <CalendarCheck size={14} /> ADMISI SANTRI BARU
                        </span>
                        <h2 className="section-title">4 Langkah Mudah Pendaftaran</h2>
                        <p className="section-desc">
                            Proses admisi transparan dan cepat yang dapat diakses langsung secara digital.
                        </p>
                    </div>

                    <div className="steps-grid">
                        <div className="step-card">
                            <div className="step-circle">1</div>
                            <h4>Isi Biodata Online</h4>
                            <p>Buka laman pendaftaran dan masukkan data diri santri, asal daerah, serta nomor kontak wali.</p>
                        </div>
                        <div className="step-card">
                            <div className="step-circle">2</div>
                            <h4>Validasi Panitia</h4>
                            <p>Tim admin pesantren meninjau data administrasi dan mengonfirmasi jadwal kedatangan/uji bacaan.</p>
                        </div>
                        <div className="step-card">
                            <div className="step-circle">3</div>
                            <h4>Orientasi Santri</h4>
                            <p>Santri tiba di pesantren, pengenalan lingkungan asrama, pembagian kitab, dan penetapan kelas.</p>
                        </div>
                        <div className="step-card">
                            <div className="step-circle">4</div>
                            <h4>Mulai Mondok</h4>
                            <p>Santri resmi mengikuti jadwal ta'lim harian terstruktur dan aktif dalam sistem MyAlbana.</p>
                        </div>
                    </div>

                    <div className="admission-cta-box">
                        <div className="adm-cta-text">
                            <h3>Siap Mendaftarkan Diri atau Putra Anda?</h3>
                            <p>Daftarkan sekarang untuk kuota penerimaan santri periode tahun ajaran ini.</p>
                        </div>
                        <Link to="/daftar" className="adm-cta-button">
                            <span>Daftar Sekarang</span>
                            <ArrowUpRight size={18} />
                        </Link>
                    </div>
                </div>
            </section>

            {/* Warta / Pengumuman Section */}
            {beritaItems.length > 0 && (
                <section id="berita" className="section-news">
                    <div className="section-container">
                        <div className="section-header-center">
                            <span className="section-pill-tag">KABAR TERBARU</span>
                            <h2 className="section-title">Warta Pondok Pesantren</h2>
                        </div>

                        <div className="news-grid">
                            {beritaItems.map((item, i) => (
                                <div key={i} className="news-card">
                                    <div className="news-badge">INFORMASI</div>
                                    <h3 className="news-title">{item.title}</h3>
                                    <p className="news-excerpt">{item.content.substring(0, 130)}...</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {/* FAQ Accordion Section */}
            <section id="faq" className="section-faq">
                <div className="section-container">
                    <div className="section-header-center">
                        <span className="section-pill-tag">
                            <HelpCircle size={14} /> FAQ
                        </span>
                        <h2 className="section-title">Pertanyaan Sering Diajukan</h2>
                        <p className="section-desc">
                            Informasi penting seputar pendaftaran santri baru dan kegiatan belajar mengajar di pondok.
                        </p>
                    </div>

                    <div className="faq-accordion-list">
                        {faqs.map((f, idx) => (
                            <div
                                key={idx}
                                className={`faq-item ${openFaq === idx ? 'faq-item-open' : ''}`}
                                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                            >
                                <div className="faq-question-row">
                                    <span className="faq-q-text">{f.q}</span>
                                    <ChevronDown
                                        size={20}
                                        className={`faq-arrow ${openFaq === idx ? 'rotate-180' : ''}`}
                                    />
                                </div>
                                {openFaq === idx && (
                                    <div className="faq-answer-row">
                                        <p>{f.a}</p>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="footer-root">
                <div className="footer-container">
                    <div className="footer-grid">
                        <div className="footer-col-main">
                            <div className="footer-brand-wrap">
                                <div className="footer-logo-box">
                                    <img src="/LOGO.png" alt="Logo" className="footer-logo-img" />
                                </div>
                                <div>
                                    <div className="footer-brand-title">MyAlbana</div>
                                    <div className="footer-brand-sub">PONPES BURHAN ALBANA</div>
                                </div>
                            </div>
                            <p className="footer-bio">
                                Pondok Pesantren Kutubus Sittah Burhan Albana. Di bawah naungan Yayasan Burhan Albana Badri (SK Kemenkumham RI No. AHU-0006326.AH.01.04.Tahun 2022).
                            </p>
                            <div className="footer-social-links">
                                <a href="https://instagram.com/Hb.metro_" target="_blank" rel="noreferrer" className="social-pill">
                                    <Instagram size={15} /> <span>@Hb.metro_</span>
                                </a>
                                <a href="https://facebook.com/ponpesburhanalbana" target="_blank" rel="noreferrer" className="social-pill">
                                    <Facebook size={15} /> <span>ponpes Burhan albana</span>
                                </a>
                                <a href="https://youtube.com/@Hbmetro" target="_blank" rel="noreferrer" className="social-pill">
                                    <Youtube size={15} /> <span>Hb metro</span>
                                </a>
                                <a href="https://tiktok.com/@pphbburhanalbana" target="_blank" rel="noreferrer" className="social-pill">
                                    <MessageCircle size={15} /> <span>@pphbburhanalbana</span>
                                </a>
                            </div>
                        </div>

                        <div className="footer-col">
                            <h4 className="footer-heading">Menu Pintas</h4>
                            <div className="footer-nav-list">
                                <a href="#hero">Beranda</a>
                                <a href="#keunggulan">Keunggulan</a>
                                <a href="#profil">Profil Pesantren</a>
                                <a href="#asatidz">Dewan Asatidz</a>
                                <a href="#jadwal">Jadwal Ta'lim</a>
                                <a href="#fasilitas">Fasilitas</a>
                                <a href="#alur-pendaftaran">Alur Masuk</a>
                            </div>
                        </div>

                        <div className="footer-col">
                            <h4 className="footer-heading">Kontak Resmi</h4>
                            <div className="footer-contact-list">
                                <div className="contact-person">
                                    <span className="cp-name">Ust. Saiful Bahruni</span>
                                    <span className="cp-phone">0823-7693-6354</span>
                                </div>
                                <div className="contact-person">
                                    <span className="cp-name">Setiaji Eka Putra</span>
                                    <span className="cp-phone">0813-6727-5732</span>
                                </div>
                            </div>
                        </div>

                        <div className="footer-col">
                            <h4 className="footer-heading">Lokasi Pondok</h4>
                            <div className="footer-address-box">
                                <MapPin size={20} className="address-pin-icon" />
                                <span className="address-text">
                                    Pondok Pesantren Burhan Al Bana (LDII), Pujoasri, Kec. Trimurjo, Kabupaten Lampung Tengah, Lampung
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="footer-bottom-bar">
                        <p>© 2026 Pondok Pesantren Burhan Albana. Terintegrasi dengan Ekosistem Digital PT Setiaji Solusi Barokah.</p>
                    </div>
                </div>
            </footer>

            {/* Embedded Responsive Scoped Styles */}
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800;900&display=swap');

                .landing-wrapper {
                    font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
                    background-color: #fafbfc;
                    color: #0f172a;
                    overflow-x: hidden;
                    line-height: 1.6;
                }

                /* Nav Header */
                .navbar-root {
                    position: fixed;
                    top: 0;
                    left: 0;
                    right: 0;
                    z-index: 1000;
                    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                    padding: 16px 0;
                }
                .navbar-scrolled {
                    background: rgba(255, 255, 255, 0.92);
                    backdrop-filter: blur(16px);
                    border-bottom: 1px solid rgba(226, 232, 240, 0.8);
                    padding: 10px 0;
                    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.03);
                }
                .nav-container {
                    max-width: 1240px;
                    margin: 0 auto;
                    padding: 0 32px;
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                }
                .brand-logo-wrap {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                }
                .brand-logo-img {
                    width: 44px;
                    height: 44px;
                    object-fit: contain;
                    filter: drop-shadow(0 4px 8px rgba(22, 163, 74, 0.2));
                }
                .brand-logo-img-sm {
                    width: 36px;
                    height: 36px;
                }
                .brand-titles {
                    display: flex;
                    flex-direction: column;
                }
                .brand-main {
                    font-size: 20px;
                    font-weight: 900;
                    color: #0f172a;
                    line-height: 1.1;
                    letter-spacing: -0.5px;
                }
                .brand-main-sm {
                    font-size: 18px;
                    font-weight: 900;
                }
                .brand-sub {
                    font-size: 9px;
                    font-weight: 800;
                    color: #16a34a;
                    letter-spacing: 0.1em;
                }
                .nav-menu-desktop {
                    display: flex;
                    align-items: center;
                    gap: 18px;
                }
                .nav-link {
                    color: #475569;
                    text-decoration: none;
                    font-size: 13.5px;
                    font-weight: 600;
                    transition: color 0.2s;
                }
                .nav-link:hover {
                    color: #16a34a;
                }
                .nav-divider {
                    width: 1px;
                    height: 20px;
                    background: #e2e8f0;
                    margin: 0 2px;
                }
                .nav-btn-login {
                    color: #0f172a;
                    text-decoration: none;
                    font-size: 13.5px;
                    font-weight: 700;
                    padding: 8px 14px;
                    border-radius: 10px;
                    transition: all 0.2s;
                }
                .nav-btn-login:hover {
                    background: #f1f5f9;
                    color: #16a34a;
                }
                .nav-btn-register {
                    background: #16a34a;
                    color: white;
                    text-decoration: none;
                    font-size: 13.5px;
                    font-weight: 700;
                    padding: 9px 20px;
                    border-radius: 100px;
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                    box-shadow: 0 4px 14px rgba(22, 163, 74, 0.3);
                    transition: all 0.2s;
                }
                .nav-btn-register:hover {
                    background: #15803d;
                    transform: translateY(-1px);
                    box-shadow: 0 6px 18px rgba(22, 163, 74, 0.4);
                }

                .mobile-hamburger-btn {
                    display: none;
                    background: white;
                    border: 1px solid #e2e8f0;
                    padding: 10px;
                    border-radius: 10px;
                    cursor: pointer;
                    flex-direction: column;
                    gap: 4px;
                }
                .hamburger-bar {
                    width: 22px;
                    height: 2px;
                    background: #16a34a;
                    border-radius: 2px;
                }
                .hamburger-bar.short {
                    width: 16px;
                }

                /* Mobile Drawer */
                .mobile-drawer {
                    position: fixed;
                    inset: 0;
                    background: white;
                    z-index: 1100;
                    padding: 28px;
                    display: flex;
                    flex-direction: column;
                    gap: 24px;
                }
                .drawer-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                }
                .drawer-close-btn {
                    background: #f1f5f9;
                    border: none;
                    width: 40px;
                    height: 40px;
                    border-radius: 20px;
                    font-size: 24px;
                    cursor: pointer;
                }
                .drawer-links {
                    display: flex;
                    flex-direction: column;
                    gap: 16px;
                }
                .drawer-links a {
                    font-size: 19px;
                    font-weight: 800;
                    color: #0f172a;
                    text-decoration: none;
                }
                .drawer-actions {
                    margin-top: auto;
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                }
                .btn-mobile-login {
                    text-align: center;
                    padding: 14px;
                    background: #f1f5f9;
                    border-radius: 12px;
                    font-weight: 700;
                    text-decoration: none;
                    color: #0f172a;
                }
                .btn-mobile-register {
                    text-align: center;
                    padding: 14px;
                    background: #16a34a;
                    border-radius: 12px;
                    font-weight: 700;
                    text-decoration: none;
                    color: white;
                }

                /* Hero Section */
                .hero-section {
                    position: relative;
                    padding-top: 130px;
                    padding-bottom: 90px;
                    background: linear-gradient(180deg, #ffffff 0%, #f4fbf6 50%, #fafbfc 100%);
                    overflow: hidden;
                }
                .hero-mesh-glow {
                    position: absolute;
                    top: -150px;
                    right: -150px;
                    width: 600px;
                    height: 600px;
                    background: radial-gradient(circle, rgba(22, 163, 74, 0.12) 0%, rgba(255,255,255,0) 70%);
                    pointer-events: none;
                }
                .hero-container {
                    max-width: 1240px;
                    margin: 0 auto;
                    padding: 0 32px;
                }
                .hero-grid {
                    display: grid;
                    grid-template-columns: 1.15fr 0.85fr;
                    gap: 56px;
                    align-items: center;
                }
                .hero-badge {
                    display: inline-flex;
                    align-items: center;
                    gap: 8px;
                    background: rgba(22, 163, 74, 0.08);
                    border: 1px solid rgba(22, 163, 74, 0.2);
                    padding: 6px 16px;
                    border-radius: 100px;
                    color: #16a34a;
                    font-size: 11.5px;
                    font-weight: 800;
                    letter-spacing: 0.05em;
                    margin-bottom: 20px;
                }
                .badge-sparkle {
                    color: #16a34a;
                }
                .hero-headline {
                    font-size: clamp(34px, 4.5vw, 56px);
                    font-weight: 900;
                    line-height: 1.12;
                    letter-spacing: -0.04em;
                    color: #0f172a;
                    margin-bottom: 20px;
                }
                .headline-gradient {
                    background: linear-gradient(135deg, #16a34a 0%, #0d9488 100%);
                    -webkit-background-clip: text;
                    -webkit-text-fill-color: transparent;
                }
                .hero-lead {
                    font-size: 16.5px;
                    color: #475569;
                    line-height: 1.7;
                    margin-bottom: 32px;
                    max-width: 580px;
                }
                .hero-cta-group {
                    display: flex;
                    gap: 16px;
                    align-items: center;
                    flex-wrap: wrap;
                    margin-bottom: 44px;
                }
                .hero-btn-primary {
                    background: linear-gradient(135deg, #16a34a 0%, #15803d 100%);
                    color: white;
                    text-decoration: none;
                    font-weight: 700;
                    font-size: 15px;
                    padding: 14px 28px;
                    border-radius: 14px;
                    display: inline-flex;
                    align-items: center;
                    gap: 8px;
                    box-shadow: 0 10px 25px rgba(22, 163, 74, 0.3);
                    transition: all 0.2s;
                }
                .hero-btn-primary:hover {
                    transform: translateY(-2px);
                    box-shadow: 0 14px 30px rgba(22, 163, 74, 0.4);
                }
                .hero-btn-secondary {
                    background: white;
                    color: #0f172a;
                    border: 1.5px solid #e2e8f0;
                    text-decoration: none;
                    font-weight: 700;
                    font-size: 15px;
                    padding: 14px 26px;
                    border-radius: 14px;
                    transition: all 0.2s;
                }
                .hero-btn-secondary:hover {
                    background: #f8fafc;
                    border-color: #cbd5e1;
                }

                .hero-trust-row {
                    display: flex;
                    gap: 24px;
                    padding-top: 28px;
                    border-top: 1px solid #e2e8f0;
                    flex-wrap: wrap;
                }
                .trust-item {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                }
                .trust-icon-box {
                    width: 40px;
                    height: 40px;
                    border-radius: 12px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }
                .trust-icon-box.bg-green { background: #dcfce7; color: #16a34a; }
                .trust-icon-box.bg-amber { background: #fef3c7; color: #d97706; }
                .trust-icon-box.bg-blue { background: #e0f2fe; color: #0284c7; }
                .trust-number {
                    font-size: 15px;
                    font-weight: 800;
                    color: #0f172a;
                    line-height: 1.2;
                }
                .trust-label {
                    font-size: 11.5px;
                    color: #64748b;
                    font-weight: 500;
                }

                /* Hero Visual Card */
                .visual-card-wrap {
                    position: relative;
                }
                .visual-image-container {
                    position: relative;
                    border-radius: 32px;
                    overflow: hidden;
                    box-shadow: 0 24px 50px rgba(15, 23, 42, 0.12);
                    border: 6px solid white;
                }
                .visual-main-img {
                    width: 100%;
                    height: 440px;
                    object-fit: cover;
                    display: block;
                    transition: transform 0.5s ease;
                }
                .visual-image-container:hover .visual-main-img {
                    transform: scale(1.03);
                }
                .visual-overlay {
                    position: absolute;
                    inset: 0;
                    background: linear-gradient(180deg, transparent 60%, rgba(15, 23, 42, 0.4) 100%);
                }
                .floating-glass-badge {
                    position: absolute;
                    background: rgba(255, 255, 255, 0.95);
                    backdrop-filter: blur(12px);
                    border: 1px solid rgba(255, 255, 255, 0.8);
                    box-shadow: 0 14px 30px rgba(0, 0, 0, 0.08);
                    padding: 12px 18px;
                    border-radius: 18px;
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    z-index: 10;
                }
                .badge-top-right {
                    top: -16px;
                    right: -16px;
                }
                .badge-bottom-left {
                    bottom: -20px;
                    left: -20px;
                }
                .f-badge-icon {
                    width: 38px;
                    height: 38px;
                    border-radius: 12px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }
                .f-badge-icon.bg-green { background: #dcfce7; color: #16a34a; }
                .f-badge-icon.bg-amber { background: #fef3c7; color: #d97706; }
                .f-badge-title {
                    font-size: 13.5px;
                    font-weight: 800;
                    color: #0f172a;
                }
                .f-badge-sub {
                    font-size: 11px;
                    color: #64748b;
                }

                /* Section Layouts */
                .section-pillars, .section-manifesto, .section-vision,
                .section-facilities, .section-admission, .section-news, .section-faq,
                .section-asatidz, .section-schedule, .section-activities {
                    padding: 90px 0;
                }
                .section-pillars { background: #ffffff; }
                .section-manifesto { background: #fafbfc; }
                .section-asatidz { background: #ffffff; }
                .section-schedule { background: #f4fbf6; }
                .section-vision { background: #ffffff; }
                .section-facilities { background: #fafbfc; }
                .section-activities { background: #ffffff; }
                .section-admission { background: #f8fafc; }
                .section-news { background: #ffffff; }
                .section-faq { background: #f8fafc; }

                .section-container {
                    max-width: 1240px;
                    margin: 0 auto;
                    padding: 0 32px;
                }
                .section-header-center {
                    text-align: center;
                    max-width: 680px;
                    margin: 0 auto 52px;
                }
                .section-pill-tag {
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                    padding: 5px 16px;
                    background: rgba(22, 163, 74, 0.08);
                    color: #16a34a;
                    font-size: 12px;
                    font-weight: 800;
                    letter-spacing: 0.08em;
                    border-radius: 100px;
                    margin-bottom: 12px;
                    text-transform: uppercase;
                }
                .section-title {
                    font-size: clamp(26px, 3.5vw, 38px);
                    font-weight: 900;
                    letter-spacing: -0.03em;
                    color: #0f172a;
                    line-height: 1.2;
                }
                .section-desc {
                    font-size: 15.5px;
                    color: #64748b;
                    margin-top: 10px;
                    line-height: 1.6;
                }

                /* Pillars Grid */
                .pillars-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
                    gap: 28px;
                }
                .pillar-card {
                    background: #ffffff;
                    border: 1px solid #e2e8f0;
                    border-radius: 24px;
                    padding: 32px 28px;
                    box-shadow: 0 8px 24px rgba(15, 23, 42, 0.03);
                    transition: all 0.3s;
                }
                .pillar-card:hover {
                    transform: translateY(-4px);
                    border-color: #86efac;
                    box-shadow: 0 16px 36px rgba(22, 163, 74, 0.08);
                }
                .pillar-icon {
                    width: 56px;
                    height: 56px;
                    border-radius: 16px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    margin-bottom: 22px;
                }
                .pillar-icon.bg-emerald { background: #dcfce7; color: #16a34a; }
                .pillar-icon.bg-amber { background: #fef3c7; color: #d97706; }
                .pillar-icon.bg-sky { background: #e0f2fe; color: #0284c7; }
                .pillar-icon.bg-violet { background: #f3e8ff; color: #7c3aed; }
                .pillar-heading {
                    font-size: 19px;
                    font-weight: 800;
                    color: #0f172a;
                    margin-bottom: 12px;
                }
                .pillar-text {
                    font-size: 14.5px;
                    color: #64748b;
                    line-height: 1.6;
                }

                /* Dewan Asatidz Grid */
                .asatidz-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
                    gap: 28px;
                }
                .asatidz-card {
                    background: white;
                    border: 1px solid #e2e8f0;
                    border-radius: 24px;
                    padding: 32px 24px;
                    text-align: center;
                    box-shadow: 0 8px 24px rgba(15, 23, 42, 0.03);
                    transition: all 0.3s;
                }
                .asatidz-card:hover {
                    transform: translateY(-4px);
                    border-color: #86efac;
                    box-shadow: 0 16px 36px rgba(22, 163, 74, 0.08);
                }
                .asatidz-avatar-badge {
                    width: 64px;
                    height: 64px;
                    border-radius: 20px;
                    background: linear-gradient(135deg, #16a34a 0%, #15803d 100%);
                    color: white;
                    font-size: 22px;
                    font-weight: 900;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    margin: 0 auto 18px;
                    box-shadow: 0 8px 20px rgba(22, 163, 74, 0.25);
                }
                .asatidz-name {
                    font-size: 18px;
                    font-weight: 850;
                    color: #0f172a;
                    margin-bottom: 6px;
                }
                .asatidz-role {
                    font-size: 12px;
                    font-weight: 700;
                    color: #16a34a;
                    display: inline-block;
                    margin-bottom: 14px;
                    text-transform: uppercase;
                    letter-spacing: 0.05em;
                }
                .asatidz-desc {
                    font-size: 13.5px;
                    color: #64748b;
                    line-height: 1.6;
                    margin: 0;
                }

                /* Schedule 4 Sesi Grid */
                .schedule-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
                    gap: 24px;
                }
                .schedule-card {
                    background: white;
                    border: 1px solid #e2e8f0;
                    border-radius: 22px;
                    padding: 28px 24px;
                    position: relative;
                    box-shadow: 0 6px 20px rgba(15, 23, 42, 0.03);
                }
                .schedule-badge {
                    position: absolute;
                    top: 20px;
                    right: 20px;
                    background: #f0fdf4;
                    color: #16a34a;
                    font-size: 11.5px;
                    font-weight: 800;
                    padding: 4px 12px;
                    border-radius: 100px;
                }
                .schedule-title {
                    font-size: 18px;
                    font-weight: 900;
                    color: #0f172a;
                    margin-bottom: 10px;
                }
                .schedule-time {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    color: #0284c7;
                    font-size: 13px;
                    font-weight: 700;
                    margin-bottom: 12px;
                }
                .schedule-focus {
                    font-size: 13.5px;
                    color: #64748b;
                    line-height: 1.6;
                    margin: 0;
                }

                /* Manifesto Grid */
                .manifesto-grid {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 64px;
                    align-items: center;
                }
                .manifesto-visual-wrap {
                    position: relative;
                }
                .manifesto-img {
                    width: 100%;
                    height: 420px;
                    object-fit: cover;
                    border-radius: 28px;
                    box-shadow: 0 20px 40px rgba(0, 0, 0, 0.08);
                }
                .manifesto-badge-card {
                    position: absolute;
                    bottom: -24px;
                    right: 24px;
                    background: #16a34a;
                    color: white;
                    padding: 20px 24px;
                    border-radius: 20px;
                    box-shadow: 0 12px 30px rgba(22, 163, 74, 0.35);
                }
                .m-badge-number {
                    font-size: 28px;
                    font-weight: 900;
                    line-height: 1;
                }
                .m-badge-text {
                    font-size: 12px;
                    font-weight: 600;
                    opacity: 0.9;
                    margin-top: 4px;
                }
                .manifesto-title {
                    font-size: clamp(28px, 4vw, 40px);
                    font-weight: 900;
                    letter-spacing: -0.03em;
                    color: #0f172a;
                    line-height: 1.2;
                    margin-bottom: 20px;
                }
                .highlight-green {
                    color: #16a34a;
                }
                .manifesto-body {
                    font-size: 16px;
                    color: #475569;
                    line-height: 1.7;
                    margin-bottom: 28px;
                    white-space: pre-line;
                }
                .manifesto-features {
                    display: flex;
                    flex-direction: column;
                    gap: 14px;
                }
                .m-feat-item {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    font-size: 15px;
                    font-weight: 700;
                    color: #1e293b;
                }
                .check-icon {
                    color: #16a34a;
                }

                /* Vision Grid */
                .vision-grid {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 36px;
                }
                .vision-card {
                    background: white;
                    border: 1px solid #e2e8f0;
                    border-radius: 28px;
                    padding: 36px;
                    box-shadow: 0 10px 30px rgba(15, 23, 42, 0.03);
                    display: flex;
                    flex-direction: column;
                    justify-content: space-between;
                }
                .vision-card-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: flex-start;
                    margin-bottom: 24px;
                }
                .v-header-left {
                    display: flex;
                    align-items: center;
                    gap: 14px;
                }
                .v-icon-badge {
                    width: 48px;
                    height: 48px;
                    border-radius: 14px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }
                .v-icon-badge.bg-emerald { background: #16a34a; color: white; }
                .v-icon-badge.bg-sky { background: #0284c7; color: white; }
                .v-sub {
                    font-size: 11px;
                    font-weight: 800;
                    letter-spacing: 0.08em;
                    color: #64748b;
                }
                .v-title {
                    font-size: 24px;
                    font-weight: 900;
                    color: #0f172a;
                    margin: 0;
                }
                .v-tag {
                    font-size: 12px;
                    font-weight: 700;
                    padding: 6px 14px;
                    border-radius: 100px;
                }
                .v-tag.bg-emerald-light { background: #f0fdf4; color: #16a34a; }
                .v-tag.bg-sky-light { background: #f0f9ff; color: #0284c7; }
                .v-quote-box {
                    position: relative;
                    background: #f8fafc;
                    border: 1px solid #f1f5f9;
                    padding: 24px;
                    border-radius: 20px;
                    margin-bottom: 24px;
                }
                .quote-watermark {
                    position: absolute;
                    top: 14px;
                    right: 14px;
                    color: #cbd5e1;
                    opacity: 0.5;
                }
                .v-quote-text {
                    font-size: 16px;
                    font-weight: 600;
                    color: #334155;
                    line-height: 1.7;
                    margin: 0;
                }
                .v-pills-row {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 10px;
                }
                .pill-check {
                    background: #f0fdf4;
                    color: #15803d;
                    font-size: 12.5px;
                    font-weight: 700;
                    padding: 6px 14px;
                    border-radius: 100px;
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                }

                .misi-list-container {
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                }
                .misi-item-row {
                    display: flex;
                    gap: 14px;
                    align-items: flex-start;
                    background: #f8fafc;
                    padding: 14px 18px;
                    border-radius: 16px;
                    border: 1px solid #f1f5f9;
                }
                .misi-index {
                    background: #0284c7;
                    color: white;
                    font-size: 11px;
                    font-weight: 800;
                    min-width: 26px;
                    height: 26px;
                    border-radius: 8px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    margin-top: 2px;
                }
                .misi-text {
                    font-size: 14.5px;
                    color: #334155;
                    font-weight: 600;
                    margin: 0;
                    line-height: 1.5;
                }

                /* Facilities Grid */
                .facilities-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
                    gap: 28px;
                }
                .facility-card {
                    background: white;
                    border: 1px solid #e2e8f0;
                    border-radius: 24px;
                    overflow: hidden;
                    box-shadow: 0 8px 24px rgba(15, 23, 42, 0.03);
                    transition: all 0.3s;
                }
                .facility-card:hover {
                    transform: translateY(-4px);
                    box-shadow: 0 16px 36px rgba(0, 0, 0, 0.08);
                }
                .fac-img-wrap {
                    position: relative;
                    height: 200px;
                    overflow: hidden;
                }
                .fac-img {
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                    transition: transform 0.4s ease;
                }
                .facility-card:hover .fac-img {
                    transform: scale(1.05);
                }
                .fac-badge {
                    position: absolute;
                    top: 14px;
                    left: 14px;
                    background: rgba(15, 23, 42, 0.8);
                    color: white;
                    font-size: 11px;
                    font-weight: 700;
                    padding: 4px 12px;
                    border-radius: 100px;
                    backdrop-filter: blur(8px);
                }
                .fac-body {
                    padding: 22px;
                }
                .fac-body h4 {
                    font-size: 17px;
                    font-weight: 800;
                    color: #0f172a;
                    margin-bottom: 8px;
                }
                .fac-body p {
                    font-size: 13.5px;
                    color: #64748b;
                    line-height: 1.5;
                    margin: 0;
                }

                /* Activities Grid */
                .activities-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
                    gap: 28px;
                }
                .activity-card {
                    background: white;
                    border: 1px solid #e2e8f0;
                    border-radius: 24px;
                    overflow: hidden;
                    box-shadow: 0 8px 24px rgba(15, 23, 42, 0.03);
                    transition: all 0.3s;
                }
                .activity-card:hover {
                    transform: translateY(-4px);
                    box-shadow: 0 16px 36px rgba(0, 0, 0, 0.08);
                }
                .act-img-wrap {
                    position: relative;
                    height: 200px;
                    overflow: hidden;
                }
                .act-img {
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                    transition: transform 0.4s ease;
                }
                .activity-card:hover .act-img {
                    transform: scale(1.05);
                }
                .act-badge {
                    position: absolute;
                    top: 14px;
                    left: 14px;
                    background: rgba(22, 163, 74, 0.9);
                    color: white;
                    font-size: 11.5px;
                    font-weight: 700;
                    padding: 4px 12px;
                    border-radius: 100px;
                }
                .act-body {
                    padding: 22px;
                }
                .act-body h4 {
                    font-size: 17px;
                    font-weight: 800;
                    color: #0f172a;
                    margin-bottom: 8px;
                }
                .act-body p {
                    font-size: 13.5px;
                    color: #64748b;
                    line-height: 1.5;
                    margin: 0;
                }

                /* Admission Steps */
                .steps-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
                    gap: 24px;
                    margin-bottom: 50px;
                }
                .step-card {
                    background: white;
                    border: 1px solid #e2e8f0;
                    border-radius: 20px;
                    padding: 28px 22px;
                    text-align: center;
                    position: relative;
                }
                .step-circle {
                    width: 44px;
                    height: 44px;
                    border-radius: 22px;
                    background: #16a34a;
                    color: white;
                    font-size: 18px;
                    font-weight: 900;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    margin: 0 auto 16px;
                    box-shadow: 0 6px 16px rgba(22, 163, 74, 0.3);
                }
                .step-card h4 {
                    font-size: 16px;
                    font-weight: 800;
                    color: #0f172a;
                    margin-bottom: 8px;
                }
                .step-card p {
                    font-size: 13.5px;
                    color: #64748b;
                    line-height: 1.5;
                    margin: 0;
                }

                .admission-cta-box {
                    background: linear-gradient(135deg, #16a34a 0%, #15803d 100%);
                    color: white;
                    border-radius: 24px;
                    padding: 36px 44px;
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    flex-wrap: wrap;
                    gap: 24px;
                    box-shadow: 0 16px 40px rgba(22, 163, 74, 0.25);
                }
                .adm-cta-text h3 {
                    font-size: 24px;
                    font-weight: 900;
                    margin-bottom: 6px;
                }
                .adm-cta-text p {
                    font-size: 14.5px;
                    opacity: 0.9;
                    margin: 0;
                }
                .adm-cta-button {
                    background: white;
                    color: #16a34a;
                    font-weight: 800;
                    font-size: 14.5px;
                    padding: 14px 30px;
                    border-radius: 100px;
                    text-decoration: none;
                    display: inline-flex;
                    align-items: center;
                    gap: 8px;
                    box-shadow: 0 6px 20px rgba(0, 0, 0, 0.1);
                    transition: transform 0.2s;
                }
                .adm-cta-button:hover {
                    transform: translateY(-2px);
                }

                /* News Grid */
                .news-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
                    gap: 28px;
                }
                .news-card {
                    background: white;
                    border: 1px solid #e2e8f0;
                    border-radius: 22px;
                    padding: 28px;
                }
                .news-badge {
                    font-size: 11px;
                    font-weight: 800;
                    color: #16a34a;
                    letter-spacing: 0.05em;
                    margin-bottom: 12px;
                }
                .news-title {
                    font-size: 18px;
                    font-weight: 800;
                    color: #0f172a;
                    margin-bottom: 10px;
                }
                .news-excerpt {
                    font-size: 14px;
                    color: #64748b;
                    line-height: 1.6;
                    margin: 0;
                }

                /* FAQ Accordion */
                .faq-accordion-list {
                    max-width: 800px;
                    margin: 0 auto;
                    display: flex;
                    flex-direction: column;
                    gap: 14px;
                }
                .faq-item {
                    background: white;
                    border: 1px solid #e2e8f0;
                    border-radius: 18px;
                    padding: 20px 24px;
                    cursor: pointer;
                    transition: all 0.2s;
                }
                .faq-item:hover {
                    border-color: #cbd5e1;
                }
                .faq-item-open {
                    border-color: #86efac;
                    box-shadow: 0 6px 20px rgba(22, 163, 74, 0.06);
                }
                .faq-question-row {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    gap: 16px;
                }
                .faq-q-text {
                    font-size: 16px;
                    font-weight: 750;
                    color: #0f172a;
                }
                .faq-arrow {
                    color: #64748b;
                    transition: transform 0.2s;
                }
                .faq-arrow.rotate-180 {
                    transform: rotate(180deg);
                    color: #16a34a;
                }
                .faq-answer-row {
                    margin-top: 14px;
                    padding-top: 14px;
                    border-top: 1px solid #f1f5f9;
                }
                .faq-answer-row p {
                    font-size: 14.5px;
                    color: #475569;
                    line-height: 1.6;
                    margin: 0;
                }

                /* Footer */
                .footer-root {
                    background: #090d16;
                    color: #94a3b8;
                    padding: 80px 0 36px;
                }
                .footer-container {
                    max-width: 1240px;
                    margin: 0 auto;
                    padding: 0 32px;
                }
                .footer-grid {
                    display: grid;
                    grid-template-columns: 1.4fr 0.8fr 0.9fr 1.1fr;
                    gap: 48px;
                    margin-bottom: 60px;
                }
                .footer-brand-wrap {
                    display: flex;
                    align-items: center;
                    gap: 14px;
                    margin-bottom: 18px;
                }
                .footer-logo-box {
                    background: white;
                    padding: 8px;
                    border-radius: 12px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }
                .footer-logo-img {
                    width: 44px;
                    height: 44px;
                    object-fit: contain;
                }
                .footer-brand-title {
                    font-size: 20px;
                    font-weight: 900;
                    color: white;
                }
                .footer-brand-sub {
                    font-size: 9px;
                    font-weight: 800;
                    color: #16a34a;
                    letter-spacing: 0.1em;
                }
                .footer-bio {
                    font-size: 13.5px;
                    line-height: 1.7;
                    max-width: 320px;
                    margin-bottom: 22px;
                }
                .footer-social-links {
                    display: flex;
                    flex-direction: column;
                    gap: 8px;
                }
                .social-pill {
                    display: inline-flex;
                    align-items: center;
                    gap: 8px;
                    color: #94a3b8;
                    text-decoration: none;
                    font-size: 13px;
                    transition: color 0.2s;
                }
                .social-pill:hover {
                    color: #22c55e;
                }
                .footer-heading {
                    font-size: 12px;
                    font-weight: 900;
                    letter-spacing: 0.12em;
                    color: white;
                    text-transform: uppercase;
                    margin-bottom: 20px;
                }
                .footer-nav-list {
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                }
                .footer-nav-list a {
                    color: #94a3b8;
                    text-decoration: none;
                    font-size: 13.5px;
                    transition: color 0.2s;
                }
                .footer-nav-list a:hover {
                    color: white;
                }
                .footer-contact-list {
                    display: flex;
                    flex-direction: column;
                    gap: 16px;
                }
                .contact-person {
                    display: flex;
                    flex-direction: column;
                }
                .cp-name {
                    color: white;
                    font-size: 13.5px;
                    font-weight: 700;
                }
                .cp-phone {
                    font-size: 12.5px;
                    color: #94a3b8;
                }
                .footer-address-box {
                    display: flex;
                    gap: 12px;
                    align-items: flex-start;
                }
                .address-pin-icon {
                    color: #16a34a;
                    flex-shrink: 0;
                    margin-top: 2px;
                }
                .address-text {
                    font-size: 13px;
                    line-height: 1.7;
                }
                .footer-bottom-bar {
                    border-top: 1px solid rgba(255, 255, 255, 0.08);
                    padding-top: 28px;
                    text-align: center;
                    font-size: 12px;
                    color: #64748b;
                }

                /* Responsive Adjustments */
                @media (max-width: 1024px) {
                    .nav-menu-desktop { display: none; }
                    .mobile-hamburger-btn { display: flex; }
                    .hero-grid { grid-template-columns: 1fr; gap: 40px; }
                    .visual-main-img { height: 320px; }
                    .badge-top-right { top: 12px; right: 12px; }
                    .badge-bottom-left { bottom: 12px; left: 12px; }
                    .manifesto-grid { grid-template-columns: 1fr; gap: 40px; }
                    .manifesto-img { height: 300px; }
                    .manifesto-badge-card { right: 12px; bottom: 12px; }
                    .vision-grid { grid-template-columns: 1fr; }
                    .footer-grid { grid-template-columns: 1fr 1fr; gap: 36px; }
                }

                @media (max-width: 640px) {
                    .nav-container { padding: 0 20px; }
                    .hero-container, .section-container, .footer-container { padding: 0 20px; }
                    .hero-headline { font-size: 32px; }
                    .hero-trust-row { flex-direction: column; gap: 16px; }
                    .admission-cta-box { flex-direction: column; align-items: flex-start; padding: 28px 24px; }
                    .adm-cta-button { width: 100%; justify-content: center; }
                    .footer-grid { grid-template-columns: 1fr; }
                }
            `}</style>
        </div>
    );
}
