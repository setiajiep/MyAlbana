import { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { dashboardService } from '../../services/services';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { StatCard } from '../../components/ui/StatCard';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { AnalyticsChart } from '../../components/ui/AnalyticsChart';
import {
    Users, GraduationCap, BookOpen, CheckSquare,
    BookMarked, UserCheck,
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
                    trend={{ value: '12%', isUp: true }}
                />
                <StatCard
                    title="Guru Aktif"
                    value={stats.total_guru || 0}
                    icon={GraduationCap}
                    trend={{ value: '2', isUp: true }}
                />
                <StatCard
                    title="Menunggu Validasi"
                    value={stats.santri_pending || 0}
                    icon={UserCheck}
                    trend={{ value: '5', isUp: false }}
                />
                <StatCard
                    title="Total Kitab"
                    value={stats.total_kitab || 0}
                    icon={BookOpen}
                />
            </div>

            <div style={{
                display: 'grid',
                gridTemplateColumns: '2fr 1fr',
                gap: '24px',
                alignItems: 'start'
            }}>
                {/* Main Content Area */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                    <Card title="Attendance Overview" subtitle="Weekly students attendance reports">
                        <AnalyticsChart />
                    </Card>

                    <Card title="Recent Activity" subtitle="Latest updates from the system">
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            {[
                                { user: 'Ust. Ahmad', action: 'filled jurnal for', target: 'Kitab Safinah', time: '2 hours ago', icon: BookMarked },
                                { user: 'Admin', action: 'validated new student', target: 'Muhammad Zaki', time: '5 hours ago', icon: UserCheck },
                                { user: 'Ustz. Fatimah', action: 'took attendance for', target: 'Kelas A', time: 'Yesterday', icon: CheckSquare },
                            ].map((item, i) => (
                                <div key={i} style={{ display: 'flex', gap: '16px', alignItems: 'flex-start' }}>
                                    <div style={{
                                        padding: '8px',
                                        borderRadius: '8px',
                                        background: 'var(--background)',
                                        color: 'var(--text-secondary)'
                                    }}>
                                        <item.icon size={16} />
                                    </div>
                                    <div style={{ flex: 1 }}>
                                        <p style={{ fontSize: '14px' }}>
                                            <span style={{ fontWeight: 600 }}>{item.user}</span> {item.action} <span style={{ fontWeight: 600 }}>{item.target}</span>
                                        </p>
                                        <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>{item.time}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </Card>
                </div>

                {/* Sidebar/Panel Area */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                    <Card title="Upcoming Classes">
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            {[
                                { title: 'Kitab Jurumiyyah', time: '08:00 - 09:30', room: 'Lantai 1' },
                                { title: 'Kitab Taqrib', time: '10:00 - 11:30', room: 'Lantai 2' },
                                { title: 'Tahfidz Qur\'an', time: '13:00 - 15:00', room: 'Masjid' },
                            ].map((cls, i) => (
                                <div key={i} style={{
                                    padding: '12px',
                                    borderRadius: '12px',
                                    border: '1px solid var(--border-light)',
                                    background: 'var(--surface)'
                                }}>
                                    <p style={{ fontWeight: 600 }}>{cls.title}</p>
                                    <div style={{
                                        display: 'flex',
                                        gap: '8px',
                                        marginTop: '4px',
                                        fontSize: '12px',
                                        color: 'var(--text-secondary)'
                                    }}>
                                        <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                            <Clock size={12} /> {cls.time}
                                        </span>
                                        <span>•</span>
                                        <span>{cls.room}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </Card>

                    <Card title="System Announcements">
                        <div style={{
                            background: 'var(--primary-glow)',
                            padding: '16px',
                            borderRadius: '12px',
                            border: '1px solid rgba(22, 163, 74, 0.2)'
                        }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                                <Badge variant="success">New Update</Badge>
                                <span style={{ fontSize: '11px', color: 'var(--primary)' }}>March 2026</span>
                            </div>
                            <p style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-primary)' }}>
                                System version 2.0 is now live with enhanced AI reporting.
                            </p>
                        </div>
                    </Card>
                </div>
            </div>

            <style>{`
                @media (max-width: 1024px) {
                    div[style*="grid-template-columns: 2fr 1fr"] {
                        grid-template-columns: 1fr !important;
                    }
                }
            `}</style>
        </div>
    );
}
