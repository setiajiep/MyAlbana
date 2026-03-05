import { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { dashboardService } from '../../services/services';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { StatCard } from '../../components/ui/StatCard';
import { Card } from '../../components/ui/Card';
import { AnalyticsChart } from '../../components/ui/AnalyticsChart';
import {
    Users, GraduationCap, BookOpen, UserCheck,
    Clock
} from 'lucide-react';

export function DashboardPage() {
    const { user } = useAuth();
    const [stats, setStats] = useState<any>({});
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        dashboardService.getStats()
            .then(setStats)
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

    return (
        <div className="animate-fade-in">
            <header style={{ marginBottom: '32px' }}>
                <h1 style={{ fontSize: '24px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    {getGreeting()}, {user?.name.split(' ')[0]}
                </h1>
                <p style={{ color: 'var(--text-secondary)', marginTop: '4px' }}>
                    Welcome back to MyAlbana Management. Here's what's happening today.
                </p>
            </header>

            {/* Stats Grid */}
            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                gap: '24px',
                marginBottom: '32px'
            }}>
                <StatCard
                    title="Total Santri"
                    value={stats.total_santri || 0}
                    icon={Users}
                />
                <StatCard
                    title="Guru Aktif"
                    value={stats.total_guru || 0}
                    icon={GraduationCap}
                />
                <StatCard
                    title="Menunggu Validasi"
                    value={stats.santri_pending || 0}
                    icon={UserCheck}
                />
                <StatCard
                    title="Total Kitab"
                    value={stats.total_kitab || 0}
                    icon={BookOpen}
                />
            </div>

            <div className="dashboard-grid">
                {/* Main Content Area */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                    <Card title="Attendance Overview" subtitle="Weekly students attendance reports">
                        <AnalyticsChart />
                    </Card>

                    <Card title="Aktivitas Terbaru" subtitle="Pembaruan terakhir dari sistem">
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px', padding: '20px 0', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                            <Clock size={40} style={{ opacity: 0.2 }} />
                            <p style={{ fontSize: '14px' }}>Belum ada aktivitas terbaru saat ini.</p>
                        </div>
                    </Card>
                </div>

                {/* Sidebar/Panel Area */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                    <Card title="Jadwal Kelas Mendatang">
                        <div style={{ padding: '20px 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: '14px' }}>
                            Tidak ada jadwal kelas untuk saat ini.
                        </div>
                    </Card>
                </div>
            </div>

        </div>
    );
}
