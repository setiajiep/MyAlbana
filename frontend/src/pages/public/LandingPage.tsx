import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { landingService } from '../../services/services';
import {
    MapPin, Instagram, Facebook, Youtube, MessageCircle,
    BookOpen, Award, Target, CheckCircle2,
    Rocket, Quote, ChevronRight, ShieldCheck,
    ArrowUpRight, GraduationCap, ChevronDown, Clock, Activity, Smartphone
} from 'lucide-react';

const ANDROID_APK_URL = 'https://github.com/setiajiep/MyAlbana/releases/download/android-v2.0.5/MyAlbana-v2.0.5.apk';
import type { LandingContent } from '../../types/models';
import './landing.css';

const parseMisiItems = (rawContent?: string): string[] => {
    if (!rawContent || !rawContent.trim()) {
        return [
            "Menyelenggarakan pengkajian Al-Qur'an dan Kutubus Sittah secara talaqqi manqul bersanad untuk mencetak generus alim-faqih.",
            "Menginternalisasikan 29 Karakter Luhur: Trisukses (alim-faqih, berakhlakul karimah, mandiri) serta Enam Thobiat Luhur.",
            "Menumbuhkan jiwa mujhid-muzhid, disiplin ibadah, tertib sholat berjamaah lima waktu, dan semangat anfauhum linnas.",
            "Membangun lingkungan pondok yang rukun, kompak, kerjasama yang baik, amanah, dan saling menjaga kehormatan."
        ];
    }
    const lines = rawContent.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    const cleaned = lines.map(line => line.replace(/^(\d+[.)]|-|\*|✅)\s*/, '').trim()).filter(Boolean);
    return cleaned.length > 0 ? cleaned : [rawContent.trim()];
};

const DEWAN_GURU = [
    { nama: "Ust. Saiful Bahruni", inisial: "SB" },
    { nama: "Ust. Setiaji Eka Putra", inisial: "SE" },
    { nama: "Ust. Zurdan", inisial: "ZD" },
    { nama: "Ust. Fajrin", inisial: "FJ" }
];

const JADWAL_SESI = [
    { sesi: "Sesi Fajar", waktu: "04.30 — 06.00 WIB", badge: "Sesi 1" },
    { sesi: "Sesi Pagi", waktu: "08.00 — 11.00 WIB", badge: "Sesi 2" },
    { sesi: "Sesi Siang", waktu: "13.00 — 15.00 WIB", badge: "Sesi 3" },
    { sesi: "Sesi Malam", waktu: "18.30 — 21.00 WIB", badge: "Sesi 4" }
];

