import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { kelasService } from '../../../services/kelasService';
import { santriService, guruService, kitabService, absensiService } from '../../../services/services';
import { kegiatanService } from '../../../services/kegiatanService';
import { useAuth } from '../../../contexts/AuthContext';
import { Modal } from '../../../components/ui/Modal';
import { useToast } from '../../../hooks/useToast';
import { ToastContainer } from '../../../components/ui/Toast';
import { Badge } from '../../../components/ui/Badge';
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
import {
    ArrowLeft, Users, Plus, MapPin, CheckCircle2,
    GraduationCap, BookOpen, ClipboardList, BookMarked,
    Trash2, Save, BarChart3, TrendingUp, Clock, ChevronRight
} from 'lucide-react';

import { sesiService } from '../../../services/sesiService';
import { kalenderService } from '../../../services/kalenderService';

type TabType = 'overview' | 'santri' | 'guru' | 'kitab' | 'absensi' | 'jurnal' | 'progres_guru' | 'progres_materi' | 'sesi_kalender';

export function KelasDetailPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const { toasts, addToast, removeToast } = useToast();

    const [activeTab, setActiveTab] = useState<TabType>('overview');
    const [kelasData, setKelasData] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    // Tab Data
    const [santriInKelas, setSantriInKelas] = useState<any[]>([]);
    const [guruInKelas, setGuruInKelas] = useState<any[]>([]);
    const [kitabInKelas, setKitabInKelas] = useState<any[]>([]);
    const [absensiHistory, setAbsensiHistory] = useState<any[]>([]);
    const [jurnalHistory, setJurnalHistory] = useState<any[]>([]);
    const [progressData, setProgressData] = useState<{ guru: any[]; kitab: any[]; current_sesi?: any }>({ guru: [], kitab: [] });
    const [sesiList, setSesiList] = useState<any[]>([]);
    const [kalenderList, setKalenderList] = useState<any[]>([]);

    // Modals & Forms
    const [isSantriModalOpen, setIsSantriModalOpen] = useState(false);
    const [isGuruModalOpen, setIsGuruModalOpen] = useState(false);
    const [isKitabModalOpen, setIsKitabModalOpen] = useState(false);
    const [isAgendaModalOpen, setIsAgendaModalOpen] = useState(false);
    const [isSesiEditModalOpen, setIsSesiEditModalOpen] = useState(false);

    const [availableSantri, setAvailableSantri] = useState<any[]>([]);
    const [availableGuru, setAvailableGuru] = useState<any[]>([]);
    const [availableKitab, setAvailableKitab] = useState<any[]>([]);

    const [selectedSantri, setSelectedSantri] = useState<number[]>([]);
    const [searchQuery, setSearchQuery] = useState('');

    const [guruForm, setGuruForm] = useState({
        guru_id: 0, kitab_id: 0, start_page: '', end_page: '', target_label: '',
        start_date: new Date().toISOString().split('T')[0], start_sesi_id: 0,
        target_date: '', target_sesi_id: 0
    });
    const [kitabForm, setKitabForm] = useState({
        kitab_id: 0, total_halaman: '', keterangan: '',
        start_date: new Date().toISOString().split('T')[0], start_sesi_id: 0,
        target_date: '', target_sesi_id: 0
    });
    const [agendaForm, setAgendaForm] = useState({ tanggal: new Date().toISOString().split('T')[0], sesi_id: '', status: 'libur', keterangan: '' });
    const [sesiForm, setSesiForm] = useState({ id: 0, nama_sesi: '', jam_mulai: '', jam_selesai: '', urutan: 0, aktif: 1 });

    const isAdmin = user?.role === 'admin';

    const fetchData = async () => {
        if (!id) return;
        setLoading(true);
        try {
            const [kRes, skRes, gRes, ktRes, abRes, jrRes, pRes, sRes, klRes] = await Promise.all([
                kelasService.getById(parseInt(id)).catch(() => ({ data: null })),
                kelasService.getSantri(parseInt(id)).catch(() => ({ data: [] })),
                kelasService.getGuru(parseInt(id)).catch(() => ({ data: [] })),
                kelasService.getKitab(parseInt(id)).catch(() => ({ data: [] })),
                absensiService.getAll({ kelas_id: id, limit: 10 }).catch(() => ({ data: [] })),
                kegiatanService.getAll({ kelas_id: id, limit: 10 }).catch(() => ({ data: [] })),
                kelasService.getProgress(parseInt(id)).catch(() => ({ data: { guru: [], kitab: [] } })),
                sesiService.getAll().catch(() => ({ data: [] })),
                kalenderService.getAll().catch(() => ({ data: [] }))
            ]);

            setKelasData(kRes.data);
            setSantriInKelas(skRes.data);
            setGuruInKelas(gRes.data);
            setKitabInKelas(ktRes.data);
            setAbsensiHistory(abRes.data || []);
            setJurnalHistory(jrRes.data || []);
            setProgressData(pRes.data);
            setSesiList(sRes.data);
            setKalenderList(klRes.data);

            if (sRes.data.length > 0) {
                setGuruForm(f => ({ ...f, start_sesi_id: sRes.data[0].id, target_sesi_id: sRes.data[sRes.data.length - 1].id }));
                setKitabForm(f => ({ ...f, start_sesi_id: sRes.data[0].id, target_sesi_id: sRes.data[sRes.data.length - 1].id }));
            }
        } catch (err: any) {
            addToast('error', 'Gagal memuat detail kelas: ' + (err.message || 'Error Unknown'));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchData(); }, [id]);

    // Hardware back button support for Premium Mobile Experience
    useEffect(() => {
        if (activeTab === 'overview') return;

        const handlePopState = (_e: PopStateEvent) => {
            // If the user presses hardware back button, just return to overview
            setActiveTab('overview');
        };

        // Push a dummy state so the next back button press is captured by popstate
        window.history.pushState({ tab: activeTab }, '');
        window.addEventListener('popstate', handlePopState);

        return () => {
            window.removeEventListener('popstate', handlePopState);
        };
    }, [activeTab]);

    // Handle Adds
    const handleAddSantri = async () => {
        if (selectedSantri.length === 0) return;
        setSubmitting(true);
        try {
            await kelasService.addSantri(parseInt(id!), selectedSantri);
            addToast('success', 'Santri berhasil ditambahkan');
            setIsSantriModalOpen(false);
            fetchData();
        } catch { addToast('error', 'Gagal menambahkan santri'); }
        finally { setSubmitting(false); }
    };

    const handleAddGuru = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            await kelasService.addGuru(parseInt(id!), {
                ...guruForm,
                start_page: parseInt(guruForm.start_page),
                end_page: parseInt(guruForm.end_page),
                start_sesi_id: parseInt(guruForm.start_sesi_id as any),
                target_sesi_id: parseInt(guruForm.target_sesi_id as any)
            });
            addToast('success', 'Target guru berhasil dikonfigurasi');
            setIsGuruModalOpen(false);
            fetchData();
        } catch { addToast('error', 'Gagal mengkonfigurasi guru'); }
        finally { setSubmitting(false); }
    };

    const handleAddKitab = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            await kelasService.addKitab(parseInt(id!), {
                ...kitabForm,
                total_halaman: parseInt(kitabForm.total_halaman),
                start_sesi_id: parseInt(kitabForm.start_sesi_id as any),
                target_sesi_id: parseInt(kitabForm.target_sesi_id as any)
            });
            addToast('success', 'Materi berhasil ditambahkan');
            setIsKitabModalOpen(false);
            fetchData();
        } catch { addToast('error', 'Gagal menambahkan materi'); }
        finally { setSubmitting(false); }
    };

    const handleAddAgenda = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            await kalenderService.create({
                ...agendaForm,
                sesi_id: agendaForm.sesi_id ? parseInt(agendaForm.sesi_id) : null
            } as any);
            addToast('success', 'Agenda berhasil disimpan');
            setIsAgendaModalOpen(false);
            fetchData();
        } catch (err: any) { addToast('error', err.response?.data?.message || 'Gagal menyimpan agenda'); }
        finally { setSubmitting(false); }
    };

    const handleUpdateSesi = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            if (sesiForm.id) {
                await sesiService.update(sesiForm.id, sesiForm);
                addToast('success', 'Sesi berhasil diperbarui');
            } else {
                await sesiService.create(sesiForm);
                addToast('success', 'Sesi berhasil dibuat');
            }
            setIsSesiEditModalOpen(false);
            fetchData();
        } catch { addToast('error', 'Gagal menyimpan sesi'); }
        finally { setSubmitting(false); }
    };

    // Deletes
    const handleDeleteGuru = async (mappingId: number) => {
        if (!confirm('Hapus target pengajaran guru ini?')) return;
        try {
            await kelasService.deleteGuru(parseInt(id!), mappingId);
            addToast('success', 'Target guru dihapus');
            fetchData();
        } catch { addToast('error', 'Gagal menghapus'); }
    };

    const handleDeleteKitab = async (mappingId: number) => {
        if (!confirm('Hapus materi dari kelas ini?')) return;
        try {
            await kelasService.deleteKitab(parseInt(id!), mappingId);
            addToast('success', 'Materi dihapus');
            fetchData();
        } catch { addToast('error', 'Gagal menghapus'); }
    };

    // Modal Helpers
    const openSantriModal = async () => {
        setIsSantriModalOpen(true);
        const res = await santriService.getAll({ status: 'aktif', limit: 200 });
        const existingIds = new Set(santriInKelas.map(s => s.id));
        setAvailableSantri(res.data.filter((s: any) => !existingIds.has(s.id)));
    };

    const openGuruModal = async () => {
        setIsGuruModalOpen(true);
        const [gRes, ktRes] = await Promise.all([guruService.getAll(), kelasService.getKitab(parseInt(id!))]);
        setAvailableGuru(gRes.data || []);
        setAvailableKitab(ktRes.data || []);
        if (gRes.data.length > 0) setGuruForm(f => ({ ...f, guru_id: gRes.data[0].id }));
        if (ktRes.data.length > 0) setGuruForm(f => ({ ...f, kitab_id: ktRes.data[0].kitab_id }));
    };

    const openKitabModal = async () => {
        setIsKitabModalOpen(true);
        const res = await kitabService.getAll({ limit: 100 });
        setAvailableKitab(res.data || []);
        if (res.data.length > 0) setKitabForm(f => ({ ...f, kitab_id: res.data[0].id }));
    };

    if (loading && !kelasData) return <div className="page-content"><LoadingSpinner fullPage /></div>;

    return (
        <div className="page-content animate-fade-in" style={{ padding: '16px', maxWidth: '100%' }}>
            <ToastContainer toasts={toasts} removeToast={removeToast} />

            {activeTab !== 'overview' && (
                <div style={{ marginBottom: 20, display: 'flex', alignItems: 'center' }}>
                    <button
                        className="btn btn-ghost"
                        onClick={() => window.history.back()}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 12,
                            padding: '10px 16px',
                            borderRadius: '12px',
                            background: 'rgba(0,0,0,0.03)'
                        }}
                    >
                        <ArrowLeft size={20} /> <span style={{ fontWeight: 700, fontSize: 16 }}>Kembali</span>
                    </button>
                </div>
            )}

            <div className="card" style={{
                padding: '32px 24px',
                marginBottom: 24,
                background: 'linear-gradient(145deg, var(--primary) 0%, #065f46 100%)',
                color: 'white',
                border: 'none',
                position: 'relative',
                overflow: 'hidden',
                borderRadius: '24px',
                boxShadow: '0 12px 30px rgba(5, 150, 105, 0.15)'
            }}>
                <div style={{ position: 'absolute', top: -40, right: -40, opacity: 0.1, transform: 'rotate(-10deg)' }}>
                    <Landmark size={180} color="white" />
                </div>
                <div style={{ position: 'relative', zIndex: 1 }}>
                    <div style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        background: 'rgba(255,255,255,0.2)',
                        padding: '4px 12px',
                        borderRadius: '100px',
                        fontSize: '11px',
                        fontWeight: 700,
                        marginBottom: 12,
                        backdropFilter: 'blur(8px)'
                    }}>
                        <div style={{ width: 6, height: 6, background: '#4ade80', borderRadius: '50%' }}></div>
                        DETAIL KELAS
                    </div>
                    <h1 style={{ fontSize: 32, fontWeight: 900, color: 'white', letterSpacing: '-0.5px', marginBottom: 8 }}>{kelasData?.nama_kelas}</h1>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, color: 'rgba(255,255,255,0.9)' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 15 }}><MapPin size={16} /> {kelasData?.gedung || '-'}</span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 15 }}><Users size={16} /> {santriInKelas.length} Santri</span>
                    </div>
                </div>
            </div>

            {/* Overview Hub (Grid of Cards) */}
            {activeTab === 'overview' ? (
                <div className="hub-grid">
                    <HubCard
                        icon={<Users size={24} />}
                        title="Daftar Santri"
                        subtitle={`${santriInKelas.length} santri terdaftarkan. Kelola data dan status santri di kelas ini.`}
                        footerText="Buka Daftar"
                        onClick={() => setActiveTab('santri')}
                    />
                    <HubCard
                        icon={<BarChart3 size={24} />}
                        title="Progres Capaian"
                        subtitle="Pantau capaian setoran hafalan atau pengajian setiap santri secara detail."
                        footerText="Lihat Progres"
                        onClick={() => setActiveTab('progres_guru')}
                    />
                    <HubCard
                        icon={<ClipboardList size={24} />}
                        title="Absensi & Jurnal"
                        subtitle="Rekapitulasi kehadiran dan catatan kegiatan harian di dalam kelas."
                        footerText="Kelola Data"
                        onClick={() => setActiveTab('absensi')}
                    />
                    <HubCard
                        icon={<TrendingUp size={24} />}
                        title="Progres Materi"
                        subtitle="Analisis progres penyelesaian kitab dan materi yang dipelajari."
                        footerText="Detail Materi"
                        onClick={() => setActiveTab('progres_materi')}
                    />
                    {isAdmin && (
                        <>
                            <HubCard
                                icon={<GraduationCap size={24} />}
                                title="Pengaturan Guru"
                                subtitle="Atur penugasan guru pengajar dan target materi untuk kelas ini."
                                footerText="Konfigurasi"
                                onClick={() => setActiveTab('guru')}
                            />
                            <HubCard
                                icon={<BookOpen size={24} />}
                                title="Materi Pengajian"
                                subtitle="Kelola kitab-kitab yang menjadi kurikulum utama di kelas ini."
                                footerText="Atur Kitab"
                                onClick={() => setActiveTab('kitab')}
                            />
                            <HubCard
                                icon={<Clock size={24} />}
                                title="Sesi & Kalender"
                                subtitle="Manajemen waktu pengajaran dan jadwal libur atau kegiatan khusus."
                                footerText="Buka Sesi"
                                onClick={() => setActiveTab('sesi_kalender')}
                            />
                        </>
                    )}
                </div>
            ) : (
                /* Detail Section View */
                <div className="animate-fade-in" style={{ paddingBottom: 40 }}>
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                        marginBottom: 24,
                        padding: '0 4px'
                    }}>
                        <div className="hub-card-icon" style={{ width: 40, height: 40 }}>
                            {activeTab === 'santri' && <Users size={20} />}
                            {activeTab === 'progres_guru' && <BarChart3 size={20} />}
                            {activeTab === 'absensi' && <ClipboardList size={20} />}
                            {activeTab === 'guru' && <GraduationCap size={20} />}
                            {activeTab === 'kitab' && <BookOpen size={20} />}
                            {activeTab === 'sesi_kalender' && <Clock size={20} />}
                            {activeTab === 'progres_materi' && <TrendingUp size={20} />}
                        </div>
                        <h2 style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-primary)', textTransform: 'capitalize' }}>
                            {activeTab.replace('_', ' ')}
                        </h2>
                    </div>
                    {activeTab === 'santri' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 4px' }}>
                                <div>
                                    <h3 style={{ fontSize: 18, fontWeight: 800 }}>Daftar Santri</h3>
                                    <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>{santriInKelas.length} santri aktif</p>
                                </div>
                                {isAdmin && (
                                    <button
                                        className="btn btn-primary btn-sm"
                                        onClick={openSantriModal}
                                        style={{ borderRadius: '12px', padding: '8px 16px', height: 'auto' }}
                                    >
                                        <Plus size={16} /> Tambah
                                    </button>
                                )}
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 12 }}>
                                {santriInKelas.length === 0 ? (
                                    <div className="card" style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
                                        Belum ada santri di kelas ini.
                                    </div>
                                ) : (
                                    santriInKelas.map((s: any) => (
                                        <div key={s.id} className="card" style={{
                                            padding: '16px 20px',
                                            borderRadius: '20px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                            boxShadow: '0 4px 12px rgba(0,0,0,0.03)',
                                            border: '1px solid var(--border-light)'
                                        }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                                                <div style={{
                                                    width: 48,
                                                    height: 48,
                                                    background: 'var(--primary-glow)',
                                                    color: 'var(--primary)',
                                                    borderRadius: '16px',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    fontWeight: 800,
                                                    fontSize: 18
                                                }}>
                                                    {s.nama.charAt(0)}
                                                </div>
                                                <div>
                                                    <div style={{ fontWeight: 800, fontSize: 16, color: 'var(--text-primary)' }}>{s.nama}</div>
                                                    <div style={{ fontSize: 13, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                                                        <MapPin size={12} /> {s.daerah}
                                                    </div>
                                                </div>
                                            </div>
                                            <Badge variant={s.status === 'aktif' ? 'success' : 'error'}>{s.status.toUpperCase()}</Badge>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    )}

                    {activeTab === 'progres_guru' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                            <div className="card" style={{ padding: 20, borderRadius: '20px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                                    <h3 style={{ fontSize: 18, fontWeight: 700 }}>Capaian Pengajaran</h3>
                                    {progressData.current_sesi && (
                                        <Badge variant="info">Sesi: {progressData.current_sesi.nama_sesi}</Badge>
                                    )}
                                </div>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
                                    {progressData.guru.length === 0 ? <p style={{ color: 'var(--text-muted)', padding: 20 }}>Belum ada data progres guru.</p> :
                                        progressData.guru.map((g: any) => {
                                            const totalRange = (g.end_page || 0) - (g.start_page || 0);
                                            const rawPercent = totalRange > 0 ? ((g.last_page || g.start_page) - g.start_page) / totalRange * 100 : 0;
                                            const targetPercent = totalRange > 0 ? ((g.target_page_should || g.start_page) - g.start_page) / totalRange * 100 : 0;
                                            const percent = Math.min(100, Math.max(0, rawPercent));
                                            const tPercent = Math.min(100, Math.max(0, targetPercent));
                                            const isBehind = percent < tPercent - 2;

                                            return (
                                                <div key={g.id} className="card" style={{ padding: 16, background: '#f8fafc', border: `1px solid ${isBehind ? '#fee2e2' : 'transparent'}`, borderRadius: '16px' }}>
                                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                                                        <div style={{ fontWeight: 700, fontSize: 15 }}>{g.nama_guru}</div>
                                                        {isBehind && <Badge variant="error" className="animate-pulse">Slow</Badge>}
                                                    </div>
                                                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 12 }}>{g.nama_kitab || 'Materi'} | Hal {g.start_page}-{g.end_page}</div>

                                                    <div style={{ height: 8, background: '#e2e8f0', borderRadius: 10, position: 'relative', marginBottom: 12 }}>
                                                        <div style={{ height: '100%', width: `${percent}%`, background: isBehind ? '#ef4444' : 'var(--primary)', borderRadius: 10, transition: 'width 0.8s ease' }} />
                                                        <div style={{ position: 'absolute', top: -4, left: `${tPercent}%`, height: 16, width: 2, background: 'rgba(0,0,0,0.3)', zIndex: 2 }}></div>
                                                    </div>

                                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, fontWeight: 700, textTransform: 'uppercase', opacity: 0.7 }}>
                                                        <span style={{ color: isBehind ? '#ef4444' : 'var(--text-primary)' }}>RIIL: HAL {g.last_page || g.start_page}</span>
                                                        <span style={{ color: 'var(--primary)' }}>TARGET: HAL {g.target_page_should || g.start_page}</span>
                                                    </div>
                                                </div>
                                            );
                                        })
                                    }
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'progres_materi' && (
                        <div style={{ padding: 24 }}>
                            <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 30 }}>Progres Kitab Keseluruhan</h3>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
                                {progressData.kitab.length === 0 ? <p style={{ color: 'var(--text-muted)' }}>Belum ada materi pelajaran yang dipantau.</p> :
                                    progressData.kitab.map((k: any) => {
                                        const percent = k.total_halaman ? Math.min(100, (k.current_page || 0) / k.total_halaman * 100) : 0;
                                        const targetPercent = k.total_halaman ? Math.min(100, (k.target_page_should || 0) / k.total_halaman * 100) : 0;
                                        const isBehind = percent < targetPercent - 1;

                                        return (
                                            <div key={k.id}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12, alignItems: 'flex-end' }}>
                                                    <div>
                                                        <div style={{ fontWeight: 800, fontSize: 18, color: 'var(--text-primary)' }}>{k.nama_kitab}</div>
                                                        <div style={{ fontSize: 13, color: 'var(--text-secondary)', display: 'flex', gap: 12 }}>
                                                            <span>Target: {k.total_halaman} Hal</span>
                                                            <span>•</span>
                                                            <span style={{ color: 'var(--primary)', fontWeight: 600 }}>Sasaran Sesi Ini: Hal {k.target_page_should || 0}</span>
                                                        </div>
                                                    </div>
                                                    <div style={{ textAlign: 'right' }}>
                                                        <div style={{ fontWeight: 800, color: isBehind ? '#ef4444' : 'var(--primary)', fontSize: 24 }}>{percent.toFixed(1)}%</div>
                                                        {isBehind && <div style={{ fontSize: 11, color: '#ef4444', fontWeight: 700 }}>⚠️ BEHIND SCHEDULE</div>}
                                                    </div>
                                                </div>
                                                <div style={{ height: 16, background: '#f1f5f9', borderRadius: 20, position: 'relative', overflow: 'visible' }}>
                                                    {/* Actual Progress Bar */}
                                                    <div style={{ height: '100%', width: `${percent}%`, background: isBehind ? 'linear-gradient(90deg, #ef4444 0%, #f87171 100%)' : 'linear-gradient(90deg, var(--primary) 0%, #3b82f6 100%)', borderRadius: 20, transition: 'width 0.5s ease', boxShadow: '0 0 10px rgba(79, 70, 229, 0.2)' }} />

                                                    {/* Target Marker */}
                                                    <div style={{
                                                        position: 'absolute', top: -5, left: `${targetPercent}%`, height: 26, width: 3,
                                                        background: 'var(--primary)', boxShadow: '0 0 8px var(--primary)',
                                                        zIndex: 10
                                                    }}>
                                                        <div style={{ position: 'absolute', top: -16, left: -25, width: 50, textAlign: 'center', fontSize: 10, fontWeight: 800, color: 'var(--primary)' }}>TARGET</div>
                                                    </div>
                                                </div>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8 }}>
                                                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Mulai: {k.start_date || '-'}</span>
                                                    <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>Saat ini: Halaman {k.current_page || 0}</span>
                                                </div>
                                            </div>
                                        );
                                    })
                                }
                            </div>
                        </div>
                    )}

                    {activeTab === 'guru' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 4px' }}>
                                <h3 style={{ fontSize: 18, fontWeight: 800 }}>Penugasan Guru</h3>
                                {isAdmin && <button className="btn btn-primary btn-sm" onClick={openGuruModal} style={{ borderRadius: '12px' }}><Plus size={16} /> Atur Target</button>}
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 12 }}>
                                {guruInKelas.length === 0 ? (
                                    <div className="card" style={{ padding: 40, textAlign: 'center' }}>Belum ada pembagian tugas guru.</div>
                                ) : (
                                    guruInKelas.map((g: any) => (
                                        <div key={g.id} className="card" style={{ padding: 20, borderRadius: '20px', border: '1px solid var(--border-light)' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                                    <div style={{ width: 40, height: 40, borderRadius: '12px', background: 'var(--primary)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                        <GraduationCap size={20} />
                                                    </div>
                                                    <div>
                                                        <div style={{ fontWeight: 800, fontSize: 16 }}>{g.nama}</div>
                                                        <div style={{ fontSize: 13, color: 'var(--primary)', fontWeight: 600 }}>Kitab: {g.nama_kitab || '-'}</div>
                                                    </div>
                                                </div>
                                                {isAdmin && <button className="btn btn-ghost btn-sm text-error" onClick={() => handleDeleteGuru(g.id)}><Trash2 size={16} /></button>}
                                            </div>
                                            <div style={{ background: '#f8fafc', padding: 12, borderRadius: '12px', marginBottom: 12 }}>
                                                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>TARGET MATERI</div>
                                                <div style={{ fontWeight: 700 }}>Halaman {g.start_page} - {g.end_page}</div>
                                                <div style={{ marginTop: 4 }}><Badge variant="info">{g.target_label || 'Pelajaran Umum'}</Badge></div>
                                            </div>
                                            <div style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between' }}>
                                                <span>Mulai: {g.start_date}</span>
                                                <span style={{ fontWeight: 700, color: 'var(--primary)' }}>Selesai: {g.target_date}</span>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    )}

                    {activeTab === 'kitab' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 4px' }}>
                                <h3 style={{ fontSize: 18, fontWeight: 800 }}>Kurikulum Kelas</h3>
                                {isAdmin && <button className="btn btn-primary btn-sm" onClick={openKitabModal} style={{ borderRadius: '12px' }}><Plus size={16} /> Tambah Kitab</button>}
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 12 }}>
                                {kitabInKelas.length === 0 ? (
                                    <div className="card" style={{ padding: 40, textAlign: 'center' }}>Belum ada materi pelajaran.</div>
                                ) : (
                                    kitabInKelas.map((k: any) => (
                                        <div key={k.id} className="card" style={{ padding: 20, borderRadius: '20px', border: '1px solid var(--border-light)' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                                    <div style={{ width: 40, height: 40, borderRadius: '12px', background: '#f59e0b', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                        <BookOpen size={20} />
                                                    </div>
                                                    <div style={{ fontWeight: 800, fontSize: 16 }}>{k.nama_kitab}</div>
                                                </div>
                                                {isAdmin && <button className="btn btn-ghost btn-sm text-error" onClick={() => handleDeleteKitab(k.id)}><Trash2 size={16} /></button>}
                                            </div>
                                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
                                                <div style={{ background: '#f8fafc', padding: 12, borderRadius: '12px' }}>
                                                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>VOLUME</div>
                                                    <div style={{ fontWeight: 700 }}>{k.total_halaman} Halaman</div>
                                                </div>
                                                <div style={{ background: '#fffbeb', padding: 12, borderRadius: '12px' }}>
                                                    <div style={{ fontSize: 11, color: '#b45309' }}>TARGET KHATAM</div>
                                                    <div style={{ fontWeight: 700, color: '#b45309' }}>{k.target_date}</div>
                                                </div>
                                            </div>
                                            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Mulai diajarkan sejak: {k.start_date}</div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    )}

                    {activeTab === 'sesi_kalender' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                            {/* Management Sesi Cards */}
                            <div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, padding: '0 4px' }}>
                                    <h3 style={{ fontSize: 18, fontWeight: 800 }}>Jadwal Sesi</h3>
                                    {isAdmin && <button className="btn btn-primary btn-sm" onClick={() => { setSesiForm({ id: 0, nama_sesi: '', jam_mulai: '', jam_selesai: '', urutan: sesiList.length + 1, aktif: 1 }); setIsSesiEditModalOpen(true); }} style={{ borderRadius: '12px' }}><Plus size={16} /> Tambah Sesi</button>}
                                </div>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 12 }}>
                                    {sesiList.map((s: any) => (
                                        <div key={s.id} onClick={() => { if (isAdmin) { setSesiForm(s); setIsSesiEditModalOpen(true); } }}
                                            style={{ padding: 16, borderRadius: '20px', background: s.aktif ? 'white' : '#f1f5f9', border: '1px solid var(--border-light)', cursor: 'pointer', position: 'relative' }}>
                                            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4, display: 'flex', justifyContent: 'space-between' }}>
                                                <span>SESI {s.urutan}</span>
                                                {!s.aktif && <Badge variant="neutral">OFF</Badge>}
                                            </div>
                                            <div style={{ fontWeight: 800, fontSize: 18, marginBottom: 4 }}>{s.nama_sesi}</div>
                                            <div style={{ fontSize: 13, color: 'var(--primary)', fontWeight: 600 }}>{s.jam_mulai} - {s.jam_selesai}</div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Kalender Agenda Cards */}
                            <div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, padding: '0 4px' }}>
                                    <h3 style={{ fontSize: 18, fontWeight: 800 }}>Agenda & Libur</h3>
                                    {isAdmin && <button className="btn btn-primary btn-sm" onClick={() => setIsAgendaModalOpen(true)} style={{ borderRadius: '12px' }}><Plus size={16} /> Atur Libur</button>}
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                                    {kalenderList.length === 0 ? (
                                        <div className="card" style={{ padding: 30, textAlign: 'center' }}>Tidak ada agenda khusus.</div>
                                    ) : (
                                        kalenderList.map((kl: any) => (
                                            <div key={kl.id} className="card" style={{ padding: 16, borderRadius: '16px', borderLeft: kl.status === 'libur' ? '4px solid #ef4444' : '4px solid #10b981' }}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                                    <div>
                                                        <div style={{ fontWeight: 800, fontSize: 15 }}>{new Date(kl.tanggal).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short' })}</div>
                                                        <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{kl.nama_sesi || 'Sepanjang Hari'}</div>
                                                        <div style={{ marginTop: 6, fontSize: 14 }}>
                                                            <Badge variant={kl.status === 'libur' ? 'error' : 'success'}>{kl.status.toUpperCase()}</Badge>
                                                            <span style={{ marginLeft: 8, fontWeight: 500 }}>{kl.keterangan}</span>
                                                        </div>
                                                    </div>
                                                    {isAdmin && <button className="btn btn-ghost btn-sm text-error" onClick={async () => { if (confirm('Hapus agenda ini?')) { await kalenderService.delete(kl.id); fetchData(); } }}><Trash2 size={16} /></button>}
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'absensi' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 4px' }}>
                                <h3 style={{ fontSize: 18, fontWeight: 800 }}>Riwayat Kehadiran</h3>
                                <button className="btn btn-primary btn-sm" onClick={() => navigate(`/dashboard/absensi?kelas_id=${id}`)} style={{ borderRadius: '12px' }}><ClipboardList size={16} /> Catat Absen</button>
                            </div>
                            {absensiHistory.length === 0 ? (
                                <div className="card" style={{ padding: 40, textAlign: 'center' }}>Belum ada catatan absensi.</div>
                            ) : (
                                Object.entries(
                                    absensiHistory.reduce((acc: any, curr: any) => {
                                        const dateKey = new Date(curr.tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
                                        const key = `${dateKey} | ${curr.nama_sesi}`;
                                        if (!acc[key]) acc[key] = [];
                                        acc[key].push(curr);
                                        return acc;
                                    }, {})
                                ).map(([sessionKey, students]: [string, any]) => (
                                    <div key={sessionKey} className="card" style={{ padding: 16, borderRadius: '20px', border: '1px solid var(--border-light)' }}>
                                        <div style={{ fontWeight: 800, fontSize: 14, color: 'var(--primary)', marginBottom: 12, borderBottom: '1px solid var(--border-light)', paddingBottom: 8 }}>
                                            {sessionKey}
                                        </div>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                                            {students.map((a: any) => (
                                                <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                    <span style={{ fontWeight: 600, fontSize: 14 }}>{a.nama_santri}</span>
                                                    <Badge variant={a.status === 'hadir' ? 'success' : 'warning'}>{a.status.toUpperCase()}</Badge>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    )}

                    {activeTab === 'jurnal' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 4px' }}>
                                <h3 style={{ fontSize: 18, fontWeight: 800 }}>Jurnal Pengajian</h3>
                                <button className="btn btn-primary btn-sm" onClick={() => navigate(`/dashboard/jurnal?kelas_id=${id}`)} style={{ borderRadius: '12px' }}><BookMarked size={16} /> Buat Jurnal</button>
                            </div>
                            {jurnalHistory.length === 0 ? (
                                <div className="card" style={{ padding: 40, textAlign: 'center' }}>Belum ada catatan jurnal.</div>
                            ) : (
                                jurnalHistory.map((j: any) => (
                                    <div key={j.id} className="card" style={{ padding: 16, borderRadius: '20px', border: '1px solid var(--border-light)' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                                            <div>
                                                <div style={{ fontWeight: 800, fontSize: 15 }}>{new Date(j.tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
                                                <div style={{ fontSize: 12, color: 'var(--primary)', fontWeight: 700 }}>Sesi: {j.nama_sesi}</div>
                                            </div>
                                            <Badge variant="success">Hal. {j.halaman}</Badge>
                                        </div>
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, borderTop: '1px solid var(--border-light)', paddingTop: 10 }}>
                                            <div>
                                                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>GURU</div>
                                                <div style={{ fontWeight: 600, fontSize: 13 }}>{j.nama_guru}</div>
                                            </div>
                                            <div>
                                                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>KITAB</div>
                                                <div style={{ fontWeight: 600, fontSize: 13 }}>{j.nama_kitab}</div>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* Modals */}
            <Modal isOpen={isSantriModalOpen} onClose={() => setIsSantriModalOpen(false)} title="Tambah Santri ke Kelas" size="md">
                <div style={{ marginBottom: 16 }}><input className="form-input" placeholder="Cari santri..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} /></div>
                <div style={{ maxHeight: 300, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {availableSantri.filter(s => s.nama.toLowerCase().includes(searchQuery.toLowerCase())).map(s => (
                        <div key={s.id} onClick={() => setSelectedSantri(p => p.includes(s.id) ? p.filter(id => id !== s.id) : [...p, s.id])}
                            style={{ padding: 12, borderRadius: 8, border: '1px solid var(--border)', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', background: selectedSantri.includes(s.id) ? 'var(--primary-glow)' : 'transparent' }}>
                            <span>{s.nama} ({s.daerah})</span>
                            {selectedSantri.includes(s.id) && <CheckCircle2 size={18} className="text-primary" />}
                        </div>
                    ))}
                </div>
                <div style={{ marginTop: 20, display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
                    <button className="btn btn-ghost" onClick={() => setIsSantriModalOpen(false)}>Batal</button>
                    <button className="btn btn-primary" onClick={handleAddSantri} disabled={submitting || !selectedSantri.length}>Tambah {selectedSantri.length} Santri</button>
                </div>
            </Modal>

            <Modal isOpen={isGuruModalOpen} onClose={() => setIsGuruModalOpen(false)} title="Atur Target Guru" size="sm">
                <form onSubmit={handleAddGuru} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div className="form-group">
                        <label className="form-label">Pilih Guru</label>
                        <select className="form-input" value={guruForm.guru_id} onChange={e => setGuruForm(f => ({ ...f, guru_id: parseInt(e.target.value) }))}>
                            {availableGuru.map(g => <option key={g.id} value={g.id}>{g.nama}</option>)}
                        </select>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Pilih Kitab</label>
                        <select className="form-input" value={guruForm.kitab_id} onChange={e => setGuruForm(f => ({ ...f, kitab_id: parseInt(e.target.value) }))}>
                            <option value="0">Pilih Kitab Terdaftar</option>
                            {availableKitab.map(kt => <option key={kt.kitab_id} value={kt.kitab_id}>{kt.nama_kitab}</option>)}
                        </select>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                        <div className="form-group">
                            <label className="form-label">Halaman Mulai</label>
                            <input type="number" className="form-input" value={guruForm.start_page} onChange={e => setGuruForm(f => ({ ...f, start_page: e.target.value }))} required />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Halaman Akhir</label>
                            <input type="number" className="form-input" value={guruForm.end_page} onChange={e => setGuruForm(f => ({ ...f, end_page: e.target.value }))} required />
                        </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                        <div className="form-group">
                            <label className="form-label">Tgl Mulai Pacing</label>
                            <input type="date" className="form-input" value={guruForm.start_date} onChange={e => setGuruForm(f => ({ ...f, start_date: e.target.value }))} required />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Sesi Mulai</label>
                            <select className="form-input" value={guruForm.start_sesi_id} onChange={e => setGuruForm(f => ({ ...f, start_sesi_id: parseInt(e.target.value) }))}>
                                {sesiList.map(s => <option key={s.id} value={s.id}>{s.nama_sesi}</option>)}
                            </select>
                        </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                        <div className="form-group">
                            <label className="form-label">Tgl Target Khatam</label>
                            <input type="date" className="form-input" value={guruForm.target_date} onChange={e => setGuruForm(f => ({ ...f, target_date: e.target.value }))} required />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Sesi Target</label>
                            <select className="form-input" value={guruForm.target_sesi_id} onChange={e => setGuruForm(f => ({ ...f, target_sesi_id: parseInt(e.target.value) }))}>
                                {sesiList.map(s => <option key={s.id} value={s.id}>{s.nama_sesi}</option>)}
                            </select>
                        </div>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Label Target (Opsional)</label>
                        <input className="form-input" placeholder="Contoh: Bab I - III" value={guruForm.target_label} onChange={e => setGuruForm(f => ({ ...f, target_label: e.target.value }))} />
                    </div>
                    <button className="btn btn-primary" disabled={submitting}><Save size={16} /> Simpan Konfigurasi</button>
                </form>
            </Modal>

            <Modal isOpen={isKitabModalOpen} onClose={() => setIsKitabModalOpen(false)} title="Tambah Materi Pelajaran" size="sm">
                <form onSubmit={handleAddKitab} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div className="form-group">
                        <label className="form-label">Pilih Kitab</label>
                        <select className="form-input" value={kitabForm.kitab_id} onChange={e => setKitabForm(f => ({ ...f, kitab_id: parseInt(e.target.value) }))}>
                            {availableKitab.map(kt => <option key={kt.id} value={kt.id}>{kt.nama_kitab}</option>)}
                        </select>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Total Halaman</label>
                        <input type="number" className="form-input" placeholder="Contoh: 150" value={kitabForm.total_halaman} onChange={e => setKitabForm(f => ({ ...f, total_halaman: e.target.value }))} required />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                        <div className="form-group">
                            <label className="form-label">Tgl Mulai</label>
                            <input type="date" className="form-input" value={kitabForm.start_date} onChange={e => setKitabForm(f => ({ ...f, start_date: e.target.value }))} required />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Sesi Mulai</label>
                            <select className="form-input" value={kitabForm.start_sesi_id} onChange={e => setKitabForm(f => ({ ...f, start_sesi_id: parseInt(e.target.value) }))}>
                                {sesiList.map(s => <option key={s.id} value={s.id}>{s.nama_sesi}</option>)}
                            </select>
                        </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                        <div className="form-group">
                            <label className="form-label">Tgl Target Khatam</label>
                            <input type="date" className="form-input" value={kitabForm.target_date} onChange={e => setKitabForm(f => ({ ...f, target_date: e.target.value }))} required />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Sesi Target</label>
                            <select className="form-input" value={kitabForm.target_sesi_id} onChange={e => setKitabForm(f => ({ ...f, target_sesi_id: parseInt(e.target.value) }))}>
                                {sesiList.map(s => <option key={s.id} value={s.id}>{s.nama_sesi}</option>)}
                            </select>
                        </div>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Keterangan</label>
                        <input className="form-input" placeholder="Target 1 semester" value={kitabForm.keterangan} onChange={e => setKitabForm(f => ({ ...f, keterangan: e.target.value }))} />
                    </div>
                    <button className="btn btn-primary" disabled={submitting}><Save size={16} /> Simpan Materi</button>
                </form>
            </Modal>

            <Modal isOpen={isAgendaModalOpen} onClose={() => setIsAgendaModalOpen(false)} title="Atur Agenda / Libur" size="sm">
                <form onSubmit={handleAddAgenda} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div className="form-group">
                        <label className="form-label">Tanggal</label>
                        <input type="date" className="form-input" value={agendaForm.tanggal} onChange={e => setAgendaForm(f => ({ ...f, tanggal: e.target.value }))} required />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Sesi (Pilih Full Day jika libur total)</label>
                        <select className="form-input" value={agendaForm.sesi_id} onChange={e => setAgendaForm(f => ({ ...f, sesi_id: e.target.value }))}>
                            <option value="">Full Day (Libur Total)</option>
                            {sesiList.map(s => <option key={s.id} value={s.id}>{s.nama_sesi}</option>)}
                        </select>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Status</label>
                        <select className="form-input" value={agendaForm.status} onChange={e => setAgendaForm(f => ({ ...f, status: e.target.value as any }))}>
                            <option value="libur">🛑 Libur / Off</option>
                            <option value="aktif">✅ Aktif / Masuk Luar Biasa</option>
                        </select>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Keterangan</label>
                        <input className="form-input" value={agendaForm.keterangan} onChange={e => setAgendaForm(f => ({ ...f, keterangan: e.target.value }))} placeholder="Alasan: Haul / Reuni / Libur Nasional" />
                    </div>
                    <button className="btn btn-primary" disabled={submitting}><Save size={16} /> Simpan Agenda</button>
                </form>
            </Modal>

            <Modal isOpen={isSesiEditModalOpen} onClose={() => setIsSesiEditModalOpen(false)} title={sesiForm.id ? "Edit Sesi" : "Tambah Sesi Baru"} size="sm">
                <form onSubmit={handleUpdateSesi} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div className="form-group">
                        <label className="form-label">Nama Sesi</label>
                        <input className="form-input" value={sesiForm.nama_sesi} onChange={e => setSesiForm(f => ({ ...f, nama_sesi: e.target.value }))} required placeholder="Contoh: Pagi / Sore" />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                        <div className="form-group">
                            <label className="form-label">Jam Mulai</label>
                            <input type="time" className="form-input" value={sesiForm.jam_mulai} onChange={e => setSesiForm(f => ({ ...f, jam_mulai: e.target.value }))} required />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Jam Selesai</label>
                            <input type="time" className="form-input" value={sesiForm.jam_selesai} onChange={e => setSesiForm(f => ({ ...f, jam_selesai: e.target.value }))} required />
                        </div>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Urutan</label>
                        <input type="number" className="form-input" value={sesiForm.urutan} onChange={e => setSesiForm(f => ({ ...f, urutan: parseInt(e.target.value) }))} required />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Status</label>
                        <select className="form-input" value={sesiForm.aktif} onChange={e => setSesiForm(f => ({ ...f, aktif: parseInt(e.target.value) }))}>
                            <option value={1}>Aktif</option>
                            <option value={0}>Nonaktif</option>
                        </select>
                    </div>
                    <button className="btn btn-primary" disabled={submitting}><Save size={16} /> Simpan Sesi</button>
                </form>
            </Modal>
        </div >
    );
}

function HubCard({ icon, title, subtitle, footerText, onClick, badge }: any) {
    return (
        <div className="hub-card" onClick={onClick}>
            {badge && (
                <div style={{ position: 'absolute', top: 12, right: 12 }}>
                    <Badge variant="info">{badge}</Badge>
                </div>
            )}
            <div className="hub-card-icon">
                {icon}
            </div>
            <div style={{ flex: 1 }}>
                <h3 className="hub-card-title">{title}</h3>
                <p className="hub-card-subtitle">{subtitle}</p>
            </div>
            <div className="hub-card-footer">
                <span>{footerText}</span>
                <ChevronRight size={18} />
            </div>
        </div>
    );
}

const Landmark = ({ size, color, style }: any) => (
    <svg
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={style}
    >
        <line x1="3" y1="22" x2="21" y2="22"></line>
        <line x1="6" y1="18" x2="6" y2="11"></line>
        <line x1="10" y1="18" x2="10" y2="11"></line>
        <line x1="14" y1="18" x2="14" y2="11"></line>
        <line x1="18" y1="18" x2="18" y2="11"></line>
        <polygon points="12 2 20 7 4 7 12 2"></polygon>
    </svg>
);


