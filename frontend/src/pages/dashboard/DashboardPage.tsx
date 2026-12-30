import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { dashboardService } from '../../services/services';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { StatCard } from '../../components/ui/StatCard';
import { Card } from '../../components/ui/Card';
import {
    Users, GraduationCap, BookOpen, UserCheck,
    Clock, FileCheck, CheckCircle,
    XCircle, FileText, Stethoscope, BarChart3,
    Landmark, ArrowRight, Calendar
} from 'lucide-react';

export function DashboardPage() {
    const navigate = useNavigate();
    const { user } = useAuth();
    const role = user?.role?.toLowerCase();
    const isAdmin = role === 'admin';
    const isGuru = role === 'guru';
    const isSantri = role === 'santri';

    interface ActivePeriode {
        id: number;
        kelas_id: number;
        kitab_id: number;
        nama_kelas: string;
        nama_kitab: string;
        jumlah_jilid?: number;
        total_halaman?: number;
        start_date?: string | null;
        target_date?: string | null;
        keterangan?: string | null;
    }
    interface TodayScheduleItem {
        id: number;
        sesi_id: number;
        guru_id: number;
        nama_sesi: string;
        jam_mulai?: string;
        jam_selesai?: string;
        nama_guru: string;
        target_halaman: number;
    }
    interface RecentActivity {
        id: number;
        nama_kelas: string;
        tanggal?: string;
        created_at: string;
        guru_nama?: string;
        nama_kitab: string;
        jilid?: number;
        halaman: number | string;
    }
    interface DashboardClassSummary {
        id: number;
        nama_kelas: string;
        nama_kitab?: string;
        jilid?: number;
        start_page?: number;
        end_page?: number;
        target_label?: string;
    }
    interface GuruProgressItem {
        guru_id: number;
        nama_guru: string;
        jilid_label: string;
        total_pages: number;
        completed_pages: number;
        total_sesi: number;
        elapsed_sesi: number;
        actual_pct: number;
        standard_pct: number;
        standard_pages: number;
        diff_pct: number;
        status: 'sesuai' | 'kurang' | 'kelebihan';
    }
    interface DashboardStats {
        active_periode?: ActivePeriode | null;
        periode_progress?: {
            total_sesi: number;
            sesi_terlewati: number;
            jurnal_tercatat: number;
            total_halaman: number;
        };
        today_schedule?: TodayScheduleItem[];
        guru_progress?: GuruProgressItem[];
        guru_id?: number;
        total_santri?: number;
        santri_pending?: number;
        total_guru?: number;
        jurnal_periode?: number;
        total_santri_diajar?: number;
        absensi_hari_ini?: number;
        jurnal_saya?: number;
        rekap_absensi?: { hadir: number; izin: number; sakit: number; alfa: number };
        recent_activities?: RecentActivity[];
        current_session?: { id?: number; nama_sesi: string; jam_mulai: string; jam_selesai: string } | null;
        my_classes?: DashboardClassSummary[];
    }
    const [stats, setStats] = useState<DashboardStats>({});
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        dashboardService.getStats()
            .then(data => {
                if (data) setStats(data);
            })
            .catch(() => { })
            .finally(() => setLoading(false));
    }, []);

    if (loading) return <LoadingSpinner message="Menyambungkan ke sistem..." />;

    const getGreeting = () => {
        const h = new Date().getHours();
        if (h < 12) return 'Selamat Pagi';
        if (h < 15) return 'Selamat Siang';
        if (h < 18) return 'Selamat Sore';
        return 'Selamat Malam';
    };

    const activePeriode = stats.active_periode;
    const periodeLabel = activePeriode
        ? `${activePeriode.keterangan || activePeriode.nama_kitab} · ${activePeriode.nama_kitab}`
        : 'Belum ada periode aktif';

    const renderStatCards = () => {
        if (isAdmin) {
            return (
                <>
                    <StatCard title="Santri Periode Ini" value={stats.total_santri ?? 0} icon={Users} color="primary" />
                    <StatCard title="Dewan Guru" value={stats.total_guru ?? 0} icon={GraduationCap} color="info" />
                    <StatCard title="Jurnal Periode Ini" value={stats.jurnal_periode ?? 0} icon={BookOpen} color="success" />
                    <StatCard title="Menunggu Validasi" value={stats.santri_pending ?? 0} icon={UserCheck} color="warning" />
                </>
            );
        }

        if (isGuru) {
            return (
                <>
                    <StatCard title="Santri Periode Ini" value={stats.total_santri_diajar ?? 0} icon={Users} color="primary" />
                    <StatCard title="Absensi Hari Ini" value={stats.absensi_hari_ini ?? 0} icon={CheckCircle} color="success" />
                    <StatCard title="Jurnal Saya" value={stats.jurnal_saya ?? 0} icon={FileText} color="info" />
                    <StatCard title="Jilid Target" value={stats.my_classes?.length ?? 0} icon={BookOpen} color="warning" />
                </>
            );
        }

        if (isSantri) {
            const rekap = stats.rekap_absensi || { hadir: 0, izin: 0, sakit: 0, alfa: 0 };
            return (
                <>
                    <StatCard title="Hadir" value={rekap.hadir ?? 0} icon={CheckCircle} color="success" />
                    <StatCard title="Izin" value={rekap.izin ?? 0} icon={FileCheck} color="warning" />
                    <StatCard title="Sakit" value={rekap.sakit ?? 0} icon={Stethoscope} color="info" />
                    <StatCard title="Alfa" value={rekap.alfa ?? 0} icon={XCircle} color="danger" />
                </>
            );
        }
        return null;
    };

    const todayLabel = new Date().toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });

    const formatDateShort = (iso?: string | null) => {
        if (!iso) return '-';
        const d = new Date(iso + 'T00:00:00');
        if (isNaN(d.getTime())) return iso;
        return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
    };

    const firstName = (user?.name || 'Santri').split(' ')[0];

    const quickActions = isAdmin
        ? [
            { label: 'Jurnal Pengajian', to: '/dashboard/jurnal', icon: FileText },
            { label: 'Jadwal Mengajar', to: '/dashboard/jadwal-mengajar', icon: Calendar },
            { label: 'Kelola Kelas & Target', to: '/dashboard/kelas', icon: Landmark },
            { label: 'Daftar Guru', to: '/dashboard/guru', icon: GraduationCap },
        ]
        : isGuru
        ? [
            { label: 'Isi Jurnal Pengajian', to: '/dashboard/jurnal', icon: FileText },
            { label: 'Jadwal Mengajar', to: '/dashboard/jadwal-mengajar', icon: Calendar },
            { label: 'Kelas & Target', to: '/dashboard/kelas', icon: Landmark },
        ]
        : [
            { label: 'Kelas Saya', to: '/dashboard/kelas', icon: Landmark },
            { label: 'Jadwal Pengajian', to: '/dashboard/jadwal-mengajar', icon: Calendar },
            { label: 'Kehadiran Saya', to: '/dashboard/absensi', icon: CheckCircle },
            { label: 'Ajukan Re-Santri', to: '/dashboard/pengajuan', icon: FileText },
        ];

    const renderSantriAttendanceSummary = () => {
        const rekap = stats.rekap_absensi || { hadir: 0, izin: 0, sakit: 0, alfa: 0 };
        const total = (rekap.hadir || 0) + (rekap.izin || 0) + (rekap.sakit || 0) + (rekap.alfa || 0);
        const pct = total > 0 ? Math.round(((rekap.hadir || 0) / total) * 100) : 0;
        return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)' }}>Persentase Hadir Periode Ini</span>
                    <span style={{ fontSize: '16px', fontWeight: 800, color: 'var(--primary)' }}>{pct}%</span>
                </div>
                <div style={{ width: '100%', height: '8px', background: 'var(--border-light)', borderRadius: '100px', overflow: 'hidden' }}>
                    <div style={{ width: `${pct}%`, height: '100%', background: 'var(--primary)', borderRadius: '100px' }} />
                </div>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                    Total {total} sesi tercatat
                </span>
            </div>
        );
    };

    const todaySchedule = stats.today_schedule || [];
    const guruProgress = stats.guru_progress || [];
    const progress = stats.periode_progress;

    return (
        <div className="animate-fade-in">
            <div className="premium-header">
                <div className="premium-header-content">
                    <div className="premium-header-icon-box">
                        <BarChart3 size={26} />
                    </div>
                    <div className="premium-header-text">
                        <h1 className="premium-header-title">
                            <span style={{ display: 'block', fontSize: '13.5px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '2px', letterSpacing: 0 }}>
                                {getGreeting()},
                            </span>
                            <span style={{ display: 'block' }}>{user?.name || firstName}</span>
                        </h1>
                        <p className="premium-header-subtitle">
                            {periodeLabel}
                            {activePeriode?.start_date && activePeriode?.target_date
                                ? ` (${formatDateShort(activePeriode.start_date)} – ${formatDateShort(activePeriode.target_date)})`
                                : ''}
                        </p>
                    </div>
                </div>
                <div className="premium-header-badge">
                    <Calendar size={14} style={{ color: 'var(--primary)' }} />
                    <span>{todayLabel}</span>
                </div>
            </div>

            {/* Stats Grid */}
            <div className="stats-grid-4">
                {renderStatCards()}
            </div>

            <div className="dashboard-grid">
                {/* Main Content Area */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                    {/* Today's Schedule */}
                    <Card
                        title="Jadwal Mengajar Hari Ini"
                        subtitle={activePeriode ? `Periode ${activePeriode.keterangan || activePeriode.nama_kitab} · ${progress?.total_sesi || 0} sesi (${progress?.total_halaman || 0} hal)` : 'Jadwal sesi pengajian hari ini'}
                    >
                        {todaySchedule.length > 0 ? (
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px' }}>
                                {todaySchedule.map((item) => {
                                    const isMine = isGuru && stats.guru_id && item.guru_id === stats.guru_id;
                                    const isNow = stats.current_session?.nama_sesi === item.nama_sesi;
                                    return (
                                        <div
                                            key={item.id}
                                            style={{
                                                padding: '12px',
                                                borderRadius: '14px',
                                                background: isNow || isMine ? 'var(--primary-glow)' : 'var(--surface-hover)',
                                                border: isNow || isMine ? '1.5px solid var(--primary)' : '1px solid var(--border-light)',
                                                display: 'flex',
                                                flexDirection: 'column',
                                                gap: '4px',
                                            }}
                                        >
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                                                <span style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--primary)' }}>{item.nama_sesi}</span>
                                                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{item.jam_mulai}</span>
                                            </div>
                                            <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>
                                                {item.nama_guru}
                                            </div>
                                            <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', fontVariantNumeric: 'tabular-nums' }}>
                                                Target: {item.target_halaman} hal
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text-muted)' }}>
                                <p style={{ fontSize: '13.5px', margin: 0 }}>Tidak ada jadwal sesi aktif hari ini.</p>
                            </div>
                        )}
                    </Card>

                    {/* Guru Achievement Progress Bars */}
                    {guruProgress.length > 0 && (
                        <Card
                            title="Pencapaian Dewan Guru"
                            subtitle="Standar ideal mengikuti porsi sesi berjalan (-3% s.d. +5% hijau; kurang atau kelebihan merah)"
                        >
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                                {guruProgress.map((gp) => {
                                    const isAlert = gp.status === 'kurang' || gp.status === 'kelebihan';
                                    const barColor = isAlert ? '#dc2626' : 'var(--primary)';
                                    const badgeBg = isAlert ? '#fef2f2' : 'var(--primary-glow)';
                                    const badgeBorder = isAlert ? '#fecaca' : 'rgba(15, 76, 58, 0.25)';
                                    const statusText = gp.status === 'kurang'
                                        ? `Kurang ${gp.diff_pct}%`
                                        : gp.status === 'kelebihan'
                                        ? `Kelebihan +${gp.diff_pct}%`
                                        : 'Sesuai Standar';
                                    const isMine = isGuru && stats.guru_id && gp.guru_id === stats.guru_id;
                                    const markerLeft = Math.min(100, Math.max(0, gp.standard_pct));
                                    const fillWidth = Math.min(100, Math.max(0, gp.actual_pct));

                                    return (
                                        <div
                                            key={gp.guru_id}
                                            style={{
                                                padding: '12px 14px',
                                                borderRadius: '14px',
                                                background: isMine ? 'var(--primary-glow)' : 'var(--surface-hover)',
                                                border: isMine ? '1.5px solid var(--primary)' : '1px solid var(--border-light)',
                                                display: 'flex',
                                                flexDirection: 'column',
                                                gap: '8px',
                                            }}
                                        >
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                                                    <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>
                                                        {gp.nama_guru}
                                                    </span>
                                                    <span style={{ fontSize: '11.5px', fontWeight: 600, color: 'var(--text-muted)' }}>
                                                        · {gp.jilid_label}
                                                    </span>
                                                </div>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                    <span style={{
                                                        fontSize: '11px',
                                                        fontWeight: 700,
                                                        padding: '3px 9px',
                                                        borderRadius: '999px',
                                                        background: badgeBg,
                                                        color: barColor,
                                                        border: `1px solid ${badgeBorder}`,
                                                    }}>
                                                        {statusText}
                                                    </span>
                                                    <span style={{ fontSize: '14px', fontWeight: 800, color: barColor, fontVariantNumeric: 'tabular-nums' }}>
                                                        {gp.actual_pct}%
                                                    </span>
                                                </div>
                                            </div>

                                            <div style={{ position: 'relative', width: '100%', height: '10px', background: 'var(--border-light)', borderRadius: '999px', overflow: 'visible' }}>
                                                <div style={{
                                                    width: `${fillWidth}%`,
                                                    height: '100%',
                                                    background: barColor,
                                                    borderRadius: '999px',
                                                    transition: 'width 0.35s ease',
                                                }} />
                                                <div
                                                    title={`Standar: ${gp.standard_pct}% (${gp.standard_pages} hal)`}
                                                    style={{
                                                        position: 'absolute',
                                                        top: '-3px',
                                                        left: `${markerLeft}%`,
                                                        transform: 'translateX(-50%)',
                                                        width: '3px',
                                                        height: '16px',
                                                        background: 'var(--text-primary)',
                                                        borderRadius: '2px',
                                                    }}
                                                />
                                            </div>

                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap', fontSize: '12px', color: 'var(--text-secondary)', fontVariantNumeric: 'tabular-nums' }}>
                                                <span>
                                                    Capaian: <strong style={{ color: 'var(--text-primary)' }}>{gp.completed_pages}</strong> / {gp.total_pages} hal
                                                </span>
                                                <span>
                                                    Standar: <strong style={{ color: 'var(--text-primary)' }}>{gp.standard_pct}%</strong> ({gp.standard_pages} hal · {gp.elapsed_sesi}/{gp.total_sesi} sesi)
                                                </span>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </Card>
                    )}

                    {/* Activity Feed */}
                    <Card
                        title="Aktivitas Terbaru Periode Ini"
                        subtitle={user?.role === 'admin' ? 'Laporan pengajaran terbaru periode aktif' : user?.role === 'santri' ? 'Progres pengajian terbaru di kelas Anda' : 'Riwayat pengajaran terakhir Anda pada periode ini'}
                    >
                        <div style={{ padding: '4px 0' }}>
                            {stats.recent_activities && stats.recent_activities.length > 0 ? (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                    {stats.recent_activities.map((act) => (
                                        <div key={act.id} style={{ display: 'flex', gap: '14px', padding: '14px', background: 'var(--surface-hover)', borderRadius: '14px', border: '1px solid var(--border-light)', alignItems: 'flex-start' }}>
                                            <div style={{ padding: '10px', background: 'var(--surface)', borderRadius: '10px', color: 'var(--primary)', boxShadow: 'var(--shadow-xs)', flexShrink: 0 }}>
                                                <BookOpen size={18} />
                                            </div>
                                            <div style={{ flex: 1, minWidth: 0 }}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', marginBottom: '4px' }}>
                                                    <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{act.nama_kelas}</span>
                                                    <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', flexShrink: 0 }}>
                                                        {formatDateShort(act.tanggal || act.created_at.slice(0, 10))}
                                                    </span>
                                                </div>
                                                <p style={{ fontSize: '13px', margin: 0, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                                                    {user?.role === 'admin' && <span style={{ fontWeight: 700, color: 'var(--primary)' }}>{act.guru_nama} </span>}
                                                    Menyampaikan <span style={{ fontWeight: 700 }}>{act.nama_kitab}</span>{act.jilid ? ` Jilid ${act.jilid}` : ''} sampai hal. {act.halaman}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div style={{ textAlign: 'center', padding: '36px 0', color: 'var(--text-muted)' }}>
                                    <Clock size={32} style={{ opacity: 0.2, marginBottom: '10px' }} />
                                    <p style={{ fontSize: '13.5px', fontWeight: 500, margin: 0 }}>Belum ada aktivitas pengajaran tercatat pada periode ini.</p>
                                </div>
                            )}
                        </div>
                    </Card>
                </div>

                {/* Sidebar area */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                    {/* Ongoing Session Box */}
                    <div className="card" style={{
                        padding: '24px',
                        background: 'linear-gradient(135deg, var(--primary) 0%, var(--primary-light) 100%)',
                        color: 'var(--ivory)',
                        borderRadius: '20px',
                        boxShadow: 'var(--shadow-md)',
                        border: 'none',
                        position: 'relative',
                        overflow: 'hidden'
                    }}>
                        <div style={{ position: 'absolute', top: '-20px', right: '-20px', opacity: 0.12 }}>
                            <Clock size={120} />
                        </div>
                        <div style={{ position: 'relative', zIndex: 1 }}>
                            <div style={{ fontSize: '11px', fontWeight: 700, background: 'rgba(255,255,255,0.2)', width: 'fit-content', padding: '4px 12px', borderRadius: '100px', marginBottom: '14px', letterSpacing: '0.06em' }}>
                                SESI SEKARANG (WIB)
                            </div>
                            {stats.current_session ? (
                                <>
                                    <h2 style={{ fontSize: '26px', fontWeight: 800, margin: '0 0 8px 0', color: 'var(--ivory)' }}>{stats.current_session.nama_sesi}</h2>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', opacity: 0.95, fontSize: '14px', fontWeight: 600 }}>
                                        <Clock size={16} /> {stats.current_session.jam_mulai} - {stats.current_session.jam_selesai}
                                    </div>
                                </>
                            ) : (
                                <>
                                    <h2 style={{ fontSize: '22px', fontWeight: 800, margin: '0 0 8px 0', color: 'var(--ivory)' }}>Waktu Istirahat</h2>
                                    <p style={{ margin: 0, opacity: 0.9, fontSize: '14px' }}>Tidak ada sesi pengajaran aktif saat ini.</p>
                                </>
                            )}
                        </div>
                    </div>

                    {/* Quick Access / Segment Targets */}
                    <Card title={isGuru ? 'Target Jilid Saya' : isSantri ? 'Ringkasan Kehadiran' : 'Aksi Cepat'}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            {isGuru && stats.my_classes && stats.my_classes.length > 0 ? (
                                <>
                                    {stats.my_classes.map((cls) => (
                                        <div key={cls.id} style={{ padding: '10px 12px', borderRadius: '12px', background: 'var(--surface-hover)', border: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                                            <div style={{ minWidth: 0 }}>
                                                <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                                                    Jilid {cls.jilid || 1}
                                                </div>
                                                <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                                                    {cls.nama_kitab}
                                                </div>
                                            </div>
                                            <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--primary)', background: 'var(--primary-glow)', padding: '4px 10px', borderRadius: '100px', flexShrink: 0 }}>
                                                Hal. {cls.start_page ?? 1}–{cls.end_page ?? '-'}
                                            </span>
                                        </div>
                                    ))}
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', paddingTop: '8px', borderTop: '1px solid var(--border-light)' }}>
                                        {quickActions.map((act) => {
                                            const ActionIcon = act.icon;
                                            return (
                                                <button
                                                    key={act.to}
                                                    type="button"
                                                    onClick={() => navigate(act.to)}
                                                    style={{
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'space-between',
                                                        gap: '12px',
                                                        padding: '10px 14px',
                                                        minHeight: '44px',
                                                        background: 'var(--surface-hover)',
                                                        border: '1px solid var(--border-light)',
                                                        borderRadius: '12px',
                                                        color: 'var(--text-primary)',
                                                        fontWeight: 600,
                                                        fontSize: '13.5px',
                                                        cursor: 'pointer',
                                                        textAlign: 'left',
                                                        transition: 'var(--transition)'
                                                    }}
                                                >
                                                    <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                        <ActionIcon size={17} style={{ color: 'var(--primary)' }} />
                                                        {act.label}
                                                    </span>
                                                    <ArrowRight size={15} style={{ color: 'var(--text-muted)' }} />
                                                </button>
                                            );
                                        })}
                                    </div>
                                </>
                            ) : isSantri ? (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                    {renderSantriAttendanceSummary()}
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', paddingTop: '12px', borderTop: '1px solid var(--border-light)' }}>
                                        {quickActions.map((act) => {
                                            const ActionIcon = act.icon;
                                            return (
                                                <button
                                                    key={act.to}
                                                    type="button"
                                                    onClick={() => navigate(act.to)}
                                                    style={{
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'space-between',
                                                        gap: '12px',
                                                        padding: '10px 14px',
                                                        minHeight: '44px',
                                                        background: 'var(--surface-hover)',
                                                        border: '1px solid var(--border-light)',
                                                        borderRadius: '12px',
                                                        color: 'var(--text-primary)',
                                                        fontWeight: 600,
                                                        fontSize: '13.5px',
                                                        cursor: 'pointer',
                                                        textAlign: 'left',
                                                        transition: 'var(--transition)'
                                                    }}
                                                >
                                                    <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                        <ActionIcon size={17} style={{ color: 'var(--primary)' }} />
                                                        {act.label}
                                                    </span>
                                                    <ArrowRight size={15} style={{ color: 'var(--text-muted)' }} />
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                    {quickActions.map((act) => {
                                        const ActionIcon = act.icon;
                                        return (
                                            <button
                                                key={act.to}
                                                type="button"
                                                onClick={() => navigate(act.to)}
                                                style={{
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'space-between',
                                                    gap: '12px',
                                                    padding: '12px 14px',
                                                    minHeight: '44px',
                                                    background: 'var(--surface-hover)',
                                                    border: '1px solid var(--border-light)',
                                                    borderRadius: '12px',
                                                    color: 'var(--text-primary)',
                                                    fontWeight: 600,
                                                    fontSize: '13.5px',
                                                    cursor: 'pointer',
                                                    textAlign: 'left',
                                                    transition: 'var(--transition)'
                                                }}
                                            >
                                                <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                    <ActionIcon size={17} style={{ color: 'var(--primary)' }} />
                                                    {act.label}
                                                </span>
                                                <ArrowRight size={15} style={{ color: 'var(--text-muted)' }} />
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </Card>
                </div>
            </div>
        </div>
    );
}