const FAQS = [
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

const FASILITAS_ITEMS = [
    {
        img: "/images/masjid.webp",
        alt: "Masjid Jami Pondok Pesantren Burhan Albana",
        badge: "Masjid Jami",
        title: "Masjid Pusat Ibadah & Halaqah",
        desc: "Tempat sholat berjamaah lima waktu, pengajian hadits umum, serta halaqah tahsin dan tadarrus santri."
    },
    {
        img: "/images/kbm.webp",
        alt: "Ruang KBM Pondok Pesantren Burhan Albana",
        badge: "Ruang KBM",
        title: "Kelas Pembelajaran Kondusif",
        desc: "Ruang kelas terstruktur rapi untuk pendalaman Kutubus Sittah dan interaksi aktif santri bersama dewan guru."
    },
    {
        img: "/images/asrama.webp",
        alt: "Asrama Putra Pondok Pesantren Burhan Albana",
        badge: "Asrama Putra",
        title: "Asrama Bersih & Terjaga",
        desc: "Lingkungan tempat tinggal santri yang asri, mengajarkan kedisiplinan dan kebersihan harian."
    },
    {
        img: "/images/wisma.webp",
        alt: "Wisma Tamu Pondok Pesantren Burhan Albana",
        badge: "Wisma Tamu",
        title: "Wisma Tamu & Kunjungan Wali",
        desc: "Akomodasi yang nyaman bagi orang tua dan wali santri saat berkunjung ke lingkungan pesantren."
    }
];

const AKTIVITAS_ITEMS = [
    { img: "/images/futsal.webp", alt: "Futsal Santri", badge: "Olahraga", title: "Futsal Santri" },
    { img: "/images/bola.webp", alt: "Sepak Bola Lapangan", badge: "Jasmani", title: "Sepak Bola" },
    { img: "/images/karakter.webp", alt: "Keakraban Santri", badge: "29 Karakter Luhur", title: "Keakraban Santri" }
];

const LANGKAH_DAFTAR = [
    {
        step: "1",
        title: "Isi Biodata Online",
        desc: "Buka laman pendaftaran dan masukkan data diri santri, asal daerah, serta nomor kontak wali."
    },
    {
        step: "2",
        title: "Validasi Panitia",
        desc: "Tim admin pesantren meninjau data administrasi dan mengonfirmasi jadwal kedatangan/uji bacaan."
    },
    {
        step: "3",
        title: "Orientasi Santri",
        desc: "Santri tiba di pesantren, pengenalan lingkungan asrama, pembagian kitab, dan penetapan kelas."
    },
    {
        step: "4",
        title: "Mulai Mondok",
        desc: "Santri resmi mengikuti jadwal ta'lim harian terstruktur dan aktif dalam sistem MyAlbana."
    }
];

export function LandingPage() {
    const [contents, setContents] = useState<LandingContent[]>([]);
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const [openFaq, setOpenFaq] = useState<number | null>(0);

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

    return (
        <div className="landing-wrapper">
            {/* Navbar */}
            <nav className={`navbar-root ${scrolled ? 'navbar-scrolled' : ''}`}>
                <div className="nav-container">
                    <a href="#hero" className="brand-logo-wrap">
                        <img src="/LOGO.png" alt="Logo Burhan Albana" className="brand-logo-img" />
                        <div className="brand-titles">
                            <span className="brand-main">MyAlbana</span>
                            <span className="brand-sub">Ponpes Burhan Albana</span>
                        </div>
                    </a>

                    <div className="nav-menu-desktop">
                        <a href="#profil" className="nav-link">Profil</a>
                        <a href="#keunggulan" className="nav-link">Kurikulum</a>
                        <a href="#jadwal" className="nav-link">Jadwal</a>
                        <a href="#fasilitas" className="nav-link">Fasilitas</a>
                        <a href="#alur-pendaftaran" className="nav-link">Pendaftaran</a>
                        <Link to="/ortu" className="nav-link">Portal Orang Tua</Link>
                        <div className="nav-divider" />
                        <Link to="/login" className="nav-btn-login">Login</Link>
                        <Link to="/daftar" className="nav-btn-register">
                            <span>Daftar Santri</span>
                            <ArrowUpRight size={15} />
                        </Link>
                    </div>

                    <button
                        type="button"
                        className="nav-mobile-toggle"
                        onClick={() => setIsMenuOpen(!isMenuOpen)}
                        aria-label="Toggle Menu"
                    >
                        <div className="hamburger-box">
                            <span className={`hamburger-line ${isMenuOpen ? 'open' : ''}`} />
                            <span className={`hamburger-line ${isMenuOpen ? 'open' : ''}`} />
                            <span className={`hamburger-line ${isMenuOpen ? 'open' : ''}`} />
                        </div>
                    </button>
                </div>
            </nav>

            {/* Mobile Drawer */}
            <div className={`mobile-drawer ${isMenuOpen ? 'open' : ''}`}>
                <div className="mobile-drawer-links">
                    <a href="#hero" onClick={() => setIsMenuOpen(false)}>Beranda</a>
                    <a href="#profil" onClick={() => setIsMenuOpen(false)}>Profil Pesantren</a>
                    <a href="#keunggulan" onClick={() => setIsMenuOpen(false)}>Kurikulum &amp; Pilar</a>
                    <a href="#asatidz" onClick={() => setIsMenuOpen(false)}>Dewan Asatidz</a>
                    <a href="#jadwal" onClick={() => setIsMenuOpen(false)}>Jadwal Ta'lim</a>
                    <a href="#fasilitas" onClick={() => setIsMenuOpen(false)}>Fasilitas</a>
                    <a href="#alur-pendaftaran" onClick={() => setIsMenuOpen(false)}>Alur Masuk</a>
                    <Link to="/ortu" onClick={() => setIsMenuOpen(false)}>Portal Orang Tua</Link>
                </div>
                <div className="mobile-drawer-actions">
                    <Link to="/login" className="m-btn-login" onClick={() => setIsMenuOpen(false)}>Login Portal</Link>
                    <Link to="/daftar" className="m-btn-register" onClick={() => setIsMenuOpen(false)}>Pendaftaran Santri Baru</Link>
                    <a href={ANDROID_APK_URL} download="MyAlbana-v2.0.5.apk" target="_blank" rel="noopener noreferrer" className="m-btn-login" onClick={() => setIsMenuOpen(false)}>Unduh APK Android</a>
                </div>
            </div>

            {/* Hero Section */}
            <section id="hero" className="hero-section">
                <div className="landing-container">
                    <div className="hero-grid">
                        <div>
                            <h1 className="hero-headline">
                                Membina Generus <span className="headline-accent">Alim-Faqih, Berakhlakul Karimah &amp; Mandiri</span>
                            </h1>

                            <p className="hero-lead">
                                Pondok Pesantren Burhan Albana menyelenggarakan pengkajian hadits Kutubus Sittah bersanad, pembiasaan 29 Karakter Luhur, serta pemantauan capaian kurikulum santri secara terpadu.
                            </p>

                            <div className="hero-cta-group">
                                <Link to="/daftar" className="hero-btn-primary">
                                    <span>Pendaftaran Santri Baru</span>
                                    <ChevronRight size={18} />
                                </Link>
                                <a href="#asatidz" className="hero-btn-secondary">
                                    <span>Kenali Dewan Asatidz</span>
                                </a>
                                <a href={ANDROID_APK_URL} download="MyAlbana-v2.0.5.apk" target="_blank" rel="noopener noreferrer" className="hero-btn-secondary">
                                    <Smartphone size={17} />
                                    <span>Unduh APK Android</span>
                                </a>
                            </div>

                            <div className="hero-trust-row">
                                <div className="trust-item">
                                    <div className="trust-icon-box">
                                        <BookOpen size={18} />
                                    </div>
                                    <div>
                                        <div className="trust-number">6 Kitab Induk</div>
                                        <div className="trust-label">Kutubus Sittah Bersanad</div>
                                    </div>
                                </div>
                                <div className="trust-item">
                                    <div className="trust-icon-box tone-gold">
                                        <Award size={18} />
                                    </div>
                                    <div>
                                        <div className="trust-number">29 Karakter</div>
                                        <div className="trust-label">Pembiasaan Adab Harian</div>
                                    </div>
                                </div>
                                <div className="trust-item">
                                    <div className="trust-icon-box">
                                        <ShieldCheck size={18} />
                                    </div>
                                    <div>
                                        <div className="trust-number">Est. 2019</div>
                                        <div className="trust-label">Resmi Kemenkumham RI</div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="hero-visual-frame">
                            <div className="hero-photo-wrap">
                                <img
                                    src="/images/masjid.webp"
                                    alt="Masjid Pondok Pesantren Burhan Albana"
                                    className="hero-photo-img"
                                />
                                <div className="hero-photo-scrim" />
                                <div className="hero-photo-caption">
                                    <div>
                                        <div className="hero-cap-title">Pondok Pesantren Burhan Albana</div>
                                        <div className="hero-cap-sub">
                                            <MapPin size={14} />
                                            <span>Trimurjo, Lampung Tengah</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* 4 Pilar Pembinaan */}
            <section id="keunggulan" className="section-band-alt">
                <div className="landing-container">
                    <div className="section-header-center">
                        <h2 className="section-title">Pilar Pembinaan Santri Burhan Albana</h2>
                        <p className="section-desc">
                            Mencetak kader muballigh tangguh berfondasi aqidah kokoh, sanad hadits shahih, dan adab pekerti mulia.
                        </p>
                    </div>

                    <div className="pillars-grid">
                        <div className="pillar-card">
                            <div className="pillar-icon">
                                <BookOpen size={24} />
                            </div>
                            <h3 className="pillar-heading">Kutubus Sittah Bersanad</h3>
                            <p className="pillar-text">
                                Pengkajian talaqqi manqul 6 kitab hadits induk secara berurutan, menderes matan, dan mendalami faedah hukum syariat.
                            </p>
                        </div>

                        <div className="pillar-card">
                            <div className="pillar-icon tone-gold">
                                <Award size={24} />
                            </div>
                            <h3 className="pillar-heading">Trisukses &amp; Karakter Luhur</h3>
                            <p className="pillar-text">
                                Internalisasi nyata: Alim-Faqih, Berakhlakul Karimah, Mandiri, serta Enam Thobiat Luhur dalam keseharian pondok.
                            </p>
                        </div>

                        <div className="pillar-card">
                            <div className="pillar-icon">
                                <GraduationCap size={24} />
                            </div>
                            <h3 className="pillar-heading">Tahsin &amp; Manqul Al-Qur'an</h3>
                            <p className="pillar-text">
                                Penguasaan bacaan tartil bertajwid, khatam manqul bacaan makna keterangan, serta pemantapan dalil-dalil pokok ibadah.
                            </p>
                        </div>

                        <div className="pillar-card">
                            <div className="pillar-icon tone-gold">
                                <Activity size={24} />
                            </div>
                            <h3 className="pillar-heading">Kemandirian &amp; Jasmani</h3>
                            <p className="pillar-text">
                                Membentuk pribadi berjiwa sakdermo, terlatih mandiri memenuhi kebutuhan pribadi, tertib beribadah, dan olahraga rutin.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Profil / Manifesto */}
            <section id="profil" className="section-band">
                <div className="landing-container">
                    <div className="manifesto-grid">
                        <div className="manifesto-visual-wrap">
                            <img
                                src="/images/gathering.webp"
                                alt="Kebersamaan Santri Burhan Albana"
                                className="manifesto-img"
                            />
                            <div className="manifesto-caption-bar">
                                <span className="manifesto-cap-num">100%</span>
                                <span className="manifesto-cap-text">Fokus Pendidikan &amp; Karakter Dakwah</span>
                            </div>
                        </div>

                        <div>
                            <h2 className="manifesto-title">
                                Menumbuhkan Jiwa Pembelajar yang Berakhlak &amp; Tangguh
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

            {/* Dewan Asatidz */}
            <section id="asatidz" className="section-band-alt">
                <div className="landing-container">
                    <div className="section-header-center">
                        <h2 className="section-title">Dibimbing Langsung Dewan Asatidz Berkompeten</h2>
                        <p className="section-desc">
                            Para pengasuh dan dewan asatidz mengampu pembelajaran talaqqi dengan penuh dedikasi dan pengawasan adab santri.
                        </p>
                    </div>

                    <div className="asatidz-grid">
                        {DEWAN_GURU.map((guru) => (
                            <div key={guru.nama} className="asatidz-card">
                                <div className="asatidz-avatar-badge">
                                    <span>{guru.inisial}</span>
                                </div>
                                <h3 className="asatidz-name">{guru.nama}</h3>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Jadwal Ta'lim 4 Sesi (Dark Forest Band) */}
            <section id="jadwal" className="section-band-dark">
                <div className="landing-container">
                    <div className="section-header-center">
                        <h2 className="section-title">4 Sesi Pengajian Harian</h2>
                        <p className="section-desc">
                            Ritme belajar terjaga sejak fajar hingga malam dalam suasana halaqah yang khidmat dan tertib.
                        </p>
                    </div>

                    <div className="schedule-grid">
                        {JADWAL_SESI.map((s) => (
                            <div key={s.badge} className="schedule-card">
                                <div className="schedule-badge">{s.badge}</div>
                                <h3 className="schedule-title">{s.sesi}</h3>
                                <div className="schedule-time">
                                    <Clock size={16} />
                                    <span>{s.waktu}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Visi & Misi */}
            <section id="visi-misi" className="section-band">
                <div className="landing-container">
                    <div className="section-header-center">
                        <h2 className="section-title">Visi &amp; Misi Pesantren</h2>
                        <p className="section-desc">
                            Arah komitmen dan panduan langkah kami dalam mencetak generasi muttaqin yang siap berkontribusi bagi umat dan bangsa.
                        </p>
                    </div>

                    <div className="vision-grid">
                        <div className="vision-card">
                            <div className="vision-card-header">
                                <div className="v-header-left">
                                    <div className="v-icon-badge">
                                        <Target size={22} />
                                    </div>
                                    <div>
                                        <span className="v-sub">Cita-cita Utama</span>
                                        <h3 className="v-title">Visi</h3>
                                    </div>
                                </div>
                            </div>

                            <div className="v-quote-box">
                                <Quote size={24} className="quote-watermark" />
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

                        <div className="vision-card">
                            <div className="vision-card-header">
                                <div className="v-header-left">
                                    <div className="v-icon-badge tone-gold">
                                        <Rocket size={22} />
                                    </div>
                                    <div>
                                        <span className="v-sub">Langkah Operasional</span>
                                        <h3 className="v-title">Misi</h3>
                                    </div>
                                </div>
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

            {/* Fasilitas Pesantren */}
            <section id="fasilitas" className="section-band-alt">
                <div className="landing-container">
                    <div className="section-header-center">
                        <h2 className="section-title">Fasilitas Pesantren Representatif</h2>
                        <p className="section-desc">
                            Mendukung kenyamanan santri dalam beribadah, menuntut ilmu, dan beristirahat dengan fasilitas yang bersih dan terawat.
                        </p>
                    </div>

                    <div className="facilities-grid">
                        {FASILITAS_ITEMS.map((item) => (
                            <div key={item.badge} className="media-card">
                                <div className="media-img-wrap">
                                    <img src={item.img} alt={item.alt} className="media-img" loading="lazy" />
                                    <span className="media-badge">{item.badge}</span>
                                </div>
                                <div className="media-body">
                                    <h4>{item.title}</h4>
                                    <p>{item.desc}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Aktivitas Olahraga & Keakraban */}
            <section id="kegiatan" className="section-band">
                <div className="landing-container">
                    <div className="section-header-center">
                        <h2 className="section-title">Olahraga &amp; Kebersamaan</h2>
                    </div>

                    <div className="activities-grid">
                        {AKTIVITAS_ITEMS.map((act) => (
                            <div key={act.title} className="media-card">
                                <div className="media-img-wrap">
                                    <img src={act.img} alt={act.alt} className="media-img" loading="lazy" />
                                    <span className="media-badge">{act.badge}</span>
                                </div>
                                <div className="media-body">
                                    <h4>{act.title}</h4>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Alur Pendaftaran */}
            <section id="alur-pendaftaran" className="section-band-alt">
                <div className="landing-container">
                    <div className="section-header-center">
                        <h2 className="section-title">4 Langkah Mudah Pendaftaran</h2>
                        <p className="section-desc">
                            Proses admisi transparan dan cepat yang dapat diakses langsung secara digital.
                        </p>
                    </div>

                    <div className="steps-grid">
                        {LANGKAH_DAFTAR.map((s) => (
                            <div key={s.step} className="step-card">
                                <div className="step-circle">{s.step}</div>
                                <h4>{s.title}</h4>
                                <p>{s.desc}</p>
                            </div>
                        ))}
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

            {/* Warta / Pengumuman */}
            {beritaItems.length > 0 && (
                <section id="berita" className="section-band">
                    <div className="landing-container">
                        <div className="section-header-center">
                            <h2 className="section-title">Warta Pondok Pesantren</h2>
                        </div>

                        <div className="news-grid">
                            {beritaItems.map((item, i) => (
                                <div key={i} className="news-card">
                                    <h3 className="news-title">{item.title}</h3>
                                    <p className="news-excerpt">{item.content.substring(0, 130)}…</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {/* FAQ */}
            <section id="faq" className="section-band">
                <div className="landing-container">
                    <div className="section-header-center">
                        <h2 className="section-title">Pertanyaan Sering Diajukan</h2>
                        <p className="section-desc">
                            Informasi penting seputar pendaftaran santri baru dan kegiatan belajar mengajar di pondok.
                        </p>
                    </div>

                    <div className="faq-accordion-list">
                        {FAQS.map((f, idx) => {
                            const isOpen = openFaq === idx;
                            return (
                                <div key={idx} className={`faq-item ${isOpen ? 'faq-item-open' : ''}`}>
                                    <button
                                        type="button"
                                        className="faq-question-btn"
                                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                                        aria-expanded={isOpen}
                                    >
                                        <span className="faq-q-text">{f.q}</span>
                                        <ChevronDown
                                            size={20}
                                            className={`faq-arrow ${isOpen ? 'rotate-180' : ''}`}
                                        />
                                    </button>
                                    {isOpen && (
                                        <div className="faq-answer-row">
                                            <p>{f.a}</p>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="footer-root">
                <div className="landing-container">
                    <div className="footer-grid">
                        <div>
                            <div className="footer-brand-wrap">
                                <img src="/LOGO.png" alt="Logo Ponpes Burhan Albana" className="footer-logo-img" />
                                <div>
                                    <div className="footer-brand-title">MyAlbana</div>
                                    <div className="footer-brand-sub">Ponpes Burhan Albana</div>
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

                        <div>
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

                        <div>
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

                        <div>
                            <h4 className="footer-heading">Lokasi Pondok</h4>
                            <div className="footer-address-box">
                                <MapPin size={20} className="address-pin-icon" />
                                <span>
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
        </div>
    );
}
