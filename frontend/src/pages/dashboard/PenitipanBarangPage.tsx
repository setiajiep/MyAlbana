import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
    Smartphone, Plus, Search, Wifi, CheckCircle2, Clock,
    AlertTriangle, Package, History, BarChart3, Edit3, Trash2, ArrowUpRight, ArrowDownLeft
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { canManageAbsensi } from '../../utils/permissions';
import { useToast } from '../../hooks/useToast';
import { useRfidScannerListener } from '../../hooks/useRfidScannerListener';
import { ToastContainer } from '../../components/ui/Toast';
import { Badge } from '../../components/ui/Badge';
import { SantriAvatar } from '../../components/ui/SantriAvatar';
import { EmptyState, LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { getErrorMessage } from '../../utils/error';
import { santriService } from '../../services/services';
import type { Santri } from '../../types/models';
import {
    formatDurasi,
    penitipanService,
    type BarangKategori,
    type BarangTitipanItem,
    type PenitipanLogItem,
    type RfidLookupResult,
} from '../../services/penitipanService';
import {
    ActionConfirmModal,
    BarangFormModal,
    RfidConfirmModal,
} from '../../components/penitipan/PenitipanModals';
import { PenitipanStatsTab } from '../../components/penitipan/PenitipanStatsTab';
import './penitipan.css';

interface NDEFReadingEventLike { serialNumber?: string; }
interface NDEFReaderLike {
    scan: (options?: { signal?: AbortSignal }) => Promise<void>;
    addEventListener: (type: string, listener: (event: NDEFReadingEventLike) => void, options?: { signal?: AbortSignal }) => void;
}
interface WindowWithNfc extends Window { NDEFReader?: new () => NDEFReaderLike; }

function formatNfcSerial(serialNumber: string): string {
    const clean = String(serialNumber || '').trim().toLowerCase();
    const bytes = clean.split(/[:\-\s]+/).filter(Boolean);
    if (bytes.length === 4 && bytes.every(b => /^[0-9a-f]{2}$/.test(b))) {
        return String(parseInt([...bytes].reverse().join(''), 16)).padStart(10, '0');
    }
    return clean;
}

type ActiveTab = 'kontrol' | 'barang' | 'riwayat' | 'statistik';

export function PenitipanBarangPage() {
    const { user } = useAuth();
    const { toasts, addToast, removeToast } = useToast();
    const canManage = canManageAbsensi(user);

    const [activeTab, setActiveTab] = useState<ActiveTab>('kontrol');
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    const [kategoriList, setKategoriList] = useState<BarangKategori[]>([]);
    const [barangList, setBarangList] = useState<BarangTitipanItem[]>([]);
    const [belumKembaliList, setBelumKembaliList] = useState<PenitipanLogItem[]>([]);
    const [logsList, setLogsList] = useState<PenitipanLogItem[]>([]);
    const [santriList, setSantriList] = useState<Santri[]>([]);

    const [search, setSearch] = useState('');
    const [kategoriFilter, setKategoriFilter] = useState('');

    // RFID / Web NFC state
    const [rfidUid, setRfidUid] = useState('');
    const [rfidProcessing, setRfidProcessing] = useState(false);
    const [rfidLookup, setRfidLookup] = useState<RfidLookupResult | null>(null);
    const [rfidModalOpen, setRfidModalOpen] = useState(false);
    const rfidInputRef = useRef<HTMLInputElement | null>(null);
    const lastRfidCooldownRef = useRef<{ uid: string; until: number } | null>(null);
    const webNfcSupported = typeof window !== 'undefined' && 'NDEFReader' in window;
    const [nfcListening, setNfcListening] = useState(false);
    const nfcAbortRef = useRef<AbortController | null>(null);
    const onNfcUidRef = useRef<(uid: string) => void>(() => { });

    // Modals
    const [barangModalOpen, setBarangModalOpen] = useState(false);
    const [editingBarang, setEditingBarang] = useState<BarangTitipanItem | null>(null);
    const [initialSantriId, setInitialSantriId] = useState<number | undefined>(undefined);
    const [actionMode, setActionMode] = useState<'ambil' | 'kembali' | null>(null);
    const [actionBarang, setActionBarang] = useState<BarangTitipanItem | null>(null);
    const [actionLog, setActionLog] = useState<PenitipanLogItem | null>(null);

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const katId = kategoriFilter ? Number(kategoriFilter) : undefined;
            const kw = search.trim() || undefined;
            const [kats, brg, belum, logs] = await Promise.all([
                penitipanService.getKategori(),
                penitipanService.getBarang({ kategori_id: katId, search: kw }),
                penitipanService.getBelumKembali({ kategori_id: katId, search: kw }),
                penitipanService.getLogs({ kategori_id: katId, search: kw }),
            ]);
            setKategoriList(kats);
            setBarangList(brg);
            setBelumKembaliList(belum);
            setLogsList(logs);
        } catch (err: unknown) {
            addToast('error', getErrorMessage(err, 'Gagal memuat data penitipan barang'));
        } finally {
            setLoading(false);
        }
    }, [kategoriFilter, search, addToast]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    useEffect(() => {
        if (!canManage) return;
        santriService.getAll({ status: 'aktif', limit: 300 }).then((res) => {
            setSantriList(res.data || []);
        }).catch(() => { /* ignore */ });
    }, [canManage]);

    const stopNfcScan = () => {
        if (nfcAbortRef.current) {
            nfcAbortRef.current.abort();
            nfcAbortRef.current = null;
        }
        setNfcListening(false);
    };

    useEffect(() => () => stopNfcScan(), []);

    const processRfidLookup = async (rawUid: string) => {
        const clean = rawUid.trim();
        if (!clean || rfidProcessing) return;
        const normalized = clean.toLowerCase();
        const cooldown = lastRfidCooldownRef.current;
        if (cooldown && cooldown.uid === normalized && Date.now() < cooldown.until) {
            setRfidUid('');
            return;
        }
        setRfidProcessing(true);
        try {
            const res = await penitipanService.rfidScan(clean);
            const lookup = res.data;
            lastRfidCooldownRef.current = { uid: normalized, until: Date.now() + 1500 };
            setRfidUid('');
            if (!lookup.barang || lookup.barang.length === 0) {
                setRfidLookup(null);
                setRfidModalOpen(false);
                setEditingBarang(null);
                setInitialSantriId(lookup.santri.id);
                setBarangModalOpen(true);
                addToast('info', `${lookup.santri.nama} belum punya barang terdaftar. Silakan daftarkan barang.`);
            } else {
                setRfidLookup(lookup);
                setRfidModalOpen(true);
            }
        } catch (err: unknown) {
            addToast('error', getErrorMessage(err, 'Kartu RFID tidak ditemukan'));
            setRfidUid('');
        } finally {
            setRfidProcessing(false);
        }
    };

    onNfcUidRef.current = (uid: string) => {
        void processRfidLookup(uid);
    };

    // Tangkap tap RFID langsung di halaman Penitipan saat tidak ada modal terbuka
    const anyModalOpen = rfidModalOpen || barangModalOpen || actionMode !== null;
    useRfidScannerListener(canManage && !anyModalOpen, (uid) => {
        void processRfidLookup(uid);
    });

    const toggleNfcScan = async () => {
        if (nfcListening) {
            stopNfcScan();
            return;
        }
        if (!webNfcSupported) {
            addToast('error', 'NFC HP hanya didukung di Google Chrome Android (HTTPS).');
            return;
        }
        try {
            const controller = new AbortController();
            nfcAbortRef.current = controller;
            const NdefCtor = (window as WindowWithNfc).NDEFReader;
            if (!NdefCtor) return;
            const ndef = new NdefCtor();
            await ndef.scan({ signal: controller.signal });
            setNfcListening(true);
            rfidInputRef.current?.blur();
            addToast('success', 'NFC aktif. Tempelkan kartu santri di belakang HP.');
            ndef.addEventListener('readingerror', () => {
                addToast('error', 'Gagal membaca chip NFC, coba tempel ulang.');
            }, { signal: controller.signal });
            ndef.addEventListener('reading', (event: NDEFReadingEventLike) => {
                const uid = formatNfcSerial(event?.serialNumber || '');
                if (uid) onNfcUidRef.current(uid);
            }, { signal: controller.signal });
        } catch (err: unknown) {
            stopNfcScan();
            addToast('error', getErrorMessage(err, 'Gagal mengaktifkan NFC HP'));
        }
    };

    const handleRfidSubmit = async (e: FormEvent) => {
        e.preventDefault();
        await processRfidLookup(rfidUid);
    };

    const handleCreateKategori = async (nama: string): Promise<BarangKategori | null> => {
        try {
            const res = await penitipanService.createKategori({ nama });
            const created = res.data as BarangKategori;
            addToast('success', res.message || `Jenis "${nama}" ditambahkan`);
            setKategoriList(prev => [...prev, created]);
            return created;
        } catch (err: unknown) {
            addToast('error', getErrorMessage(err, 'Gagal menambah jenis barang'));
            return null;
        }
    };

    const handleSaveBarang = async (payload: { santri_id: number; kategori_id: number; label_barang: string; kode_loker: string; catatan: string }) => {
        setSubmitting(true);
        try {
            if (editingBarang) {
                await penitipanService.updateBarang(editingBarang.id, payload);
                addToast('success', 'Data barang diperbarui');
            } else {
                const res = await penitipanService.createBarang(payload);
                addToast('success', res.message || 'Barang berhasil didaftarkan');
            }
            setBarangModalOpen(false);
            setEditingBarang(null);
            setInitialSantriId(undefined);
            await fetchData();
        } catch (err: unknown) {
            addToast('error', getErrorMessage(err, 'Gagal menyimpan barang'));
        } finally {
            setSubmitting(false);
        }
    };

    const markRfidActionCooldown = () => {
        const uid = rfidLookup?.santri?.rfid_uid?.trim().toLowerCase() || lastRfidCooldownRef.current?.uid;
        if (uid) {
            lastRfidCooldownRef.current = { uid, until: Date.now() + 2500 };
        }
    };

    const handleConfirmAmbil = async (payload: { barang_id: number; keperluan: string; estimasi_kembali: string }, metode: 'rfid' | 'manual') => {
        setSubmitting(true);
        try {
            const res = await penitipanService.ambilBarang({ ...payload, metode });
            addToast('success', res.message || 'Pengambilan barang dicatat');
            if (metode === 'rfid') markRfidActionCooldown();
            setRfidModalOpen(false);
            setActionMode(null);
            await fetchData();
        } catch (err: unknown) {
            addToast('error', getErrorMessage(err, 'Gagal mencatat pengambilan'));
        } finally {
            setSubmitting(false);
        }
    };

    const handleConfirmKembali = async (payload: { barang_id?: number; log_id?: number; catatan_kembali: string }, metode: 'rfid' | 'manual') => {
        setSubmitting(true);
        try {
            const res = await penitipanService.kembaliBarang({ ...payload, metode });
            addToast('success', res.message || 'Pengembalian barang dicatat');
            if (metode === 'rfid') markRfidActionCooldown();
            setRfidModalOpen(false);
            setActionMode(null);
            await fetchData();
        } catch (err: unknown) {
            addToast('error', getErrorMessage(err, 'Gagal mencatat pengembalian'));
        } finally {
            setSubmitting(false);
        }
    };

    const handleDeleteBarang = async (item: BarangTitipanItem) => {
        if (!confirm(`Hapus "${item.label_barang}" milik ${item.santri_nama}?`)) return;
        try {
            await penitipanService.deleteBarang(item.id);
            addToast('success', 'Data barang dihapus');
            await fetchData();
        } catch (err: unknown) {
            addToast('error', getErrorMessage(err, 'Gagal menghapus barang'));
        }
    };

    const countDititipkan = barangList.filter(b => b.status === 'dititipkan').length;
    const countBelumKembali = belumKembaliList.length;
    const countOverdue = belumKembaliList.filter(l => l.is_overdue).length;

    return (
        <div className="page-content">
            <ToastContainer toasts={toasts} removeToast={removeToast} />

            <div className="premium-header">
                <div className="premium-header-content">
                    <div className="premium-header-icon-box">
                        <Smartphone size={26} />
                    </div>
                    <div className="premium-header-text">
                        <h1 className="premium-header-title">Penitipan barang</h1>
                        <p className="premium-header-subtitle">
                            {canManage
                                ? 'Kelola titip & ambil HP, laptop, tablet, atau barang elektronik santri dengan konfirmasi RFID.'
                                : 'Pantau status titipan dan riwayat pengambilan barang elektronik milik Anda.'}
                        </p>
                    </div>
                </div>
                {canManage && (
                    <button
                        type="button"
                        className="btn btn-primary penitipan-header-cta"
                        style={{ minHeight: 44 }}
                        onClick={() => { setEditingBarang(null); setInitialSantriId(undefined); setBarangModalOpen(true); }}
                    >
                        <Plus size={17} /> Daftarkan barang
                    </button>
                )}
            </div>

            {/* KPI Ringkas */}
            <div className="penitipan-kpi-grid">
                <div className="card penitipan-kpi-card">
                    <div className="penitipan-kpi-label">Dititipkan</div>
                    <div className="penitipan-kpi-value" style={{ color: 'var(--primary)' }}>{countDititipkan}</div>
                </div>
                <div className="card penitipan-kpi-card">
                    <div className="penitipan-kpi-label">Belum kembali</div>
                    <div className="penitipan-kpi-value" style={{ color: 'var(--accent-gold)' }}>{countBelumKembali}</div>
                </div>
                <div className="card penitipan-kpi-card">
                    <div className="penitipan-kpi-label">Terlambat</div>
                    <div className="penitipan-kpi-value" style={{ color: 'var(--danger-fg)' }}>{countOverdue}</div>
                </div>
            </div>

            {/* Tab Switcher + Filter + Smart RFID */}
            <div className="card penitipan-toolbar">
                <div className="penitipan-toolbar-top">
                    <div className="penitipan-tabs">
                        <button type="button" className={`btn ${activeTab === 'kontrol' ? 'btn-primary' : 'btn-ghost'}`} style={{ minHeight: 44 }} onClick={() => setActiveTab('kontrol')}>
                            <Clock size={16} /> Belum ({countBelumKembali})
                        </button>
                        <button type="button" className={`btn ${activeTab === 'barang' ? 'btn-primary' : 'btn-ghost'}`} style={{ minHeight: 44 }} onClick={() => setActiveTab('barang')}>
                            <Package size={16} /> Data barang
                        </button>
                        <button type="button" className={`btn ${activeTab === 'riwayat' ? 'btn-primary' : 'btn-ghost'}`} style={{ minHeight: 44 }} onClick={() => setActiveTab('riwayat')}>
                            <History size={16} /> Riwayat
                        </button>
                        {canManage && (
                            <button type="button" className={`btn ${activeTab === 'statistik' ? 'btn-primary' : 'btn-ghost'}`} style={{ minHeight: 44 }} onClick={() => setActiveTab('statistik')}>
                                <BarChart3 size={16} /> Statistik
                            </button>
                        )}
                    </div>

                    {activeTab !== 'statistik' && (
                        <div className="penitipan-filters">
                            <div className="penitipan-search-wrap">
                                <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                                <input
                                    type="text"
                                    className="form-input"
                                    placeholder="Cari santri, barang, loker..."
                                    value={search}
                                    onChange={e => setSearch(e.target.value)}
                                    style={{ paddingLeft: 36, minHeight: 44, width: '100%' }}
                                />
                            </div>
                            <select className="form-input" value={kategoriFilter} onChange={e => setKategoriFilter(e.target.value)} style={{ width: 'auto', minHeight: 44 }}>
                                <option value="">Semua jenis</option>
                                {kategoriList.map(k => (
                                    <option key={k.id} value={String(k.id)}>{k.nama}</option>
                                ))}
                            </select>
                        </div>
                    )}
                </div>

                {canManage && (
                    <form onSubmit={handleRfidSubmit} className="penitipan-rfid-form">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700, color: 'var(--primary)' }}>
                            <Wifi size={16} /> Tap RFID (konfirmasi dulu):
                        </div>
                        <input
                            ref={rfidInputRef}
                            type="text"
                            className="form-input penitipan-rfid-input"
                            placeholder="Tempel kartu santri untuk cek, ambil, atau kembali..."
                            value={rfidUid}
                            onChange={e => setRfidUid(e.target.value)}
                            disabled={rfidProcessing}
                        />
                        <div className="penitipan-rfid-actions">
                            <button type="submit" className="btn btn-primary" style={{ minHeight: 44 }} disabled={rfidProcessing || !rfidUid.trim()}>
                                {rfidProcessing ? 'Membaca...' : 'Cek kartu'}
                            </button>
                            {webNfcSupported && (
                                <button
                                    type="button"
                                    className={`btn ${nfcListening ? 'btn-primary' : 'btn-ghost'}`}
                                    onClick={toggleNfcScan}
                                    style={{ minHeight: 44, border: '1px solid var(--border)' }}
                                >
                                    <Smartphone size={16} /> {nfcListening ? 'Stop NFC' : 'Scan NFC'}
                                </button>
                            )}
                        </div>
                    </form>
                )}
            </div>

            {/* Content Area */}
            {activeTab === 'statistik' && canManage ? (
                <PenitipanStatsTab kategoriList={kategoriList} onError={(msg) => addToast('error', msg)} />
            ) : loading ? (
                <LoadingSpinner message="Memuat data penitipan barang..." />
            ) : activeTab === 'kontrol' ? (
                belumKembaliList.length === 0 ? (
                    <div className="card" style={{ padding: 24 }}>
                        <EmptyState message="Semua barang elektronik saat ini sudah dititipkan di pondok." />
                    </div>
                ) : (
                    <>
                        <div className="card penitipan-desktop-only" style={{ overflowX: 'auto' }}>
                            <table className="data-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                                <thead>
                                    <tr>
                                        <th>Santri</th>
                                        <th>Barang</th>
                                        <th>Diambil</th>
                                        <th>Batas kembali</th>
                                        <th>Keperluan</th>
                                        <th>Status</th>
                                        {canManage && <th style={{ textAlign: 'right' }}>Aksi</th>}
                                    </tr>
                                </thead>
                                <tbody>
                                    {belumKembaliList.map(item => (
                                        <tr key={item.id}>
                                            <td>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                                    <SantriAvatar santri={{ nama: item.santri_nama, profil_lengkap: item.profil_lengkap }} size={36} />
                                                    <div>
                                                        <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{item.santri_nama}</div>
                                                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                                                            {[item.desa, item.daerah].filter(Boolean).join(' · ') || '-'}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td>
                                                <div style={{ fontWeight: 600 }}>{item.label_barang}</div>
                                                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                                                    {item.kategori_nama}{item.kode_loker ? ` · Loker ${item.kode_loker}` : ''}
                                                </div>
                                            </td>
                                            <td style={{ whiteSpace: 'nowrap', fontSize: 13 }}>
                                                <div>{item.waktu_ambil} WIB</div>
                                                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Durasi: {formatDurasi(item.durasi_berjalan_menit)}</div>
                                            </td>
                                            <td style={{ whiteSpace: 'nowrap', fontSize: 13 }}>
                                                {item.estimasi_kembali ? `${item.estimasi_kembali} WIB` : '-'}
                                            </td>
                                            <td style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{item.keperluan || '-'}</td>
                                            <td>
                                                {item.is_overdue ? (
                                                    <Badge variant="error"><AlertTriangle size={12} style={{ marginRight: 4 }} /> Terlambat</Badge>
                                                ) : (
                                                    <Badge variant="warning">Belum kembali</Badge>
                                                )}
                                            </td>
                                            {canManage && (
                                                <td style={{ textAlign: 'right' }}>
                                                    <button
                                                        type="button"
                                                        className="btn btn-primary"
                                                        style={{ minHeight: 44 }}
                                                        onClick={() => { setActionLog(item); setActionBarang(null); setActionMode('kembali'); }}
                                                    >
                                                        <CheckCircle2 size={16} /> Terima kembali
                                                    </button>
                                                </td>
                                            )}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <div className="penitipan-card-list penitipan-mobile-only">
                            {belumKembaliList.map(item => (
                                <div key={item.id} className="card penitipan-item-card">
                                    <div className="penitipan-item-head">
                                        <div className="penitipan-item-identity">
                                            <SantriAvatar santri={{ nama: item.santri_nama, profil_lengkap: item.profil_lengkap }} size={40} />
                                            <div style={{ minWidth: 0 }}>
                                                <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: 15, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.santri_nama}</div>
                                                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                                                    {item.label_barang}{item.kode_loker ? ` · Loker ${item.kode_loker}` : ''}
                                                </div>
                                            </div>
                                        </div>
                                        <div style={{ flexShrink: 0 }}>
                                            {item.is_overdue ? (
                                                <Badge variant="error">Terlambat</Badge>
                                            ) : (
                                                <Badge variant="warning">Dipinjam</Badge>
                                            )}
                                        </div>
                                    </div>
                                    <div className="penitipan-item-meta">
                                        <div>
                                            <span className="penitipan-meta-label">Diambil</span>
                                            <span>{item.waktu_ambil}</span>
                                        </div>
                                        <div>
                                            <span className="penitipan-meta-label">Durasi</span>
                                            <span>{formatDurasi(item.durasi_berjalan_menit)}</span>
                                        </div>
                                        <div>
                                            <span className="penitipan-meta-label">Batas kembali</span>
                                            <span>{item.estimasi_kembali || '-'}</span>
                                        </div>
                                        <div>
                                            <span className="penitipan-meta-label">Jenis</span>
                                            <span>{item.kategori_nama}</span>
                                        </div>
                                        {item.keperluan && (
                                            <div className="penitipan-meta-span">
                                                <span className="penitipan-meta-label">Keperluan</span>
                                                <span>{item.keperluan}</span>
                                            </div>
                                        )}
                                    </div>
                                    {canManage && (
                                        <div className="penitipan-item-actions">
                                            <button
                                                type="button"
                                                className="btn btn-primary"
                                                style={{ minHeight: 44, width: '100%', justifyContent: 'center' }}
                                                onClick={() => { setActionLog(item); setActionBarang(null); setActionMode('kembali'); }}
                                            >
                                                <CheckCircle2 size={16} /> Terima kembali
                                            </button>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </>
                )
            ) : activeTab === 'barang' ? (
                barangList.length === 0 ? (
                    <div className="card" style={{ padding: 24 }}>
                        <EmptyState message="Belum ada barang titipan terdaftar." />
                    </div>
                ) : (
                    <>
                        <div className="card penitipan-desktop-only" style={{ overflowX: 'auto' }}>
                            <table className="data-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                                <thead>
                                    <tr>
                                        <th>Santri</th>
                                        <th>Barang</th>
                                        <th>Loker</th>
                                        <th>Status</th>
                                        {canManage && <th style={{ textAlign: 'right' }}>Aksi</th>}
                                    </tr>
                                </thead>
                                <tbody>
                                    {barangList.map(item => (
                                        <tr key={item.id}>
                                            <td>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                                    <SantriAvatar santri={{ nama: item.santri_nama, profil_lengkap: item.profil_lengkap }} size={36} />
                                                    <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{item.santri_nama}</div>
                                                </div>
                                            </td>
                                            <td>
                                                <div style={{ fontWeight: 600 }}>{item.label_barang}</div>
                                                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{item.kategori_nama}</div>
                                            </td>
                                            <td style={{ fontSize: 13 }}>{item.kode_loker || '-'}</td>
                                            <td>
                                                <Badge variant={item.status === 'diambil' ? 'warning' : 'success'}>
                                                    {item.status === 'diambil' ? 'Diambil' : 'Dititipkan'}
                                                </Badge>
                                            </td>
                                            {canManage && (
                                                <td style={{ textAlign: 'right' }}>
                                                    <div style={{ display: 'inline-flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                                                        {item.status === 'dititipkan' ? (
                                                            <button
                                                                type="button"
                                                                className="btn btn-primary"
                                                                style={{ minHeight: 44 }}
                                                                onClick={() => { setActionBarang(item); setActionLog(null); setActionMode('ambil'); }}
                                                            >
                                                                <ArrowUpRight size={15} /> Ambil
                                                            </button>
                                                        ) : (
                                                            <button
                                                                type="button"
                                                                className="btn btn-primary"
                                                                style={{ minHeight: 44 }}
                                                                onClick={() => { setActionBarang(item); setActionLog(null); setActionMode('kembali'); }}
                                                            >
                                                                <ArrowDownLeft size={15} /> Kembali
                                                            </button>
                                                        )}
                                                        <button
                                                            type="button"
                                                            className="btn btn-ghost"
                                                            aria-label={`Edit ${item.label_barang}`}
                                                            style={{ width: 44, height: 44, padding: 0 }}
                                                            onClick={() => { setEditingBarang(item); setBarangModalOpen(true); }}
                                                        >
                                                            <Edit3 size={16} />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            className="btn btn-ghost"
                                                            aria-label={`Hapus ${item.label_barang}`}
                                                            style={{ width: 44, height: 44, padding: 0, color: 'var(--danger-fg)' }}
                                                            onClick={() => handleDeleteBarang(item)}
                                                        >
                                                            <Trash2 size={16} />
                                                        </button>
                                                    </div>
                                                </td>
                                            )}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <div className="penitipan-card-list penitipan-mobile-only">
                            {barangList.map(item => (
                                <div key={item.id} className="card penitipan-item-card">
                                    <div className="penitipan-item-head">
                                        <div className="penitipan-item-identity">
                                            <SantriAvatar santri={{ nama: item.santri_nama, profil_lengkap: item.profil_lengkap }} size={40} />
                                            <div style={{ minWidth: 0 }}>
                                                <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: 15, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.santri_nama}</div>
                                                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                                                    {item.label_barang}
                                                </div>
                                            </div>
                                        </div>
                                        <div style={{ flexShrink: 0 }}>
                                            <Badge variant={item.status === 'diambil' ? 'warning' : 'success'}>
                                                {item.status === 'diambil' ? 'Diambil' : 'Dititipkan'}
                                            </Badge>
                                        </div>
                                    </div>
                                    <div className="penitipan-item-meta">
                                        <div>
                                            <span className="penitipan-meta-label">Jenis</span>
                                            <span>{item.kategori_nama}</span>
                                        </div>
                                        <div>
                                            <span className="penitipan-meta-label">Loker</span>
                                            <span>{item.kode_loker || '-'}</span>
                                        </div>
                                    </div>
                                    {canManage && (
                                        <div className="penitipan-item-actions">
                                            {item.status === 'dititipkan' ? (
                                                <button
                                                    type="button"
                                                    className="btn btn-primary"
                                                    style={{ minHeight: 44, flex: 1, justifyContent: 'center' }}
                                                    onClick={() => { setActionBarang(item); setActionLog(null); setActionMode('ambil'); }}
                                                >
                                                    <ArrowUpRight size={15} /> Ambil
                                                </button>
                                            ) : (
                                                <button
                                                    type="button"
                                                    className="btn btn-primary"
                                                    style={{ minHeight: 44, flex: 1, justifyContent: 'center' }}
                                                    onClick={() => { setActionBarang(item); setActionLog(null); setActionMode('kembali'); }}
                                                >
                                                    <ArrowDownLeft size={15} /> Kembali
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                className="btn btn-ghost"
                                                aria-label={`Edit ${item.label_barang}`}
                                                style={{ width: 44, height: 44, padding: 0, border: '1px solid var(--border)' }}
                                                onClick={() => { setEditingBarang(item); setBarangModalOpen(true); }}
                                            >
                                                <Edit3 size={16} />
                                            </button>
                                            <button
                                                type="button"
                                                className="btn btn-ghost"
                                                aria-label={`Hapus ${item.label_barang}`}
                                                style={{ width: 44, height: 44, padding: 0, color: 'var(--danger-fg)', border: '1px solid var(--border)' }}
                                                onClick={() => handleDeleteBarang(item)}
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </>
                )
            ) : logsList.length === 0 ? (
                <div className="card" style={{ padding: 24 }}>
                    <EmptyState message="Belum ada riwayat penitipan dan pengambilan barang." />
                </div>
            ) : (
                <>
                    <div className="card penitipan-desktop-only" style={{ overflowX: 'auto' }}>
                        <table className="data-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <thead>
                                <tr>
                                    <th>Santri</th>
                                    <th>Barang</th>
                                    <th>Waktu ambil</th>
                                    <th>Waktu kembali</th>
                                    <th>Durasi</th>
                                    <th>Keperluan</th>
                                    <th>Metode</th>
                                </tr>
                            </thead>
                            <tbody>
                                {logsList.map(log => (
                                    <tr key={log.id}>
                                        <td style={{ fontWeight: 600 }}>{log.santri_nama}</td>
                                        <td>
                                            <div>{log.label_barang}</div>
                                            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{log.kategori_nama}</div>
                                        </td>
                                        <td style={{ whiteSpace: 'nowrap', fontSize: 13 }}>{log.waktu_ambil} WIB</td>
                                        <td style={{ whiteSpace: 'nowrap', fontSize: 13 }}>
                                            {log.waktu_kembali ? `${log.waktu_kembali} WIB` : <Badge variant="warning">Belum kembali</Badge>}
                                        </td>
                                        <td style={{ whiteSpace: 'nowrap', fontSize: 13 }}>
                                            {log.status === 'dikembalikan' ? formatDurasi(log.durasi_menit) : '-'}
                                            {log.terlambat === 1 && (
                                                <div style={{ marginTop: 2 }}><Badge variant="error">Telat</Badge></div>
                                            )}
                                        </td>
                                        <td style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{log.keperluan || '-'}</td>
                                        <td style={{ fontSize: 12, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                                            {log.metode_ambil}{log.metode_kembali ? ` / ${log.metode_kembali}` : ''}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <div className="penitipan-card-list penitipan-mobile-only">
                        {logsList.map(log => (
                            <div key={log.id} className="card penitipan-item-card">
                                <div className="penitipan-item-head">
                                    <div style={{ minWidth: 0 }}>
                                        <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: 15 }}>{log.santri_nama}</div>
                                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{log.label_barang} · {log.kategori_nama}</div>
                                    </div>
                                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', justifyContent: 'flex-end', flexShrink: 0 }}>
                                        {log.terlambat === 1 && <Badge variant="error">Telat</Badge>}
                                        <Badge variant={log.status === 'dikembalikan' ? 'success' : 'warning'}>
                                            {log.status === 'dikembalikan' ? 'Kembali' : 'Dipinjam'}
                                        </Badge>
                                    </div>
                                </div>
                                <div className="penitipan-item-meta">
                                    <div>
                                        <span className="penitipan-meta-label">Ambil</span>
                                        <span>{log.waktu_ambil}</span>
                                    </div>
                                    <div>
                                        <span className="penitipan-meta-label">Kembali</span>
                                        <span>{log.waktu_kembali || '-'}</span>
                                    </div>
                                    <div>
                                        <span className="penitipan-meta-label">Durasi</span>
                                        <span>{log.status === 'dikembalikan' ? formatDurasi(log.durasi_menit) : '-'}</span>
                                    </div>
                                    <div>
                                        <span className="penitipan-meta-label">Metode</span>
                                        <span style={{ textTransform: 'uppercase' }}>{log.metode_ambil}{log.metode_kembali ? ` / ${log.metode_kembali}` : ''}</span>
                                    </div>
                                    {log.keperluan && (
                                        <div className="penitipan-meta-span">
                                            <span className="penitipan-meta-label">Keperluan</span>
                                            <span>{log.keperluan}</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </>
            )}

            <RfidConfirmModal
                isOpen={rfidModalOpen}
                lookup={rfidLookup}
                submitting={submitting}
                onClose={() => setRfidModalOpen(false)}
                onConfirmAmbil={(p) => handleConfirmAmbil(p, 'rfid')}
                onConfirmKembali={(p) => handleConfirmKembali(p, 'rfid')}
                onAddBarangForSantri={(sid) => {
                    setRfidModalOpen(false);
                    setEditingBarang(null);
                    setInitialSantriId(sid);
                    setBarangModalOpen(true);
                }}
            />

            <BarangFormModal
                isOpen={barangModalOpen}
                santriList={santriList}
                kategoriList={kategoriList}
                initialSantriId={initialSantriId}
                editingItem={editingBarang}
                submitting={submitting}
                onClose={() => { setBarangModalOpen(false); setEditingBarang(null); setInitialSantriId(undefined); }}
                onSubmit={handleSaveBarang}
                onCreateKategori={handleCreateKategori}
            />

            <ActionConfirmModal
                mode={actionMode}
                barang={actionBarang}
                log={actionLog}
                submitting={submitting}
                onClose={() => setActionMode(null)}
                onConfirmAmbil={(p) => handleConfirmAmbil(p, 'manual')}
                onConfirmKembali={(p) => handleConfirmKembali(p, 'manual')}
            />
        </div>
    );
}
