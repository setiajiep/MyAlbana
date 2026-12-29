import { useCallback, useEffect, useState, type CSSProperties, type FormEvent } from 'react';
import { getErrorMessage } from '../../utils/error';
import { kegiatanService } from '../../services/kegiatanService';
import { kitabService, guruService } from '../../services/services';
import { kelasService } from '../../services/kelasService';
import { sesiService } from '../../services/sesiService';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../hooks/useToast';
import { ToastContainer } from '../../components/ui/Toast';
import { Modal, ConfirmDialog } from '../../components/ui/Modal';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/LoadingSpinner';
import { Plus, BookMarked, Landmark, ArrowLeft, Search, Calendar, Clock, BookOpen, GraduationCap, Edit2, Trash2 } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';

export function JurnalPengajianPage() {
    const { user } = useAuth();
    const navigate = useNavigate();
    interface JurnalItem {
        id: number;
        tanggal: string;
        kelas_id: number;
        nama_kelas?: string;
        sesi_id: number;
        nama_sesi?: string;
        kitab_id: number;
        nama_kitab?: string;
        jilid?: number;
        halaman?: string;
        catatan?: string;
        guru_id?: number;
        guru_nama?: string;
        guru_user_id?: number;
        [key: string]: unknown;
    }
    interface KitabOption { id: number; nama_kitab: string; jumlah_jilid?: number }
    interface KelasOption { id: number; nama_kelas: string }
    interface SesiOption { id: number; nama_sesi: string; aktif?: number }
    interface GuruOption { id: number; nama: string }
    interface PeriodeOption { id: number; kitab_id: number; nama_kitab?: string; keterangan?: string; tahun?: number; status?: string }

    const [list, setList] = useState<JurnalItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingItem, setEditingItem] = useState<JurnalItem | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<JurnalItem | null>(null);
    const [deleteLoading, setDeleteLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [searchParams] = useSearchParams();
    const initialKelas = parseInt(searchParams.get('kelas_id') || '0');
    const { toasts, addToast, removeToast } = useToast();

    // Data lists for form & filter
    const [kitabList, setKitabList] = useState<KitabOption[]>([]);
    const [kelasList, setKelasList] = useState<KelasOption[]>([]);
    const [sesiList, setSesiList] = useState<SesiOption[]>([]);
    const [guruList, setGuruList] = useState<GuruOption[]>([]);
    const [periodeList, setPeriodeList] = useState<PeriodeOption[]>([]);
    const [activeKitabId, setActiveKitabId] = useState<number>(0);

    // Filter & Form state
    const [filterKelas, setFilterKelas] = useState<number>(initialKelas);
    const [filterPeriode, setFilterPeriode] = useState<string>('');
    const [search, setSearch] = useState('');
    const [form, setForm] = useState({
        tanggal: new Date().toISOString().split('T')[0],
        kelas_id: initialKelas,
        sesi_id: 0,
        kitab_id: 0,
        jilid: 1,
        halaman: '',
        catatan: '',
        guru_id: 0
    });

    const canInput = user?.role === 'admin' || user?.role === 'guru';
    const canManageItem = (item: JurnalItem) =>
        user?.role === 'admin' || (user?.role === 'guru' && item.guru_user_id === user?.id);

    const resetFormDefaults = () => ({
        tanggal: new Date().toISOString().split('T')[0],
        kelas_id: filterKelas || kelasList[0]?.id || 0,
        sesi_id: sesiList[0]?.id || 0,
        kitab_id: activeKitabId || kitabList[0]?.id || 0,
        jilid: 1,
        halaman: '',
        catatan: '',
        guru_id: user?.role === 'admin' ? (guruList[0]?.id || 0) : 0
    });

    const openCreateModal = () => {
        setEditingItem(null);
        setForm(resetFormDefaults());
        setIsModalOpen(true);
    };

    const openEditModal = (item: JurnalItem) => {
        setEditingItem(item);
        setForm({
            tanggal: String(item.tanggal || '').slice(0, 10) || new Date().toISOString().split('T')[0],
            kelas_id: item.kelas_id || kelasList[0]?.id || 0,
            sesi_id: item.sesi_id || sesiList[0]?.id || 0,
            kitab_id: item.kitab_id || kitabList[0]?.id || 0,
            jilid: item.jilid || 1,
            halaman: item.halaman || '',
            catatan: item.catatan || '',
            guru_id: item.guru_id || guruList[0]?.id || 0
        });
        setIsModalOpen(true);
    };

    const fetchData = useCallback(async () => {
        if (!filterPeriode) return;
        setLoading(true);
        try {
            const params: Record<string, string | number> = { periode_id: filterPeriode };
            if (filterKelas) params.kelas_id = filterKelas;
            const res = await kegiatanService.getAll(params);
            setList(res.data || []);
        } catch { addToast('error', 'Gagal memuat jurnal'); }
        finally { setLoading(false); }
    }, [filterKelas, filterPeriode, addToast]);

    useEffect(() => {
        const fetchMeta = async () => {
            try {
                const [kRes, klRes, sRes, gRes] = await Promise.all([
                    kitabService.getAll({ limit: 100 }),
                    kelasService.getAll(),
                    sesiService.getAll(),
                    guruService.getAll()
                ]);
                const activeSesi = (sRes.data || []).filter((s: SesiOption) => s.aktif);
                setKitabList(kRes.data || []);
                setKelasList(klRes.data || []);
                setSesiList(activeSesi);
                setGuruList(gRes.data || []);

                const resolvedKelasId = parseInt(searchParams.get('kelas_id') || '0') || klRes.data[0]?.id || 0;
                if (klRes.data.length > 0) {
                    const fromUrl = parseInt(searchParams.get('kelas_id') || '0');
                    if (fromUrl) {
                        setForm(f => ({ ...f, kelas_id: fromUrl }));
                        setFilterKelas(fromUrl);
                    } else {
                        setForm(f => ({ ...f, kelas_id: klRes.data[0].id }));
                    }
                }
                let defaultKitabId = kRes.data[0]?.id || 0;
                let defaultPeriode = 'all';
                if (resolvedKelasId) {
                    try {
                        const kkRes = await kelasService.getKitab(resolvedKelasId);
                        const periodes = (kkRes.data || []) as PeriodeOption[];
                        setPeriodeList(periodes);
                        const activePeriode = periodes.find(kk => kk.status === 'aktif') || periodes[0];
                        if (activePeriode) {
                            defaultPeriode = String(activePeriode.id);
                            if (activePeriode.kitab_id) {
                                defaultKitabId = activePeriode.kitab_id;
                            }
                        }
                    } catch { /* fallback to first kitab */ }
                }
                setFilterPeriode(defaultPeriode);
                setActiveKitabId(defaultKitabId);
                if (activeSesi.length > 0) setForm(f => ({ ...f, sesi_id: activeSesi[0].id }));
                if (defaultKitabId) setForm(f => ({ ...f, kitab_id: defaultKitabId }));
                if (user?.role === 'admin' && gRes.data.length > 0) setForm(f => ({ ...f, guru_id: gRes.data[0].id }));
            } catch { /* ignore metadata prefetch failure */ }
        };
        fetchMeta();
    }, [searchParams, user?.role]);

    useEffect(() => { fetchData(); }, [fetchData]);

    useEffect(() => {
        const action = searchParams.get('action');
        if (action === 'create') {
            setEditingItem(null);
            setIsModalOpen(true);
        }
    }, [searchParams]);

    const handleSave = async (e: FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            if (editingItem) {
                await kegiatanService.update(editingItem.id, form);
                addToast('success', 'Jurnal pengajian berhasil diperbarui');
            } else {
                await kegiatanService.create(form);
                addToast('success', 'Kegiatan pengajian berhasil dicatat');
            }
            setIsModalOpen(false);
            setEditingItem(null);
            fetchData();
        } catch (err: unknown) { addToast('error', getErrorMessage(err, 'Gagal menyimpan')); }
        finally { setSaving(false); }
    };

    const handleDelete = async () => {
        if (!deleteTarget) return;
        setDeleteLoading(true);
        try {
            await kegiatanService.delete(deleteTarget.id);
            addToast('success', 'Jurnal pengajian berhasil dihapus');
            setDeleteTarget(null);
            fetchData();
        } catch (err: unknown) {
            addToast('error', getErrorMessage(err, 'Gagal menghapus jurnal'));
        } finally {
            setDeleteLoading(false);
        }
    };

    return (
        <div className="page-content">
            <ToastContainer toasts={toasts} removeToast={removeToast} />
            <div style={{ marginBottom: 24 }}>
                <button className="btn btn-ghost btn-sm" onClick={() => navigate(-1)} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px', borderRadius: 12, background: 'var(--surface)', border: '1px solid var(--border-light)', fontSize: 13, fontWeight: 700, boxShadow: 'var(--shadow-xs)' }}>
                    <ArrowLeft size={14} /> Kembali
                </button>
            </div>

            <div className="premium-header">
                <div className="premium-header-content">
                    <div className="premium-header-icon-box">
                        <BookMarked size={28} />
                    </div>
                    <div className="premium-header-text">
                        <h1 className="premium-header-title">Jurnal Pengajian</h1>
                        <p className="premium-header-subtitle">Pencatatan progres pengajian kitab harian berdasarkan kelas dan sesi.</p>
                    </div>
                </div>
                {canInput && (
                    <button className="btn btn-primary" onClick={openCreateModal} style={{ borderRadius: '14px', padding: '12px 24px', fontWeight: 700 }}>
                        <Plus size={20} /> Isi Jurnal Hari Ini
                    </button>
                )}
            </div>

            <div className="card" style={{ padding: '14px 16px', marginBottom: 20, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
                <div style={{ position: 'relative', flex: '1 1 220px', minWidth: 0 }}>
                    <Search size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                    <input
                        type="search"
                        className="form-input"
                        placeholder="Cari guru, kitab, atau catatan..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        style={{ paddingLeft: 40, background: 'var(--surface-hover)', width: '100%' }}
                    />
                </div>
                {periodeList.length > 0 && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: '0 1 260px' }}>
                        <BookOpen size={16} style={{ color: 'var(--primary)', flexShrink: 0 }} />
                        <select
                            className="form-input"
                            aria-label="Filter Periode"
                            style={{ background: 'var(--surface-hover)', minHeight: 42 }}
                            value={filterPeriode}
                            onChange={e => setFilterPeriode(e.target.value)}
                        >
                            <option value="all">Semua Periode</option>
                            {periodeList.map(p => (
                                <option key={p.id} value={String(p.id)}>
                                    {p.keterangan || p.nama_kitab || `Periode #${p.id}`}{p.status === 'aktif' ? ' (Aktif)' : ''}
                                </option>
                            ))}
                        </select>
                    </div>
                )}
                {kelasList.length > 1 && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: '0 1 240px' }}>
                        <Landmark size={16} style={{ color: 'var(--primary)', flexShrink: 0 }} />
                        <select className="form-input" style={{ background: 'var(--surface-hover)', minHeight: 42 }} value={filterKelas} onChange={e => setFilterKelas(parseInt(e.target.value))}>
                            <option value={0}>Semua Kelas</option>
                            {kelasList.map(k => <option key={k.id} value={k.id}>{k.nama_kelas}</option>)}
                        </select>
                    </div>
                )}
            </div>

            {loading ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))', gap: 14 }}>
                    {Array.from({ length: 4 }).map((_, i) => (
                        <div key={i} className="card" style={{ height: 150, animation: 'pulse 1.5s ease-in-out infinite' }} />
                    ))}
                </div>
            ) : list.filter(k =>
                !search.trim() ||
                (k.nama_guru || '').toLowerCase().includes(search.toLowerCase()) ||
                (k.nama_kitab || '').toLowerCase().includes(search.toLowerCase()) ||
                (k.catatan || '').toLowerCase().includes(search.toLowerCase())
            ).length === 0 ? (
                <div className="card" style={{ padding: '48px 16px' }}>
                    <EmptyState message={search ? 'Tidak ada jurnal yang cocok dengan pencarian.' : 'Belum ada data jurnal.'} />
                </div>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))', gap: 14 }}>
                    {list
                        .filter(k =>
                            !search.trim() ||
                            (k.nama_guru || '').toLowerCase().includes(search.toLowerCase()) ||
                            (k.nama_kitab || '').toLowerCase().includes(search.toLowerCase()) ||
                            (k.catatan || '').toLowerCase().includes(search.toLowerCase())
                        )
                        .map(k => (
                        <div key={k.id} className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12, height: '100%' }}>
                            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                                    <div style={{
                                        width: 38, height: 38, borderRadius: 10,
                                        background: 'var(--primary-glow)', color: 'var(--primary)',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
                                    }}>
                                        <Calendar size={17} />
                                    </div>
                                    <div style={{ minWidth: 0 }}>
                                        <div style={{ fontWeight: 700, fontSize: 14.5, color: 'var(--text-primary)' }}>
                                            {new Date(k.tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                                        </div>
                                        <div style={{ fontSize: 12, color: 'var(--primary)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4 }}>
                                            <Clock size={11} /> {k.nama_sesi || '-'}
                                        </div>
                                    </div>
                                </div>
                                <Badge variant="success">Hal. {k.halaman}</Badge>
                            </div>

                            <div style={{
                                padding: '10px 12px',
                                borderRadius: 12,
                                background: 'var(--surface-hover)',
                                border: '1px solid var(--border-light)',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: 6,
                                fontSize: 13
                            }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, color: 'var(--text-primary)' }}>
                                    <BookOpen size={14} style={{ color: 'var(--primary)', flexShrink: 0 }} />
                                    <span>{k.nama_kitab || '-'} · Jilid {k.jilid || 1}</span>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-secondary)', fontSize: 12.5 }}>
                                    <GraduationCap size={14} style={{ flexShrink: 0 }} />
                                    <span>{k.nama_guru || '-'}</span>
                                </div>
                            </div>

                            {k.catatan && (
                                <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', margin: 0, lineHeight: 1.45 }}>
                                    {k.catatan}
                                </p>
                            )}

                            {canManageItem(k) && (
                                <div style={{
                                    marginTop: 'auto',
                                    paddingTop: 10,
                                    borderTop: '1px solid var(--border-light)',
                                    display: 'flex',
                                    justifyContent: 'flex-end',
                                    gap: 8
                                }}>
                                    <button
                                        type="button"
                                        className="btn btn-ghost btn-sm"
                                        onClick={() => openEditModal(k)}
                                        aria-label="Edit jurnal"
                                        style={{ minHeight: 44, padding: '8px 14px', display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 600 }}
                                    >
                                        <Edit2 size={14} /> Edit
                                    </button>
                                    <button
                                        type="button"
                                        className="btn btn-ghost btn-sm"
                                        onClick={() => setDeleteTarget(k)}
                                        aria-label="Hapus jurnal"
                                        style={{ minHeight: 44, padding: '8px 14px', display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 600, color: 'var(--danger)' }}
                                    >
                                        <Trash2 size={14} /> Hapus
                                    </button>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}


            <Modal
                isOpen={isModalOpen}
                onClose={() => { setIsModalOpen(false); setEditingItem(null); }}
                title={editingItem ? 'Edit Jurnal Pengajian' : 'Input Jurnal Pengajian'}
                size="lg"
                footer={
                    <>
                        <button className="btn btn-ghost" onClick={() => { setIsModalOpen(false); setEditingItem(null); }}>Batal</button>
                        <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                            {editingItem ? 'Simpan Perubahan' : 'Simpan Jurnal'}
                        </button>
                    </>
                }
            >
                <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {(() => {
                        const selectedKitab = kitabList.find(kt => kt.id === form.kitab_id);
                        const selectedKelas = kelasList.find(kl => kl.id === form.kelas_id);
                        const totalJilid = Math.max(1, selectedKitab?.jumlah_jilid || 1);
                        const jilidOptions = Array.from({ length: totalJilid }, (_, idx) => idx + 1);
                        const pillStyle = (active: boolean): CSSProperties => ({
                            minHeight: 44,
                            padding: '6px 12px',
                            borderRadius: 10,
                            border: active ? '1.5px solid var(--primary)' : '1px solid var(--border-light)',
                            background: active ? 'var(--primary-glow)' : 'var(--surface-hover)',
                            color: active ? 'var(--primary)' : 'var(--text-primary)',
                            fontWeight: active ? 700 : 600,
                            fontSize: 13,
                            cursor: 'pointer',
                            transition: 'background-color 0.15s ease, border-color 0.15s ease',
                        });
                        return (
                            <>
                                <div style={{
                                    padding: '7px 12px',
                                    borderRadius: 10,
                                    background: 'var(--surface-hover)',
                                    border: '1px solid var(--border-light)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 8,
                                    fontSize: 12.5,
                                    color: 'var(--text-secondary)',
                                    flexWrap: 'wrap'
                                }}>
                                    <BookOpen size={14} style={{ color: 'var(--primary)', flexShrink: 0 }} />
                                    <strong style={{ color: 'var(--text-primary)' }}>{selectedKelas?.nama_kelas || 'Hadits Besar'}</strong>
                                    <span>·</span>
                                    <span style={{ fontWeight: 600, color: 'var(--primary)' }}>{selectedKitab?.nama_kitab || 'Shohih Bukhori Kediri'}</span>
                                </div>

                                <div className="grid-2-cols" style={{ gap: 10 }}>
                                    <div className="form-group" style={{ marginBottom: 0 }}>
                                        <label className="form-label">Tanggal</label>
                                        <input type="date" className="form-input" value={form.tanggal} onChange={e => setForm(f => ({ ...f, tanggal: e.target.value }))} required />
                                    </div>
                                    <div className="form-group" style={{ marginBottom: 0 }}>
                                        <label className="form-label">Halaman (Progres Terakhir)</label>
                                        <input className="form-input" placeholder="Contoh: 45 atau 45-50" value={form.halaman} onChange={e => setForm(f => ({ ...f, halaman: e.target.value }))} required />
                                    </div>
                                </div>

                                <div className="grid-2-cols" style={{ gap: 10 }}>
                                    <div className="form-group" style={{ marginBottom: 0 }}>
                                        <label className="form-label">Sesi</label>
                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                                            {sesiList.map(s => (
                                                <button
                                                    key={s.id}
                                                    type="button"
                                                    onClick={() => setForm(f => ({ ...f, sesi_id: s.id }))}
                                                    style={pillStyle(form.sesi_id === s.id)}
                                                >
                                                    {s.nama_sesi}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    {user?.role === 'admin' && (
                                        <div className="form-group" style={{ marginBottom: 0 }}>
                                            <label className="form-label">Guru</label>
                                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                                                {guruList.map(g => (
                                                    <button
                                                        key={g.id}
                                                        type="button"
                                                        onClick={() => setForm(f => ({ ...f, guru_id: g.id }))}
                                                        style={pillStyle(form.guru_id === g.id)}
                                                    >
                                                        {g.nama}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <div className="form-group" style={{ marginBottom: 0 }}>
                                    <label className="form-label">Jilid</label>
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                                        {jilidOptions.map(j => (
                                            <button
                                                key={j}
                                                type="button"
                                                onClick={() => setForm(f => ({ ...f, jilid: j }))}
                                                style={{ ...pillStyle(form.jilid === j), minWidth: 44 }}
                                            >
                                                {j}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </>
                        );
                    })()}
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Catatan (Opsional)</label>
                        <input className="form-input" placeholder="Catatan singkat jika ada..." value={form.catatan} onChange={e => setForm(f => ({ ...f, catatan: e.target.value }))} />
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                isOpen={!!deleteTarget}
                title="Hapus Jurnal Pengajian"
                message={`Anda yakin ingin menghapus jurnal "${deleteTarget?.nama_kitab || 'Pengajian'}" tanggal ${deleteTarget?.tanggal ? new Date(deleteTarget.tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'}?`}
                onConfirm={handleDelete}
                onCancel={() => setDeleteTarget(null)}
                confirmText="Ya, Hapus"
                loading={deleteLoading}
            />
        </div>
    );
}
