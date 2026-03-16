import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import apiClient from '../../services/api';
import { 
    Target, Calendar, Clock, 
    Printer, ArrowLeft,
    Inbox, Sparkles, TrendingUp
} from 'lucide-react';
import { useToast } from '../../hooks/useToast';
import { ToastContainer } from '../../components/ui/Toast';

export function TargetHarianPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { toasts, addToast, removeToast } = useToast();
    const [loading, setLoading] = useState(true);
    
    // Data state
    const [kelasData, setKelasData] = useState<any>(null);
    const [acuan, setAcuan] = useState<any[]>([]);
    const [schedule, setSchedule] = useState<any[]>([]);
    const [stats, setStats] = useState<any>(null);

    useEffect(() => {
        if (!id) return;
        const fetchData = async () => {
            setLoading(true);
            try {
                // Fetch basic class info
                const kelasRes = await apiClient.get(`/api/kelas/${id}`);
                setKelasData(kelasRes.data.data || kelasRes.data);

                // Fetch comprehensive target data
                const targetRes = await apiClient.get(`/api/target-harian/${id}`);
                const data = targetRes.data.data;
                
                setAcuan(data.acuan || []);
                setSchedule(data.schedule || []);
                setStats(data.stats || null);
            } catch (err: any) {
                addToast('error', err.response?.data?.message || 'Gagal memuat data target harian');
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [id]);

    const formatDate = (dateStr: string) => {
        // Handle YYYY-MM-DD as local date rather than UTC to avoid shift
        const date = new Date(dateStr + 'T00:00:00');
        return date.toLocaleDateString('id-ID', { 
            weekday: 'long', 
            day: 'numeric', 
            month: 'short',
            timeZone: 'Asia/Jakarta'
        });
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
                <div className="spinner-large" />
                <p className="text-muted-foreground animate-pulse">Menghitung proyeksi target akademik...</p>
            </div>
        );
    }

    return (
        <div className="page-content animate-fade-in" style={{ padding: '24px', maxWidth: '1400px', margin: '0 auto' }}>
            <ToastContainer toasts={toasts} removeToast={removeToast} />

            <div className="page-header" style={{ marginBottom: 40, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                    <button 
                        onClick={() => navigate(`/dashboard/kelas/${id}`)}
                        className="btn btn-ghost btn-sm" 
                        style={{ marginBottom: 16, gap: 8, paddingLeft: 0, color: 'var(--text-secondary)' }}
                    >
                        <ArrowLeft size={16} /> Kembali ke Detail Kelas
                    </button>
                    <h1 className="page-title" style={{ fontSize: 32, fontWeight: 900, display: 'flex', alignItems: 'center', gap: 16 }}>
                        <div style={{ background: 'linear-gradient(135deg, var(--primary) 0%, #059669 100%)', padding: 14, borderRadius: 20, color: 'white', display: 'flex', boxShadow: '0 10px 20px rgba(16, 185, 129, 0.25)' }}>
                            <Target size={28} />
                        </div>
                        Target Harian {kelasData?.nama_kelas}
                    </h1>
                    <p style={{ color: 'var(--text-secondary)', marginTop: 10, fontSize: 16, fontWeight: 500, maxWidth: '600px' }}>
                        Acuan target pencapaian materi otomatis berdasarkan guru pengajar dan durasi sesi belajar.
                    </p>
                </div>
                <div style={{ display: 'flex', gap: 12 }}>
                    <button className="btn btn-primary" style={{ height: 48, borderRadius: 14, gap: 8, padding: '0 24px' }} onClick={() => window.print()}>
                        <Printer size={18} /> Cetak Jurnal
                    </button>
                </div>
            </div>

            {schedule.length > 0 ? (
                <div className="animate-slide-up">
                    {/* 1. Acuan Target Per Sesi Grid */}
                    <div style={{ marginBottom: 48 }}>
                        <h2 style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 10 }}>
                            <Sparkles size={20} style={{ color: '#f59e0b' }} /> Acuan Target Per Sesi
                        </h2>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 20 }}>
                            {acuan.map((a, idx) => (
                                <div 
                                    key={idx} 
                                    className="card" 
                                    style={{ 
                                        padding: 24, borderRadius: 24, border: 'none', 
                                        background: 'linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)',
                                        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03)',
                                        display: 'flex', flexDirection: 'column', gap: 16, position: 'relative', overflow: 'hidden'
                                    }}
                                >
                                    <div style={{ position: 'absolute', top: -10, right: -10, opacity: 0.05 }}>
                                        <TrendingUp size={80} />
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                        <div style={{ background: 'var(--primary-light)', padding: 8, borderRadius: 12, color: 'var(--primary)' }}>
                                            <Clock size={16} />
                                        </div>
                                        <span style={{ fontWeight: 700, color: 'var(--text-secondary)', fontSize: 14 }}>{a.nama_sesi}</span>
                                    </div>
                                    <div>
                                        <div style={{ fontSize: 32, fontWeight: 900, color: 'var(--text-primary)', display: 'flex', alignItems: 'baseline', gap: 6 }}>
                                            {a.avgPacing} <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-muted)' }}>Hal / Sesi</span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                            {/* Stats Summary Card */}
                            <div className="card" style={{ padding: 24, borderRadius: 24, background: 'var(--primary)', color: 'white', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                                <div style={{ fontSize: 13, fontWeight: 600, opacity: 0.8 }}>TOTAL SEGMENT GURU</div>
                                <div style={{ fontSize: 40, fontWeight: 900 }}>{stats?.totalSegments}</div>
                                <div style={{ marginTop: 8, fontSize: 12, display: 'flex', alignItems: 'center', gap: 4 }}>
                                    <Calendar size={12} /> {stats?.totalActualSessions} Pertemuan Terjadwal
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* 2. Detailed Daily Cards - Cumulative Logic */}
                    <div>
                        <h2 style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 10 }}>
                            <Calendar size={20} style={{ color: 'var(--primary)' }} /> Proyeksi Mingguan (Akumulasi)
                        </h2>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 16 }}>
                            {schedule.map((day, idx) => (
                                <div 
                                    key={idx} 
                                    className="card"
                                    style={{ 
                                        padding: '16px 20px', borderRadius: 20, border: '1px solid rgba(226, 232, 240, 0.6)',
                                        background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                                        boxShadow: '0 4px 10px rgba(0,0,0,0.02)', position: 'relative'
                                    }}
                                >
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                        <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
                                            {formatDate(day.date).split(',')[0]}, {day.nama_sesi}
                                        </div>
                                        <div style={{ fontSize: 11, color: 'var(--text-muted)', display: 'flex', gap: 6, alignItems: 'center' }}>
                                            <span>{new Date(day.date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}</span>
                                            <span style={{ fontSize: 8, opacity: 0.3 }}>•</span>
                                            <span style={{ color: 'var(--primary)', fontWeight: 600 }}> (+{day.totalPacing})</span>
                                        </div>
                                    </div>
                                    <div style={{ textAlign: 'right' }}>
                                        <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Seharusnya</div>
                                        <div style={{ fontSize: 22, fontWeight: 900, color: 'var(--primary)', lineHeight: 1.1 }}>
                                            Hal {day.totalCumulativePacing}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            ) : (
                <div style={{ textAlign: 'center', padding: '100px 20px', background: 'white', borderRadius: 32, border: '2px dashed var(--border)' }}>
                    <div style={{ background: '#f1f5f9', width: 80, height: 80, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px' }}>
                        <Inbox size={40} style={{ color: '#94a3b8' }} />
                    </div>
                    <h3 style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-primary)' }}>Belum Ada Data Target</h3>
                    <p style={{ color: 'var(--text-muted)', marginTop: 8, maxWidth: '400px', margin: '8px auto 0' }}>
                        Guru belum dikonfigurasi targetnya untuk kelas ini. Silakan atur di menu <b>Pengaturan Guru</b> terlebih dahulu.
                    </p>
                    <button 
                        onClick={() => navigate(`/dashboard/kelas/${id}`)}
                        className="btn btn-primary" 
                        style={{ marginTop: 24, borderRadius: 12 }}
                    >
                        Ke Pengaturan Guru
                    </button>
                </div>
            )}
        </div>
    );
}
