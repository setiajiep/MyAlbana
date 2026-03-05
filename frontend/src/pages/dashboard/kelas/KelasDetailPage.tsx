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
    Trash2, Save, BarChart3, TrendingUp
} from 'lucide-react';

type TabType = 'santri' | 'guru' | 'kitab' | 'absensi' | 'jurnal' | 'progres_guru' | 'progres_materi';

export function KelasDetailPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const { toasts, addToast, removeToast } = useToast();

    const [activeTab, setActiveTab] = useState<TabType>('santri');
    const [kelasData, setKelasData] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    // Tab Data
    const [santriInKelas, setSantriInKelas] = useState<any[]>([]);
    const [guruInKelas, setGuruInKelas] = useState<any[]>([]);
    const [kitabInKelas, setKitabInKelas] = useState<any[]>([]);
    const [absensiHistory, setAbsensiHistory] = useState<any[]>([]);
    const [jurnalHistory, setJurnalHistory] = useState<any[]>([]);
    const [progressData, setProgressData] = useState<{ guru: any[]; kitab: any[] }>({ guru: [], kitab: [] });

    // Modals & Forms
    const [isSantriModalOpen, setIsSantriModalOpen] = useState(false);
    const [isGuruModalOpen, setIsGuruModalOpen] = useState(false);
    const [isKitabModalOpen, setIsKitabModalOpen] = useState(false);

    const [availableSantri, setAvailableSantri] = useState<any[]>([]);
    const [availableGuru, setAvailableGuru] = useState<any[]>([]);
    const [availableKitab, setAvailableKitab] = useState<any[]>([]);

    const [selectedSantri, setSelectedSantri] = useState<number[]>([]);
    const [searchQuery, setSearchQuery] = useState('');

    const [guruForm, setGuruForm] = useState({ guru_id: 0, kitab_id: 0, start_page: '', end_page: '', target_label: '' });
    const [kitabForm, setKitabForm] = useState({ kitab_id: 0, total_halaman: '', keterangan: '' });

    const isAdmin = user?.role === 'admin';

    const fetchData = async () => {
        if (!id) return;
        setLoading(true);
        try {
            const [kRes, skRes, gRes, ktRes, abRes, jrRes, pRes] = await Promise.all([
                kelasService.getById(parseInt(id)).catch(() => ({ data: null })),
                kelasService.getSantri(parseInt(id)).catch(() => ({ data: [] })),
                kelasService.getGuru(parseInt(id)).catch(() => ({ data: [] })),
                kelasService.getKitab(parseInt(id)).catch(() => ({ data: [] })),
                absensiService.getAll({ kelas_id: id, limit: 10 }).catch(() => ({ data: [] })),
                kegiatanService.getAll({ kelas_id: id, limit: 10 }).catch(() => ({ data: [] })),
                kelasService.getProgress(parseInt(id)).catch(() => ({ data: { guru: [], kitab: [] } }))
            ]);

            setKelasData(kRes.data);
            setSantriInKelas(skRes.data);
            setGuruInKelas(gRes.data);
            setKitabInKelas(ktRes.data);
            setAbsensiHistory(abRes.data || []);
            setJurnalHistory(jrRes.data || []);
            setProgressData(pRes.data);
        } catch (err: any) {
            addToast('error', 'Gagal memuat detail kelas: ' + (err.message || 'Error Unknown'));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchData(); }, [id]);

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
                end_page: parseInt(guruForm.end_page)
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
                total_halaman: parseInt(kitabForm.total_halaman)
            });
            addToast('success', 'Materi berhasil ditambahkan');
            setIsKitabModalOpen(false);
            fetchData();
        } catch { addToast('error', 'Gagal menambahkan materi'); }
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
        <div className="page-content">
            <ToastContainer toasts={toasts} removeToast={removeToast} />

            <div style={{ marginBottom: 24 }}>
                <button className="btn btn-ghost" onClick={() => navigate('/dashboard/kelas')} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <ArrowLeft size={18} /> Kembali
                </button>
            </div>

            <div className="card" style={{ padding: 24, marginBottom: 24, borderLeft: '4px solid var(--primary)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                        <h1 style={{ fontSize: 24, fontWeight: 800 }}>{kelasData?.nama_kelas}</h1>
                        <div style={{ display: 'flex', gap: 16, color: 'var(--text-secondary)', marginTop: 4 }}>
                            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><MapPin size={14} /> {kelasData?.gedung || '-'}</span>
                            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Users size={14} /> {santriInKelas.length} Santri</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Tabs Navigation */}
            <div style={{ display: 'flex', gap: 8, marginBottom: 20, overflowX: 'auto', paddingBottom: 8 }}>
                <TabBtn active={activeTab === 'santri'} onClick={() => setActiveTab('santri')} icon={<Users size={16} />} label="Santri" />
                <TabBtn active={activeTab === 'progres_guru'} onClick={() => setActiveTab('progres_guru')} icon={<BarChart3 size={16} />} label="Progres Guru" />
                <TabBtn active={activeTab === 'progres_materi'} onClick={() => setActiveTab('progres_materi')} icon={<TrendingUp size={16} />} label="Progres Materi" />
                <TabBtn active={activeTab === 'guru'} onClick={() => setActiveTab('guru')} icon={<GraduationCap size={16} />} label="Config Guru" />
                <TabBtn active={activeTab === 'kitab'} onClick={() => setActiveTab('kitab')} icon={<BookOpen size={16} />} label="Config Materi" />
                <TabBtn active={activeTab === 'absensi'} onClick={() => setActiveTab('absensi')} icon={<ClipboardList size={16} />} label="Absensi" />
                <TabBtn active={activeTab === 'jurnal'} onClick={() => setActiveTab('jurnal')} icon={<BookMarked size={16} />} label="Jurnal" />
            </div>

            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                {activeTab === 'santri' && (
                    <div style={{ padding: 24 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                            <h3 style={{ fontSize: 18, fontWeight: 700 }}>Daftar Santri</h3>
                            {isAdmin && <button className="btn btn-primary btn-sm" onClick={openSantriModal}><Plus size={14} /> Tambah Santri</button>}
                        </div>
                        <TableWrapper
                            header={['No', 'Nama Santri', 'Asal', 'Status']}
                            data={santriInKelas}
                            renderRow={(s: any, i: number) => (
                                <tr key={s.id}>
                                    <td style={{ textAlign: 'center' }}>{i + 1}</td>
                                    <td style={{ fontWeight: 600 }}>{s.nama}</td>
                                    <td>{s.daerah}</td>
                                    <td><Badge variant={s.status === 'aktif' ? 'success' : 'error'}>{s.status.toUpperCase()}</Badge></td>
                                </tr>
                            )}
                            emptyMessage="Belum ada santri di kelas ini."
                        />
                    </div>
                )}

                {activeTab === 'progres_guru' && (
                    <div style={{ padding: 24 }}>
                        <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 20 }}>Capaian Pengajaran Guru</h3>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 20 }}>
                            {progressData.guru.length === 0 ? <p style={{ color: 'var(--text-muted)' }}>Belum ada data progres guru.</p> :
                                progressData.guru.map((g: any) => {
                                    const rawPercent = g.end_page && g.start_page ? ((g.last_page || g.start_page) - g.start_page) / (g.end_page - g.start_page) * 100 : 0;
                                    const percent = Math.min(100, Math.max(0, rawPercent));
                                    return (
                                        <div key={g.id} className="card" style={{ padding: 20, background: '#f8fafc', border: '1px solid var(--border)' }}>
                                            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>{g.nama_guru}</div>
                                            <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 12 }}>{g.nama_kitab || 'General'} | {g.target_label || `Hal ${g.start_page}-${g.end_page}`}</div>
                                            <div style={{ height: 8, background: '#e2e8f0', borderRadius: 10, overflow: 'hidden', marginBottom: 8 }}>
                                                <div style={{ height: '100%', width: `${percent}%`, background: 'var(--primary)', transition: 'width 0.5s ease' }} />
                                            </div>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 600 }}>
                                                <span>{percent.toFixed(0)}% Selesai</span>
                                                <span style={{ color: 'var(--primary)' }}>Progres: Hal {g.last_page || g.start_page}</span>
                                            </div>
                                        </div>
                                    );
                                })
                            }
                        </div>
                    </div>
                )}

                {activeTab === 'progres_materi' && (
                    <div style={{ padding: 24 }}>
                        <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 20 }}>Progres Kitab Keseluruhan</h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                            {progressData.kitab.length === 0 ? <p style={{ color: 'var(--text-muted)' }}>Belum ada materi pelajaran yang dipantau.</p> :
                                progressData.kitab.map((k: any) => {
                                    const percent = k.total_halaman ? Math.min(100, (k.current_page || 0) / k.total_halaman * 100) : 0;
                                    return (
                                        <div key={k.id}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, alignItems: 'flex-end' }}>
                                                <div>
                                                    <div style={{ fontWeight: 700, fontSize: 16 }}>{k.nama_kitab}</div>
                                                    <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Target: {k.total_halaman} Halaman</div>
                                                </div>
                                                <div style={{ fontWeight: 800, color: 'var(--primary)', fontSize: 18 }}>{percent.toFixed(1)}%</div>
                                            </div>
                                            <div style={{ height: 12, background: '#f1f5f9', borderRadius: 20, overflow: 'hidden' }}>
                                                <div style={{ height: '100%', width: `${percent}%`, background: 'linear-gradient(90deg, var(--primary) 0%, #3b82f6 100%)', boxShadow: '0 0 10px rgba(79, 70, 229, 0.2)' }} />
                                            </div>
                                            <div style={{ marginTop: 6, textAlign: 'right', fontSize: 12, color: 'var(--text-muted)' }}>Posisi terakhir: Halaman {k.current_page || 0}</div>
                                        </div>
                                    );
                                })
                            }
                        </div>
                    </div>
                )}

                {activeTab === 'guru' && (
                    <div style={{ padding: 24 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                            <h3 style={{ fontSize: 18, fontWeight: 700 }}>Konfigurasi Target Guru</h3>
                            {isAdmin && <button className="btn btn-primary btn-sm" onClick={openGuruModal}><Plus size={14} /> Atur Target Baru</button>}
                        </div>
                        <TableWrapper
                            header={['Nama Guru', 'Kitab', 'Halaman', 'Label Target', 'Aksi']}
                            data={guruInKelas}
                            renderRow={(g: any) => (
                                <tr key={g.id}>
                                    <td style={{ fontWeight: 600 }}>{g.nama}</td>
                                    <td>{g.nama_kitab || '-'}</td>
                                    <td>{g.start_page} - {g.end_page}</td>
                                    <td><Badge variant="info">{g.target_label || '-'}</Badge></td>
                                    <td>
                                        {isAdmin && <button className="btn btn-ghost btn-sm text-error" onClick={() => handleDeleteGuru(g.id)}><Trash2 size={14} /></button>}
                                    </td>
                                </tr>
                            )}
                            emptyMessage="Belum ada pembagian tugas guru."
                        />
                    </div>
                )}

                {activeTab === 'kitab' && (
                    <div style={{ padding: 24 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                            <h3 style={{ fontSize: 18, fontWeight: 700 }}>Daftar Materi & Kompetensi</h3>
                            {isAdmin && <button className="btn btn-primary btn-sm" onClick={openKitabModal}><Plus size={14} /> Tambah Materi</button>}
                        </div>
                        <TableWrapper
                            header={['Kitab/Materi', 'Pengarang', 'Total Halaman', 'Keterangan', 'Aksi']}
                            data={kitabInKelas}
                            renderRow={(k: any) => (
                                <tr key={k.id}>
                                    <td style={{ fontWeight: 600 }}>{k.nama_kitab}</td>
                                    <td>{k.pengarang || '-'}</td>
                                    <td><Badge variant="info">{k.total_halaman} Hal</Badge></td>
                                    <td>{k.keterangan || '-'}</td>
                                    <td>
                                        {isAdmin && <button className="btn btn-ghost btn-sm text-error" onClick={() => handleDeleteKitab(k.id)}><Trash2 size={14} /></button>}
                                    </td>
                                </tr>
                            )}
                            emptyMessage="Belum ada materi pelajaran yang ditetapkan."
                        />
                    </div>
                )}

                {activeTab === 'absensi' && (
                    <div style={{ padding: 24 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                            <h3 style={{ fontSize: 18, fontWeight: 700 }}>Riwayat Kehadiran</h3>
                            <button className="btn btn-primary btn-sm" onClick={() => navigate(`/dashboard/absensi?kelas_id=${id}`)}><ClipboardList size={14} /> Catat Absensi</button>
                        </div>
                        <TableWrapper
                            header={['Tanggal', 'Sesi', 'Santri', 'Status']}
                            data={absensiHistory}
                            renderRow={(a: any) => (
                                <tr key={a.id}>
                                    <td>{new Date(a.tanggal).toLocaleDateString('id-ID')}</td>
                                    <td>{a.nama_sesi}</td>
                                    <td style={{ fontWeight: 600 }}>{a.nama_santri}</td>
                                    <td><Badge variant={a.status === 'hadir' ? 'success' : 'warning'}>{a.status.toUpperCase()}</Badge></td>
                                </tr>
                            )}
                            emptyMessage="Belum ada catatan absensi."
                        />
                    </div>
                )}

                {activeTab === 'jurnal' && (
                    <div style={{ padding: 24 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                            <h3 style={{ fontSize: 18, fontWeight: 700 }}>Log Jurnal Pengajian</h3>
                            <button className="btn btn-primary btn-sm" onClick={() => navigate(`/dashboard/jurnal?kelas_id=${id}`)}><BookMarked size={14} /> Buat Jurnal</button>
                        </div>
                        <TableWrapper
                            header={['Tanggal', 'Sesi', 'Guru', 'Kitab', 'Progres']}
                            data={jurnalHistory}
                            renderRow={(j: any) => (
                                <tr key={j.id}>
                                    <td>{new Date(j.tanggal).toLocaleDateString('id-ID')}</td>
                                    <td>{j.nama_sesi}</td>
                                    <td>{j.nama_guru}</td>
                                    <td>{j.nama_kitab}</td>
                                    <td><Badge variant="success">Hal. {j.halaman}</Badge></td>
                                </tr>
                            )}
                            emptyMessage="Belum ada catatan jurnal."
                        />
                    </div>
                )}
            </div>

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
                    <div className="form-group">
                        <label className="form-label">Keterangan</label>
                        <input className="form-input" placeholder="Target 1 semester" value={kitabForm.keterangan} onChange={e => setKitabForm(f => ({ ...f, keterangan: e.target.value }))} />
                    </div>
                    <button className="btn btn-primary" disabled={submitting}><Save size={16} /> Simpan Materi</button>
                </form>
            </Modal>
        </div>
    );
}

function TabBtn({ active, onClick, icon, label }: any) {
    return (
        <button
            onClick={onClick}
            style={{
                display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px', borderRadius: 10,
                background: active ? 'var(--primary-glow)' : 'white',
                color: active ? 'var(--primary)' : 'var(--text-secondary)',
                fontWeight: active ? 700 : 500,
                border: active ? '1px solid var(--primary)' : '1px solid var(--border)',
                whiteSpace: 'nowrap', transition: 'all 0.2s', fontSize: 13
            }}
        >
            {icon} {label}
        </button>
    );
}

function TableWrapper({ header, data, renderRow, emptyMessage }: any) {
    return (
        <div className="table-wrapper">
            <table className="data-table">
                <thead><tr style={{ background: '#f8fafc' }}>{header.map((h: string) => <th key={h}>{h}</th>)}</tr></thead>
                <tbody>
                    {data.length === 0 ? (
                        <tr><td colSpan={header.length} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>{emptyMessage}</td></tr>
                    ) : (
                        data.map((item: any, i: number) => renderRow(item, i))
                    )}
                </tbody>
            </table>
        </div>
    );
}
