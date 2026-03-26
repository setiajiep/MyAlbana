import { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { dashboardService } from '../../services/services';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { StatCard } from '../../components/ui/StatCard';
import { Card } from '../../components/ui/Card';
import { AnalyticsChart } from '../../components/ui/AnalyticsChart';
import {
    Users, GraduationCap, BookOpen, UserCheck,
    Clock, FileCheck, ClipboardList, CheckCircle,
    XCircle, FileText, Stethoscope, BarChart3
} from 'lucide-react';

export function DashboardPage() {
    const { user } = useAuth();
    const role = user?.role?.toLowerCase();
    const isAdmin = role === 'admin';
    const isGuru = role === 'guru';
    const isSantri = role === 'santri';
    
    const [stats, setStats] = useState<any>({});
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

    const renderStatCards = () => {
        if (isAdmin) {
            return (
                <>
                    <StatCard title="Total Santri" value={stats.total_santri ?? 0} icon={Users} color="primary" />
                    <StatCard title="Total Guru" value={stats.total_guru ?? 0} icon={GraduationCap} color="info" />
                    <StatCard title="Total Kelas" value={stats.total_kelas ?? 0} icon={ClipboardList} color="success" />
                    <StatCard title="Menunggu" value={stats.santri_pending ?? 0} icon={UserCheck} color="warning" />
                </>
            );
        }

        if (isGuru) {
            return (
                <>
                    <StatCard title="Santri Diajar" value={stats.total_santri_diajar ?? 0} icon={Users} color="primary" />
                    <StatCard title="Absensi Hari Ini" value={stats.absensi_hari_ini ?? 0} icon={CheckCircle} color="success" />
                    <StatCard title="Jurnal Saya" value={stats.jurnal_saya ?? 0} icon={FileText} color="info" />
                    <StatCard title="Kelas Aktif" value={stats.my_classes?.length ?? 0} icon={BookOpen} color="warning" />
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

    return (
        <div className="animate-fade-in" style={{ padding: '0 4px' }}>
            <div className="premium-header">
                <div className="premium-header-content">
                    <div className="premium-header-icon-box">
                        <BarChart3 size={28} />
                    </div>
                    <div className="premium-header-text">
                        <h1 className="premium-header-title">{getGreeting()}, {user?.name.split(' ')[0]}</h1>
                        <p className="premium-header-subtitle">
                             {user?.role === 'admin' ? 'Monitoring operasional pesantren secara real-time.' : 
                              user?.role === 'guru' ? 'Pantau progres pengajaran dan target harian Anda.' :
                              'Pantau rekap kehadiran dan progres belajar Anda.'}
                        </p>
                    </div>
                </div>
            </div>

            {/* Stats Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px', marginBottom: '32px' }}>
                {renderStatCards()}
            </div>

            <div className="dashboard-grid" style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '32px', alignItems: 'start' }}>
                {/* Main Content Area */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
                    
                    {/* Activity Feed */}
                    <Card 
                        title="Aktivitas Terbaru" 
                        subtitle={user?.role === 'admin' ? "Laporan pengajaran terbaru dari seluruh kelas" : "Riwayat pengajaran terakhir Anda"}
                    >
                        <div style={{ padding: '8px 0' }}>
                            {stats.recent_activities?.length > 0 ? (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                    {stats.recent_activities.map((act: any) => (
                                        <div key={act.id} style={{ display: 'flex', gap: '16px', padding: '16px', background: '#f8fafc', borderRadius: '16px', border: '1px solid #f1f5f9' }}>
                                            <div style={{ padding: '10px', background: 'white', borderRadius: '12px', color: 'var(--primary)', boxShadow: 'var(--shadow-xs)' }}>
                                                <BookOpen size={20} />
                                            </div>
                                            <div style={{ flex: 1 }}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                                                    <span style={{ fontWeight: 800, color: 'var(--text-primary)' }}>{act.nama_kelas}</span>
                                                    <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)' }}>{new Date(act.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</span>
                                                </div>
                                                <p style={{ fontSize: '13px', margin: 0, color: 'var(--text-secondary)' }}>
                                                    {user?.role === 'admin' && <span style={{ fontWeight: 700, color: 'var(--primary)' }}>{act.guru_nama}</span>} Menyampaikan materi <span style={{ fontWeight: 700 }}>{act.nama_kitab}</span> sampai hal. {act.halaman}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-muted)' }}>
                                    <Clock size={40} style={{ opacity: 0.1, marginBottom: '16px' }} />
                                    <p style={{ fontSize: '14px', fontWeight: 500 }}>Belum ada aktivitas pengajaran tercatat hari ini.</p>
                                </div>
                            )}
                        </div>
                    </Card>

                    {/* Analytics / Breakdown */}
                    <Card title="Statistik Bulanan" subtitle="Grafik capaian pengajaran dan kehadiran santri">
                        <AnalyticsChart />
                    </Card>
                </div>

                {/* Sidebar area */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
                    
                    {/* Ongoing Session Box */}
                    <div className="card" style={{ 
                        padding: '24px', 
                        background: 'linear-gradient(135deg, var(--primary) 0%, #059669 100%)', 
                        color: 'white',
                        borderRadius: '24px',
                        boxShadow: '0 20px 40px rgba(22, 163, 74, 0.2)',
                        position: 'relative',
                        overflow: 'hidden'
                    }}>
                        <div style={{ position: 'absolute', top: '-20px', right: '-20px', opacity: 0.1 }}>
                            <Clock size={120} />
                        </div>
                        <div style={{ position: 'relative', zIndex: 1 }}>
                            <div style={{ fontSize: '11px', fontWeight: 800, background: 'rgba(255,255,255,0.2)', width: 'fit-content', padding: '4px 12px', borderRadius: '100px', marginBottom: '16px', letterSpacing: '1px' }}>
                                SESI SEKARANG
                            </div>
                            {stats.current_session ? (
                                <>
                                    <h2 style={{ fontSize: '32px', fontWeight: 900, margin: '0 0 8px 0' }}>{stats.current_session.nama_sesi}</h2>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', opacity: 0.9, fontSize: '14px', fontWeight: 600 }}>
                                        <Clock size={16} /> {stats.current_session.jam_mulai} - {stats.current_session.jam_selesai}
                                    </div>
                                </>
                            ) : (
                                <>
                                    <h2 style={{ fontSize: '24px', fontWeight: 900, margin: '0 0 8px 0' }}>Waktu Istirahat</h2>
                                    <p style={{ margin: 0, opacity: 0.8, fontSize: '14px' }}>Tidak ada sesi pengajaran aktif saat ini.</p>
                                </>
                            )}
                        </div>
                    </div>

                    {/* Quick Access / Segment Targets */}
                    <Card title="Target Segmen Kita">
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            {user?.role === 'guru' && stats.my_classes?.length > 0 ? (
                                stats.my_classes.map((cls: any) => (
                                    <div key={cls.id} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <span style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-primary)' }}>{cls.nama_kelas}</span>
                                            <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--primary)', background: 'var(--primary-glow)', padding: '2px 8px', borderRadius: '100px' }}>
                                                Hal. {cls.end_page}
                                            </span>
                                        </div>
                                        <div style={{ width: '100%', height: '8px', background: '#f1f5f9', borderRadius: '100px', overflow: 'hidden' }}>
                                            <div style={{ width: '75%', height: '100%', background: 'var(--primary)', borderRadius: '100px' }} />
                                        </div>
                                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>
                                            Materi: {cls.nama_kitab || 'Belum diatur'}
                                        </div>
                                    </div>
                                ))
                            ) : isAdmin ? (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                    <button onClick={() => window.location.href='/dashboard/santri'} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', background: '#f8fafc', border: '1px solid #f1f5f9', borderRadius: '12px', color: 'var(--text-primary)', fontWeight: 700, cursor: 'pointer', textAlign: 'left' }}>
                                        <UserCheck size={18} /> Verifikasi Santri Baru
                                    </button>
                                    <button onClick={() => window.location.href='/dashboard/absensi'} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', background: '#f8fafc', border: '1px solid #f1f5f9', borderRadius: '12px', color: 'var(--text-primary)', fontWeight: 700, cursor: 'pointer', textAlign: 'left' }}>
                                        <ClipboardList size={18} /> Rekap Absensi Global
                                    </button>
                                </div>
                            ) : (
                                <div style={{ textAlign: 'center', padding: '20px 0', color: 'var(--text-muted)', fontSize: '13px' }}>
                                    Tidak ada target segmen aktif.
                                </div>
                            )}
                        </div>
                    </Card>

                </div>
            </div>
        </div>
    );
}
