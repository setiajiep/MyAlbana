import { useState, useEffect } from 'react';
import { getErrorMessage } from '../../utils/error';
import { useParams, useNavigate } from 'react-router-dom';
import apiClient from '../../services/api';
import {
    Target, Calendar, Clock,
    Printer, ArrowLeft,
    Inbox, Sparkles, TrendingUp
} from 'lucide-react';
import { useToast } from '../../hooks/useToast';
import { ToastContainer } from '../../components/ui/Toast';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { Badge } from '../../components/ui/Badge';

export function TargetHarianPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { toasts, addToast, removeToast } = useToast();
    const [loading, setLoading] = useState(true);

    interface TargetAcuan {
        nama_sesi: string;
        avgPacing: number;
    }
    interface TargetScheduleItem {
        date: string;
        nama_sesi: string;
        nama_kitab?: string;
        guru_nama?: string;
        start_page?: number;
        end_page?: number;
        totalPacing?: number;
        totalCumulativePacing?: number;
        [key: string]: unknown;
    }
    interface TargetStats {
        totalSegments?: number;
        totalActualSessions?: number;
    }
    // Data state
    const [kelasData, setKelasData] = useState<{ nama_kelas?: string } | null>(null);
    const [acuan, setAcuan] = useState<TargetAcuan[]>([]);
    const [schedule, setSchedule] = useState<TargetScheduleItem[]>([]);
    const [stats, setStats] = useState<TargetStats | null>(null);
    const [sesiFilter, setSesiFilter] = useState<string>('all');
    const [rangeFilter, setRangeFilter] = useState<'upcoming' | 'all'>('upcoming');

    useEffect(() => {
        if (!id) return;
        const fetchData = async () => {
            setLoading(true);
            try {
                const [kelasRes, targetRes] = await Promise.all([
                    apiClient.get(`/api/kelas/${id}`),
                    apiClient.get(`/api/target-harian/${id}`)
                ]);
                setKelasData(kelasRes.data.data || kelasRes.data);
                const data = targetRes.data.data;
                setAcuan(data.acuan || []);
                setSchedule(data.schedule || []);
                setStats(data.stats || null);
            } catch (err: unknown) {
                addToast('error', getErrorMessage(err, 'Gagal memuat data target harian'));
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [id, addToast]);

    const todayISO = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });

    const formatDate = (dateStr: string) => {
        const date = new Date(dateStr + 'T00:00:00');
        return date.toLocaleDateString('id-ID', {
            weekday: 'long',
            day: 'numeric',
            month: 'short',
            timeZone: 'Asia/Jakarta'
        });
    };

    if (loading) {
        return <LoadingSpinner message="Menghitung proyeksi target akademik..." />;
    }

    const filteredSchedule = schedule.filter((day) => {
        const matchSesi = sesiFilter === 'all' || day.nama_sesi === sesiFilter;
        const matchRange = rangeFilter === 'all' || day.date >= todayISO;
        return matchSesi && matchRange;
    });

    return (
        <div className="page-content animate-fade-in" style={{ maxWidth: '1200px', margin: '0 auto' }}>
            <ToastContainer toasts={toasts} removeToast={removeToast} />

            <div style={{ marginBottom: 16 }}>
                <button
                    type="button"
                    onClick={() => navigate(`/dashboard/kelas/${id}`)}
                    className="btn btn-ghost btn-sm"
                    style={{
                        display: 'inline-flex', alignItems: 'center', gap: 8,
                        padding: '8px 14px', minHeight: 40, borderRadius: 12,
                        background: 'var(--surface)', border: '1px solid var(--border)',
                        fontSize: 13, fontWeight: 700
                    }}
                >
                    <ArrowLeft size={15} /> Kembali ke Kelas
                </button>
            </div>

            <div className="premium-header">
                <div className="premium-header-content">
                    <div className="premium-header-icon-box">
                        <Target size={26} />
                    </div>
                    <div className="premium-header-text">
                        <h1 className="premium-header-title">Target Harian {kelasData?.nama_kelas || ''}</h1>
                        <p className="premium-header-subtitle">
                            Proyeksi pencapaian materi otomatis berdasarkan target guru dan jadwal sesi.
                        </p>
                    </div>
                </div>
                <button
                    type="button"
                    className="btn btn-primary"
                    style={{ minHeight: 44, borderRadius: 12, gap: 8, padding: '10px 20px' }}
                    onClick={() => window.print()}
                >
                    <Printer size={17} /> Cetak Target
                </button>
            </div>

            {schedule.length > 0 ? (
                <div className="animate-fade-in">
                    {/* 1. Acuan Target Per Sesi Grid */}
                    <div style={{ marginBottom: 32 }}>
                        <h2 style={{ fontSize: 16.5, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                            <Sparkles size={18} style={{ color: 'var(--accent-gold)' }} /> Acuan Target Per Sesi
                        </h2>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 240px), 1fr))', gap: 14 }}>
                            {acuan.map((a, idx) => (
                                <div
                                    key={idx}
                                    className="card"
                                    style={{
                                        padding: 18, borderRadius: 18, border: '1px solid var(--border)',
                                        background: 'var(--surface)',
                                        display: 'flex', flexDirection: 'column', gap: 12, position: 'relative', overflow: 'hidden'
                                    }}
                                >
                                    <div style={{ position: 'absolute', top: -8, right: -8, opacity: 0.06, color: 'var(--primary)' }}>
                                        <TrendingUp size={72} />
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                        <div style={{ background: 'var(--primary-glow)', padding: 8, borderRadius: 10, color: 'var(--primary)', display: 'flex' }}>
                                            <Clock size={16} />
                                        </div>
                                        <span style={{ fontWeight: 700, color: 'var(--text-secondary)', fontSize: 14 }}>{a.nama_sesi}</span>
                                    </div>
                                    <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--text-primary)', display: 'flex', alignItems: 'baseline', gap: 6 }}>
                                        {a.avgPacing} <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)' }}>Hal / Sesi</span>
                                    </div>
                                </div>
                            ))}

                            {/* Stats Summary Card */}
                            <div className="card" style={{
                                padding: 18, borderRadius: 18, border: 'none',
                                background: 'linear-gradient(135deg, var(--primary) 0%, var(--primary-light) 100%)',
                                color: 'var(--ivory)',
                                display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 6
                            }}>
                                <div style={{ fontSize: 11.5, fontWeight: 700, opacity: 0.9, letterSpacing: '0.04em' }}>TOTAL SEGMEN GURU</div>
                                <div style={{ fontSize: 32, fontWeight: 800, lineHeight: 1.1 }}>{stats?.totalSegments ?? 0}</div>
                                <div style={{ fontSize: 12.5, opacity: 0.9, display: 'flex', alignItems: 'center', gap: 6 }}>
                                    <Calendar size={13} /> {stats?.totalActualSessions ?? 0} Pertemuan Terjadwal
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* 2. Detailed Daily Cards - Cumulative Logic */}
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 14 }}>
                            <h2 style={{ fontSize: 16.5, fontWeight: 800, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 8 }}>
                                <Calendar size={18} style={{ color: 'var(--primary)' }} /> Proyeksi Harian (Akumulasi)
                            </h2>

                            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                {[
                                    { id: 'upcoming' as const, label: 'Hari Ini & Mendatang' },
                                    { id: 'all' as const, label: `Semua (${schedule.length})` },
                                ].map(r => {
                                    const active = rangeFilter === r.id;
                                    return (
                                        <button
                                            key={r.id}
                                            type="button"
                                            onClick={() => setRangeFilter(r.id)}
                                            style={{
                                                padding: '6px 12px',
                                                minHeight: 36,
                                                borderRadius: 999,
                                                fontSize: 12.5,
                                                fontWeight: active ? 700 : 600,
                                                background: active ? 'var(--primary)' : 'var(--surface)',
                                                color: active ? 'var(--ivory)' : 'var(--text-secondary)',
                                                border: `1px solid ${active ? 'var(--primary)' : 'var(--border)'}`,
                                            }}
                                        >
                                            {r.label}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {acuan.length > 1 && (
                            <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 6, marginBottom: 14 }}>
                                <button
                                    type="button"
                                    onClick={() => setSesiFilter('all')}
                                    style={{
                                        padding: '6px 12px', minHeight: 36, borderRadius: 999, fontSize: 12.5,
                                        fontWeight: sesiFilter === 'all' ? 700 : 600, whiteSpace: 'nowrap', flexShrink: 0,
                                        background: sesiFilter === 'all' ? 'var(--primary-glow)' : 'var(--surface)',
                                        color: sesiFilter === 'all' ? 'var(--primary)' : 'var(--text-secondary)',
                                        border: `1px solid ${sesiFilter === 'all' ? 'var(--primary)' : 'var(--border)'}`
                                    }}
                                >
                                    Semua Sesi
                                </button>
                                {acuan.map((a, i) => (
                                    <button
                                        key={i}
                                        type="button"
                                        onClick={() => setSesiFilter(a.nama_sesi)}
                                        style={{
                                            padding: '6px 12px', minHeight: 36, borderRadius: 999, fontSize: 12.5,
                                            fontWeight: sesiFilter === a.nama_sesi ? 700 : 600, whiteSpace: 'nowrap', flexShrink: 0,
                                            background: sesiFilter === a.nama_sesi ? 'var(--primary-glow)' : 'var(--surface)',
                                            color: sesiFilter === a.nama_sesi ? 'var(--primary)' : 'var(--text-secondary)',
                                            border: `1px solid ${sesiFilter === a.nama_sesi ? 'var(--primary)' : 'var(--border)'}`
                                        }}
                                    >
                                        {a.nama_sesi}
                                    </button>
                                ))}
                            </div>
                        )}

                        {filteredSchedule.length === 0 ? (
                            <div className="card" style={{ padding: '32px 16px', textAlign: 'center', color: 'var(--text-muted)' }}>
                                Tidak ada jadwal untuk filter ini. Coba pilih &ldquo;Semua&rdquo;.
                            </div>
                        ) : (
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 250px), 1fr))', gap: 12 }}>
                                {filteredSchedule.map((day, idx) => {
                                    const isToday = day.date === todayISO;
                                    const dayDate = new Date(day.date + 'T00:00:00');
                                    return (
                                        <div
                                            key={idx}
                                            className="card"
                                            style={{
                                                padding: '14px 16px',
                                                borderRadius: 16,
                                                border: isToday ? '2px solid var(--primary)' : '1px solid var(--border)',
                                                background: 'var(--surface)',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'space-between',
                                                gap: 10
                                            }}
                                        >
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                                    <span style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)' }}>
                                                        {formatDate(day.date).split(',')[0]} · {day.nama_sesi}
                                                    </span>
                                                    {isToday && <Badge variant="success">HARI INI</Badge>}
                                                </div>
                                                <div style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', gap: 6, alignItems: 'center' }}>
                                                    <span>{dayDate.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}</span>
                                                    <span>·</span>
                                                    <span style={{ color: 'var(--primary)', fontWeight: 700 }}>+{day.totalPacing} hlm</span>
                                                </div>
                                            </div>
                                            <div style={{ textAlign: 'right', flexShrink: 0 }}>
                                                <div style={{ fontSize: 10.5, color: 'var(--text-muted)', fontWeight: 700 }}>Target</div>
                                                <div style={{ fontSize: 19, fontWeight: 800, color: 'var(--primary)', lineHeight: 1.15 }}>
                                                    Hal. {day.totalCumulativePacing}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>
            ) : (
                <div className="card" style={{ textAlign: 'center', padding: '56px 20px', borderRadius: 20, border: '1px dashed var(--border)' }}>
                    <div style={{ background: 'var(--surface-hover)', width: 68, height: 68, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 18px' }}>
                        <Inbox size={34} style={{ color: 'var(--text-muted)' }} />
                    </div>
                    <h3 style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-primary)' }}>Belum Ada Data Target</h3>
                    <p style={{ color: 'var(--text-muted)', marginTop: 8, maxWidth: '400px', margin: '8px auto 0', fontSize: 14 }}>
                        Guru belum dikonfigurasi targetnya untuk kelas ini. Silakan atur di menu <b>Pengaturan Guru</b> terlebih dahulu.
                    </p>
                    <button
                        type="button"
                        onClick={() => navigate(`/dashboard/kelas/${id}`)}
                        className="btn btn-primary"
                        style={{ marginTop: 20, borderRadius: 12 }}
                    >
                        Ke Pengaturan Guru
                    </button>
                </div>
            )}
        </div>
    );
}
