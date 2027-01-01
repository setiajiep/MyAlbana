import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { getErrorMessage } from '../../utils/error';
import { kegiatanService } from '../../services/kegiatanService';
import { kitabService, guruService } from '../../services/services';
import { kelasService } from '../../services/kelasService';
import { sesiService } from '../../services/sesiService';
import { useAuth } from '../../contexts/AuthContext';
import { canManageJurnal, isFullAdmin } from '../../utils/permissions';
import { useToast } from '../../hooks/useToast';
import { ToastContainer } from '../../components/ui/Toast';
import { Modal, ConfirmDialog } from '../../components/ui/Modal';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/LoadingSpinner';
import { Plus, BookMarked, Landmark, ArrowLeft, Search, Calendar, Clock, BookOpen, GraduationCap, Edit2, Trash2, Headphones, Upload, Play, Pause, Link2, X } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { KajianAudioPlayer, type KajianTrack } from '../../components/jurnal/KajianAudioPlayer';
import { formatAudioDuration } from '../../utils/audio';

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
        hadits_dari?: number | null;
        hadits_sampai?: number | null;
        audio_url?: string | null;
        audio_name?: string | null;
        audio_duration?: number | null;
        catatan?: string;
        guru_id?: number;
        nama_guru?: string;
        guru_user_id?: number;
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
    const [uploadingAudio, setUploadingAudio] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [showAudioUrlInput, setShowAudioUrlInput] = useState(false);
    const [activeTrack, setActiveTrack] = useState<KajianTrack | null>(null);
    const [isTrackPlaying, setIsTrackPlaying] = useState(false);
    const [searchParams, setSearchParams] = useSearchParams();
    const initialKelas = parseInt(searchParams.get('kelas_id') || '0', 10) || 0;
    const { toasts, addToast, removeToast } = useToast();

    // Data lists for form & filter
    const [metaLoaded, setMetaLoaded] = useState(false);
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
        hadits_dari: '',
        hadits_sampai: '',
        audio_url: '',
        audio_name: '',
        audio_duration: null as number | null,
        catatan: '',
        guru_id: 0
    });

    const formatHaditsRange = (dari?: number | null, sampai?: number | null): string | null => {
        if (dari && sampai) return dari === sampai ? `No. Hadits ${dari}` : `No. Hadits ${dari}–${sampai}`;
        if (dari) return `No. Hadits ${dari}`;
        if (sampai) return `s.d. No. Hadits ${sampai}`;
        return null;
    };

    const readAudioDuration = (file: File): Promise<number | null> =>
        new Promise((resolve) => {
            try {
                const objUrl = URL.createObjectURL(file);
                const audio = new Audio();
                audio.preload = 'metadata';
                const cleanup = () => {
                    URL.revokeObjectURL(objUrl);
                };
                audio.onloadedmetadata = () => {
                    const d = Number.isFinite(audio.duration) && audio.duration > 0 ? Math.round(audio.duration) : null;
                    cleanup();
                    resolve(d);
                };
                audio.onerror = () => {
                    cleanup();
                    resolve(null);
                };
                audio.src = objUrl;
            } catch {
                resolve(null);
            }
        });

    const handleToggleCardAudio = (item: JurnalItem) => {
        if (!item.audio_url) return;
        if (activeTrack?.id === item.id) {
            setIsTrackPlaying((p) => !p);
            return;
        }
        const haditsLabel = formatHaditsRange(item.hadits_dari, item.hadits_sampai);
        setActiveTrack({
            id: item.id,
            title: `${item.nama_kitab || 'Kajian'} · Jilid ${item.jilid || 1}`,
            subtitle: [
                formatTanggalId(item.tanggal),
                item.nama_sesi || '-',
                item.nama_guru || '-',
                haditsLabel || `Hal. ${item.halaman || '-'}`,
            ].filter(Boolean).join(' · '),
            url: item.audio_url,
            duration: item.audio_duration || null,
        });
        setIsTrackPlaying(true);
    };

    const handleUploadAudioFile = async (file?: File) => {
        if (!file) return;
        const MAX_BYTES = 80 * 1024 * 1024;
        if (file.size > MAX_BYTES) {
            addToast('error', 'Ukuran rekaman maksimal 80 MB');
            return;
        }
        setUploadingAudio(true);
        setUploadProgress(0);
        try {
            const [detectedDuration, res] = await Promise.all([
                readAudioDuration(file),
                kegiatanService.uploadAudio(file, (pct) => setUploadProgress(pct)),
            ]);
            setForm((f) => ({
                ...f,
                audio_url: res.data.url,
                audio_name: res.data.name || file.name,
                audio_duration: detectedDuration,
            }));
            setShowAudioUrlInput(false);
            addToast('success', 'Rekaman kajian berhasil diunggah');
        } catch (err: unknown) {
            addToast('error', getErrorMessage(err, 'Gagal mengunggah rekaman kajian'));
        } finally {
            setUploadingAudio(false);
            setUploadProgress(0);
        }
    };

    const formatTanggalId = (value?: string) => {
        if (!value) return '-';
        const raw = value.slice(0, 10);
        const parsed = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? new Date(`${raw}T00:00:00`) : new Date(value);
        if (Number.isNaN(parsed.getTime())) return value;
        return parsed.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
    };

    const isAdminFull = isFullAdmin(user);
    const canInput = canManageJurnal(user);
    const canManageItem = (item: JurnalItem) =>
        isAdminFull || (user?.role === 'guru' && item.guru_user_id === user?.id);

    const buildDefaultForm = useCallback(() => ({
        tanggal: new Date().toISOString().split('T')[0],
        kelas_id: filterKelas || kelasList[0]?.id || 0,
        sesi_id: sesiList[0]?.id || 0,
        kitab_id: activeKitabId || kitabList[0]?.id || 0,
        jilid: 1,
        halaman: '',
        hadits_dari: '',
        hadits_sampai: '',
        audio_url: '',
        audio_name: '',
        audio_duration: null as number | null,
        catatan: '',
        guru_id: isAdminFull ? (guruList[0]?.id || 0) : 0
    }), [filterKelas, kelasList, sesiList, activeKitabId, kitabList, guruList, isAdminFull]);

    const openCreateModal = useCallback(() => {
        setEditingItem(null);
        setShowAudioUrlInput(false);
        setForm(buildDefaultForm());
        setIsModalOpen(true);
    }, [buildDefaultForm]);

    const openEditModal = (item: JurnalItem) => {
        setEditingItem(item);
        setShowAudioUrlInput(Boolean(item.audio_url && !item.audio_url.startsWith('/api/upload/')));
        setForm({
            tanggal: String(item.tanggal || '').slice(0, 10) || new Date().toISOString().split('T')[0],
            kelas_id: item.kelas_id || kelasList[0]?.id || 0,
            sesi_id: item.sesi_id || sesiList[0]?.id || 0,
            kitab_id: item.kitab_id || kitabList[0]?.id || 0,
            jilid: item.jilid || 1,
            halaman: item.halaman || '',
            hadits_dari: item.hadits_dari ? String(item.hadits_dari) : '',
            hadits_sampai: item.hadits_sampai ? String(item.hadits_sampai) : '',
            audio_url: item.audio_url || '',
            audio_name: item.audio_name || '',
            audio_duration: item.audio_duration || null,
            catatan: item.catatan || '',
            guru_id: item.guru_id || guruList[0]?.id || 0
        });
        setIsModalOpen(true);
    };

    const fetchData = useCallback(async () => {
        if (!metaLoaded || !filterPeriode) return;
        setLoading(true);
        try {
            const params: Record<string, string | number> = {};
            if (filterKelas) params.kelas_id = filterKelas;
            if (filterPeriode !== 'all') params.periode_id = filterPeriode;
            const res = await kegiatanService.getAll(params);
            setList(res.data || []);
        } catch { addToast('error', 'Gagal memuat jurnal'); }
        finally { setLoading(false); }
    }, [metaLoaded, filterKelas, filterPeriode, addToast]);

    useEffect(() => {
        let cancelled = false;
        const fetchMeta = async () => {
            try {
                const [kRes, klRes, sRes, gRes] = await Promise.all([
                    kitabService.getAll({ limit: 100 }),
                    kelasService.getAll(),
                    sesiService.getAll(),
                    guruService.getAll()
                ]);
                if (cancelled) return;
                const kitabs = (kRes.data || []) as KitabOption[];
                const kelases = (klRes.data || []) as KelasOption[];
                const activeSesi = ((sRes.data || []) as SesiOption[]).filter((s) => s.aktif);
                const gurus = (gRes.data || []) as GuruOption[];

                setKitabList(kitabs);
                setKelasList(kelases);
                setSesiList(activeSesi);
                setGuruList(gurus);

                if (initialKelas) {
                    setFilterKelas(initialKelas);
                } else if (kelases.length === 1) {
                    setFilterKelas(kelases[0].id);
                }

                setForm(f => ({
                    ...f,
                    kelas_id: initialKelas || kelases[0]?.id || f.kelas_id,
                    sesi_id: activeSesi[0]?.id || f.sesi_id,
                    kitab_id: f.kitab_id || kitabs[0]?.id || 0,
                    guru_id: isAdminFull ? (gurus[0]?.id || f.guru_id) : f.guru_id
                }));
            } catch {
                addToast('error', 'Gagal memuat data referensi jurnal');
            } finally {
                if (!cancelled) setMetaLoaded(true);
            }
        };
        fetchMeta();
        return () => { cancelled = true; };
    }, [initialKelas, isAdminFull, addToast]);

    useEffect(() => {
        if (!metaLoaded) return;
        let cancelled = false;
        const syncPeriode = async () => {
            if (!filterKelas) {
                setPeriodeList([]);
                setActiveKitabId(kitabList[0]?.id || 0);
                setFilterPeriode('all');
                return;
            }
            try {
                const kkRes = await kelasService.getKitab(filterKelas);
                if (cancelled) return;
                const periodes = (kkRes.data || []) as PeriodeOption[];
                setPeriodeList(periodes);
                const activePeriode = periodes.find(kk => kk.status === 'aktif') || periodes[0];
                if (activePeriode) {
                    setFilterPeriode(String(activePeriode.id));
                    const nextKitabId = activePeriode.kitab_id || kitabList[0]?.id || 0;
                    setActiveKitabId(nextKitabId);
                    setForm(f => ({ ...f, kelas_id: filterKelas, kitab_id: f.kitab_id || nextKitabId }));
                } else {
                    setFilterPeriode('all');
                    setActiveKitabId(kitabList[0]?.id || 0);
                }
            } catch {
                if (cancelled) return;
                setPeriodeList([]);
                setFilterPeriode('all');
            }
        };
        syncPeriode();
        return () => { cancelled = true; };
    }, [metaLoaded, filterKelas, kitabList]);

    useEffect(() => { fetchData(); }, [fetchData]);

    useEffect(() => {
        if (!metaLoaded || !canInput) return;
        if (searchParams.get('action') === 'create') {
            openCreateModal();
            const next = new URLSearchParams(searchParams);
            next.delete('action');
            setSearchParams(next, { replace: true });
        }
    }, [metaLoaded, canInput, searchParams, setSearchParams, openCreateModal]);

    const filteredList = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return list;
        return list.filter(k =>
            (k.nama_guru || '').toLowerCase().includes(q) ||
            (k.nama_kitab || '').toLowerCase().includes(q) ||
            (k.catatan || '').toLowerCase().includes(q) ||
            (k.audio_name || '').toLowerCase().includes(q) ||
            String(k.hadits_dari || '').includes(q) ||
            String(k.hadits_sampai || '').includes(q)
        );
    }, [list, search]);

    const handleSave = async (e: FormEvent) => {
        e.preventDefault();
        const halamanTrimmed = form.halaman.trim();
        if (!form.tanggal || !form.kelas_id || !form.sesi_id || !form.kitab_id || !halamanTrimmed) {
            addToast('error', 'Tanggal, kelas, sesi, kitab, dan halaman wajib diisi');
            return;
        }
        if (!/^\d+$/.test(halamanTrimmed) || Number(halamanTrimmed) < 1) {
            addToast('error', 'Isi 1 angka halaman terakhir yang dikaji (mis. 45), bukan rentang');
            return;
        }
        const haditsDariTrim = form.hadits_dari.trim();
        const haditsSampaiTrim = form.hadits_sampai.trim();
        if (haditsDariTrim && (!/^\d+$/.test(haditsDariTrim) || Number(haditsDariTrim) < 1)) {
            addToast('error', 'No. Hadits awal harus berupa angka bulat positif');
            return;
        }
        if (haditsSampaiTrim && (!/^\d+$/.test(haditsSampaiTrim) || Number(haditsSampaiTrim) < 1)) {
            addToast('error', 'No. Hadits akhir harus berupa angka bulat positif');
            return;
        }
        if (haditsDariTrim && haditsSampaiTrim && Number(haditsSampaiTrim) < Number(haditsDariTrim)) {
            addToast('error', 'No. Hadits akhir tidak boleh lebih kecil dari No. Hadits awal');
            return;
        }
        const audioUrlTrim = form.audio_url.trim();
        if (audioUrlTrim && !/^(\/api\/upload\/|https?:\/\/)/i.test(audioUrlTrim)) {
            addToast('error', 'URL rekaman harus diawali https:// atau hasil unggahan');
            return;
        }
        if (isAdminFull && !form.guru_id) {
            addToast('error', 'Pilih guru pengampu terlebih dahulu');
            return;
        }
        const payload = {
            tanggal: form.tanggal,
            kelas_id: form.kelas_id,
            sesi_id: form.sesi_id,
            kitab_id: form.kitab_id,
            jilid: form.jilid,
            halaman: halamanTrimmed,
            hadits_dari: haditsDariTrim ? Number(haditsDariTrim) : null,
            hadits_sampai: haditsSampaiTrim ? Number(haditsSampaiTrim) : null,
            audio_url: audioUrlTrim || null,
            audio_name: audioUrlTrim ? (form.audio_name.trim() || null) : null,
            audio_duration: audioUrlTrim ? form.audio_duration : null,
            catatan: form.catatan.trim() || undefined,
            guru_id: form.guru_id || undefined,
        };
        setSaving(true);
        try {
            if (editingItem) {
                await kegiatanService.update(editingItem.id, payload);
                addToast('success', 'Jurnal pengajian berhasil diperbarui');
            } else {
                await kegiatanService.create(payload);
                addToast('success', 'Kegiatan pengajian berhasil dicatat');
            }
            setIsModalOpen(false);
            setEditingItem(null);
            setForm(buildDefaultForm());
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
        <div className="page-content" style={activeTrack ? { paddingBottom: 180 } : undefined}>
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
                        <p className="premium-header-subtitle">
                            {canInput
                                ? 'Pencatatan progres pengajian kitab harian berdasarkan kelas dan sesi.'
                                : 'Riwayat progres pengajian kitab harian kelas Anda.'}
                        </p>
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
                        placeholder="Cari guru, kitab, no. hadits, atau catatan..."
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
            ) : filteredList.length === 0 ? (
                <div className="card" style={{ padding: '48px 16px' }}>
                    <EmptyState message={search ? 'Tidak ada jurnal yang cocok dengan pencarian.' : 'Belum ada data jurnal.'} />
                </div>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))', gap: 14 }}>
                    {filteredList.map(k => (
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
                                            {formatTanggalId(k.tanggal)}
                                        </div>
                                        <div style={{ fontSize: 12, color: 'var(--primary)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4 }}>
                                            <Clock size={11} /> {k.nama_sesi || '-'}
                                        </div>
                                    </div>
                                </div>
                                <Badge variant="success">s.d. Hal. {k.halaman}</Badge>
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
                                {formatHaditsRange(k.hadits_dari, k.hadits_sampai) && (
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--primary)', fontSize: 12.5, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                                        <BookMarked size={14} style={{ flexShrink: 0 }} />
                                        <span>{formatHaditsRange(k.hadits_dari, k.hadits_sampai)}</span>
                                    </div>
                                )}
                            </div>

                            {k.audio_url && (
                                <button
                                    type="button"
                                    className={`jurnal-audio-btn${activeTrack?.id === k.id && isTrackPlaying ? ' playing' : ''}`}
                                    onClick={() => handleToggleCardAudio(k)}
                                    aria-label={`${activeTrack?.id === k.id && isTrackPlaying ? 'Jeda' : 'Putar'} rekaman ${k.nama_kitab || 'kajian'}`}
                                >
                                    <span className="jurnal-audio-icon" aria-hidden="true">
                                        {activeTrack?.id === k.id && isTrackPlaying ? <Pause size={15} /> : <Play size={15} style={{ marginLeft: 1 }} />}
                                    </span>
                                    <span className="jurnal-audio-label">
                                        {activeTrack?.id === k.id && isTrackPlaying
                                            ? 'Sedang diputar'
                                            : 'Putar rekaman kajian'}
                                    </span>
                                    {k.audio_duration ? (
                                        <span className="jurnal-audio-dur">{formatAudioDuration(k.audio_duration)}</span>
                                    ) : null}
                                </button>
                            )}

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
                        <button type="button" className="btn btn-ghost" onClick={() => { setIsModalOpen(false); setEditingItem(null); }}>Batal</button>
                        <button
                            type="submit"
                            form="jurnal-form"
                            className="btn btn-primary"
                            disabled={saving || uploadingAudio || !form.sesi_id || !form.kitab_id || !form.kelas_id || (isAdminFull && !form.guru_id)}
                        >
                            {uploadingAudio ? `Mengunggah ${uploadProgress}%` : saving ? 'Menyimpan...' : editingItem ? 'Simpan Perubahan' : 'Simpan Jurnal'}
                        </button>
                    </>
                }
            >
                <form id="jurnal-form" onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {(() => {
                        const selectedKitab = kitabList.find(kt => kt.id === form.kitab_id);
                        const totalJilid = Math.max(1, selectedKitab?.jumlah_jilid || 1);
                        const jilidOptions = Array.from({ length: totalJilid }, (_, idx) => idx + 1);
                        return (
                            <>
                                <div className={kelasList.length > 1 ? 'grid-2-cols' : ''} style={{ gap: 10 }}>
                                    {kelasList.length > 1 && (
                                        <div className="form-group" style={{ marginBottom: 0 }}>
                                            <label className="form-label" htmlFor="jurnal-kelas">Kelas</label>
                                            <select
                                                id="jurnal-kelas"
                                                className="form-input"
                                                value={form.kelas_id}
                                                onChange={e => setForm(f => ({ ...f, kelas_id: parseInt(e.target.value, 10) || 0 }))}
                                                required
                                            >
                                                {kelasList.map(kl => (
                                                    <option key={kl.id} value={kl.id}>{kl.nama_kelas}</option>
                                                ))}
                                            </select>
                                        </div>
                                    )}
                                    <div className="form-group" style={{ marginBottom: 0 }}>
                                        <label className="form-label" htmlFor="jurnal-kitab">Kitab</label>
                                        <select
                                            id="jurnal-kitab"
                                            className="form-input"
                                            value={form.kitab_id}
                                            onChange={e => {
                                                const nextId = parseInt(e.target.value, 10) || 0;
                                                const nextKitab = kitabList.find(kt => kt.id === nextId);
                                                const maxJilid = Math.max(1, nextKitab?.jumlah_jilid || 1);
                                                setForm(f => ({
                                                    ...f,
                                                    kitab_id: nextId,
                                                    jilid: Math.min(f.jilid || 1, maxJilid)
                                                }));
                                            }}
                                            required
                                        >
                                            {kitabList.map(kt => (
                                                <option key={kt.id} value={kt.id}>{kt.nama_kitab}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                <div className="grid-2-cols" style={{ gap: 10 }}>
                                    <div className="form-group" style={{ marginBottom: 0 }}>
                                        <label className="form-label" htmlFor="jurnal-tanggal">Tanggal</label>
                                        <input id="jurnal-tanggal" type="date" className="form-input" value={form.tanggal} onChange={e => setForm(f => ({ ...f, tanggal: e.target.value }))} required />
                                    </div>
                                    <div className="form-group" style={{ marginBottom: 0 }}>
                                        <label className="form-label" htmlFor="jurnal-halaman">Halaman Terakhir Dikaji</label>
                                        <input
                                            id="jurnal-halaman"
                                            type="number"
                                            min={1}
                                            step={1}
                                            inputMode="numeric"
                                            className="form-input"
                                            placeholder="Contoh: 45"
                                            value={form.halaman}
                                            onChange={e => setForm(f => ({ ...f, halaman: e.target.value }))}
                                            aria-describedby="jurnal-halaman-hint"
                                            required
                                        />
                                        <span id="jurnal-halaman-hint" style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.35 }}>
                                            Isi 1 angka saja: nomor halaman terakhir yang selesai dikaji (bukan rentang).
                                        </span>
                                    </div>
                                </div>

                                <div className="grid-2-cols" style={{ gap: 10 }}>
                                    <div className="form-group" style={{ marginBottom: 0 }}>
                                        <label className="form-label" htmlFor="jurnal-hadits-dari">No. Hadits Awal (Opsional)</label>
                                        <input
                                            id="jurnal-hadits-dari"
                                            type="number"
                                            min={1}
                                            step={1}
                                            inputMode="numeric"
                                            className="form-input"
                                            placeholder="Mis. 1"
                                            value={form.hadits_dari}
                                            onChange={e => setForm(f => ({ ...f, hadits_dari: e.target.value }))}
                                        />
                                    </div>
                                    <div className="form-group" style={{ marginBottom: 0 }}>
                                        <label className="form-label" htmlFor="jurnal-hadits-sampai">s.d. No. Hadits Akhir (Opsional)</label>
                                        <input
                                            id="jurnal-hadits-sampai"
                                            type="number"
                                            min={1}
                                            step={1}
                                            inputMode="numeric"
                                            className="form-input"
                                            placeholder="Mis. 15"
                                            value={form.hadits_sampai}
                                            onChange={e => setForm(f => ({ ...f, hadits_sampai: e.target.value }))}
                                        />
                                    </div>
                                </div>

                                <div className="grid-2-cols" style={{ gap: 10 }}>
                                    <div className="form-group" style={{ marginBottom: 0 }}>
                                        <label className="form-label">Sesi</label>
                                        {sesiList.length === 0 ? (
                                            <div style={{ fontSize: 12.5, color: 'var(--danger)' }}>Belum ada sesi aktif.</div>
                                        ) : (
                                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                                                {sesiList.map(s => (
                                                    <button
                                                        key={s.id}
                                                        type="button"
                                                        className={`jurnal-pill${form.sesi_id === s.id ? ' active' : ''}`}
                                                        aria-pressed={form.sesi_id === s.id}
                                                        onClick={() => setForm(f => ({ ...f, sesi_id: s.id }))}
                                                    >
                                                        {s.nama_sesi}
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>

                                    {isAdminFull && (
                                        <div className="form-group" style={{ marginBottom: 0 }}>
                                            <label className="form-label">Guru</label>
                                            {guruList.length === 0 ? (
                                                <div style={{ fontSize: 12.5, color: 'var(--danger)' }}>Belum ada data guru.</div>
                                            ) : (
                                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                                                    {guruList.map(g => (
                                                        <button
                                                            key={g.id}
                                                            type="button"
                                                            className={`jurnal-pill${form.guru_id === g.id ? ' active' : ''}`}
                                                            aria-pressed={form.guru_id === g.id}
                                                            onClick={() => setForm(f => ({ ...f, guru_id: g.id }))}
                                                        >
                                                            {g.nama}
                                                        </button>
                                                    ))}
                                                </div>
                                            )}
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
                                                className={`jurnal-pill${form.jilid === j ? ' active' : ''}`}
                                                aria-pressed={form.jilid === j}
                                                onClick={() => setForm(f => ({ ...f, jilid: j }))}
                                                style={{ minWidth: 44 }}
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
                        <label className="form-label" htmlFor="jurnal-catatan">Catatan (Opsional)</label>
                        <input id="jurnal-catatan" className="form-input" placeholder="Catatan singkat jika ada..." value={form.catatan} onChange={e => setForm(f => ({ ...f, catatan: e.target.value }))} />
                    </div>

                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                            <label className="form-label" style={{ marginBottom: 0, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                                <Headphones size={14} style={{ color: 'var(--primary)' }} /> Rekaman Kajian (Opsional)
                            </label>
                            <button
                                type="button"
                                className="jurnal-link-toggle"
                                onClick={() => setShowAudioUrlInput((v) => !v)}
                            >
                                <Link2 size={12} /> {showAudioUrlInput ? 'Sembunyikan URL' : 'Tempel URL audio'}
                            </button>
                        </div>

                        <div style={{
                            padding: '10px 12px',
                            borderRadius: 12,
                            border: '1px dashed var(--border)',
                            background: 'var(--surface-hover)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 8,
                        }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                                <div style={{ minWidth: 0, flex: '1 1 180px' }}>
                                    {form.audio_url ? (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                            <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                {form.audio_name || 'Rekaman terlampir'}
                                            </span>
                                            <span style={{ fontSize: 11.5, color: 'var(--primary)', fontWeight: 600 }}>
                                                Siap diputar santri{form.audio_duration ? ` · ${formatAudioDuration(form.audio_duration)}` : ''}
                                            </span>
                                        </div>
                                    ) : (
                                        <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                                            MP3, M4A, AAC, OGG, WAV, WebM (maks. 80 MB)
                                        </span>
                                    )}
                                </div>

                                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                    {form.audio_url && (
                                        <button
                                            type="button"
                                            className="btn btn-ghost btn-sm"
                                            onClick={() => setForm((f) => ({ ...f, audio_url: '', audio_name: '', audio_duration: null }))}
                                            aria-label="Hapus rekaman"
                                            style={{ minHeight: 38, color: 'var(--danger)', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                                        >
                                            <X size={14} /> Hapus
                                        </button>
                                    )}
                                    <label
                                        className="btn btn-secondary btn-sm"
                                        style={{
                                            minHeight: 38,
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: 6,
                                            cursor: uploadingAudio ? 'not-allowed' : 'pointer',
                                            opacity: uploadingAudio ? 0.65 : 1,
                                        }}
                                    >
                                        <Upload size={14} /> {uploadingAudio ? `Mengunggah ${uploadProgress}%` : form.audio_url ? 'Ganti Audio' : 'Upload Audio'}
                                        <input
                                            type="file"
                                            accept="audio/*,.mp3,.m4a,.aac,.wav,.ogg,.opus,.webm,.flac,.3gp"
                                            style={{ display: 'none' }}
                                            disabled={uploadingAudio}
                                            onChange={(e) => {
                                                const f = e.target.files?.[0];
                                                if (f) handleUploadAudioFile(f);
                                                e.target.value = '';
                                            }}
                                        />
                                    </label>
                                </div>
                            </div>

                            {uploadingAudio && (
                                <div style={{ height: 6, borderRadius: 999, background: 'var(--border)', overflow: 'hidden' }}>
                                    <div style={{
                                        height: '100%',
                                        width: `${uploadProgress}%`,
                                        background: 'var(--primary)',
                                        transition: 'width 0.15s ease',
                                    }} />
                                </div>
                            )}

                            {showAudioUrlInput && (
                                <input
                                    type="url"
                                    className="form-input"
                                    placeholder="https://... (tautan audio Albana Stream / R2)"
                                    value={form.audio_url}
                                    onChange={(e) => setForm((f) => ({
                                        ...f,
                                        audio_url: e.target.value,
                                        audio_name: f.audio_name || (e.target.value.trim() ? 'Tautan Rekaman' : ''),
                                    }))}
                                    aria-label="URL rekaman audio"
                                />
                            )}
                        </div>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                isOpen={!!deleteTarget}
                title="Hapus Jurnal Pengajian"
                message={`Anda yakin ingin menghapus jurnal "${deleteTarget?.nama_kitab || 'Pengajian'}" tanggal ${formatTanggalId(deleteTarget?.tanggal)}?`}
                onConfirm={handleDelete}
                onCancel={() => setDeleteTarget(null)}
                confirmText="Ya, Hapus"
                loading={deleteLoading}
            />

            {activeTrack && (
                <KajianAudioPlayer
                    track={activeTrack}
                    isPlaying={isTrackPlaying}
                    onPlayStateChange={setIsTrackPlaying}
                    onClose={() => {
                        setIsTrackPlaying(false);
                        setActiveTrack(null);
                    }}
                />
            )}

            <style>{`
                .jurnal-pill {
                    min-height: 44px;
                    padding: 6px 12px;
                    border-radius: 10px;
                    border: 1px solid var(--border-light);
                    background: var(--surface-hover);
                    color: var(--text-primary);
                    font-weight: 600;
                    font-size: 13px;
                    cursor: pointer;
                    transition: background-color 0.15s ease, border-color 0.15s ease, transform 0.1s ease;
                }
                .jurnal-pill.active {
                    border: 1.5px solid var(--primary);
                    background: var(--primary-glow);
                    color: var(--primary);
                    font-weight: 700;
                }
                .jurnal-pill:hover {
                    border-color: var(--primary);
                }
                .jurnal-pill:focus-visible,
                .jurnal-audio-btn:focus-visible,
                .jurnal-link-toggle:focus-visible {
                    outline: 2px solid var(--primary);
                    outline-offset: 2px;
                }
                .jurnal-pill:active,
                .jurnal-audio-btn:active {
                    transform: scale(0.97);
                }
                .jurnal-pill:disabled {
                    opacity: 0.55;
                    cursor: not-allowed;
                }
                .jurnal-audio-btn {
                    width: 100%;
                    min-height: 44px;
                    padding: 8px 12px;
                    border-radius: 12px;
                    border: 1px solid var(--border);
                    background: var(--surface-hover);
                    color: var(--text-primary);
                    font-size: 13px;
                    font-weight: 700;
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    cursor: pointer;
                    transition: background-color 0.15s ease, border-color 0.15s ease, transform 0.1s ease;
                }
                .jurnal-audio-btn:hover,
                .jurnal-audio-btn.playing {
                    background: var(--primary-glow);
                    border-color: var(--primary);
                    color: var(--primary);
                }
                .jurnal-audio-icon {
                    width: 28px;
                    height: 28px;
                    border-radius: 999px;
                    background: var(--primary);
                    color: var(--ivory);
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    flex-shrink: 0;
                }
                .jurnal-audio-label {
                    flex: 1;
                    text-align: left;
                }
                .jurnal-audio-dur {
                    font-size: 12px;
                    font-weight: 600;
                    color: var(--text-secondary);
                    font-variant-numeric: tabular-nums;
                }
                .jurnal-link-toggle {
                    display: inline-flex;
                    align-items: center;
                    gap: 4px;
                    font-size: 12px;
                    font-weight: 600;
                    color: var(--primary);
                    background: transparent;
                    padding: 4px 6px;
                    border-radius: 6px;
                    cursor: pointer;
                }
                .jurnal-link-toggle:hover {
                    background: var(--primary-glow);
                }
            `}</style>
        </div>
    );
}
