import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
    DoorOpen, Users, Plus, Search, CheckCircle2, XCircle,
    Clock, AlertTriangle, Trash2, Wifi, UserCheck, Smartphone
} from 'lucide-react';
import { perizinanService, type PerizinanKeluarItem, type SambangItem } from '../../services/perizinanService';
import { santriService } from '../../services/services';
import { useAuth } from '../../contexts/AuthContext';
import { canManageAbsensi } from '../../utils/permissions';
import { useToast } from '../../hooks/useToast';
import { useRfidScannerListener } from '../../hooks/useRfidScannerListener';
import { ToastContainer } from '../../components/ui/Toast';
import { Modal } from '../../components/ui/Modal';
import { Badge } from '../../components/ui/Badge';
import { SantriAvatar } from '../../components/ui/SantriAvatar';
import { LoadingSpinner, EmptyState } from '../../components/ui/LoadingSpinner';
import { getErrorMessage } from '../../utils/error';
import type { Santri } from '../../types/models';

const KATEGORI_OPTIONS: Array<{ value: 'keluar' | 'pulang' | 'sakit' | 'lainnya'; label: string }> = [
    { value: 'keluar', label: 'Keluar Sebentar' },
    { value: 'pulang', label: 'Pulang / Cuti' },
    { value: 'sakit', label: 'Berobat / Sakit' },
    { value: 'lainnya', label: 'Lainnya' },
];

const STATUS_BADGE: Record<PerizinanKeluarItem['status'], { label: string; variant: 'warning' | 'info' | 'success' | 'error' }> = {
    pending: { label: 'Menunggu', variant: 'warning' },
    keluar: { label: 'Sedang Keluar', variant: 'info' },
    kembali: { label: 'Sudah Kembali', variant: 'success' },
    ditolak: { label: 'Ditolak', variant: 'error' },
};

function defaultDateTimeLocal(addHours = 0): string {
    const d = new Date(Date.now() + addHours * 3600 * 1000);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function nowWibComparable(): string {
    const now = new Date();
    const d = now.toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
    const t = now.toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', hour12: false }).replace(/\./g, ':');
    return `${d} ${t}`;
}

interface NDEFReadingEventLike {
    serialNumber?: string;
}

interface NDEFReaderLike {
    scan: (options?: { signal?: AbortSignal }) => Promise<void>;
    addEventListener: (
        type: string,
        listener: (event: NDEFReadingEventLike) => void,
        options?: { signal?: AbortSignal }
    ) => void;
}

interface WindowWithNfc extends Window {
    NDEFReader?: new () => NDEFReaderLike;
}

function formatNfcSerial(serialNumber: string): string {
    const clean = String(serialNumber || '').trim().toLowerCase();
    const bytes = clean.split(/[:\-\s]+/).filter(Boolean);
    if (bytes.length === 4 && bytes.every(b => /^[0-9a-f]{2}$/.test(b))) {
        const num = parseInt([...bytes].reverse().join(''), 16);
        return String(num).padStart(10, '0');
    }
    return clean;
}

export function PerizinanPage() {
    const { user } = useAuth();
    const { toasts, addToast, removeToast } = useToast();
    const canManage = canManageAbsensi(user);

    const [activeTab, setActiveTab] = useState<'keluar' | 'sambang'>('keluar');
    const [loading, setLoading] = useState(true);
    const [keluarList, setKeluarList] = useState<PerizinanKeluarItem[]>([]);
    const [sambangList, setSambangList] = useState<SambangItem[]>([]);
    const [santriList, setSantriList] = useState<Santri[]>([]);

    const [statusFilter, setStatusFilter] = useState<string>('');
    const [search, setSearch] = useState('');
    const [rfidUid, setRfidUid] = useState('');
    const [rfidProcessing, setRfidProcessing] = useState(false);
    const rfidInputRef = useRef<HTMLInputElement | null>(null);
    const webNfcSupported = typeof window !== 'undefined' && 'NDEFReader' in window;
    const [nfcListening, setNfcListening] = useState(false);
    const nfcAbortRef = useRef<AbortController | null>(null);
    const onNfcUidRef = useRef<(uid: string) => void>(() => { });

    // Modals
    const [isKeluarModalOpen, setIsKeluarModalOpen] = useState(false);
    const [isSambangModalOpen, setIsSambangModalOpen] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    const [keluarForm, setKeluarForm] = useState({
        santri_id: 0,
        kategori: 'keluar' as 'keluar' | 'pulang' | 'sakit' | 'lainnya',
        kategori_custom: '',
        tujuan: '',
        penjemput: '',
        waktu_keluar: defaultDateTimeLocal(0),
        estimasi_kembali: defaultDateTimeLocal(2),
    });

    const [sambangForm, setSambangForm] = useState({
        santri_id: 0,
        nama_penjenguk: '',
        hubungan: 'Orang Tua / Wali',
        no_hp: '',
        tanggal: new Date().toISOString().split('T')[0],
        waktu_datang: '',
        keperluan: '',
    });

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const [kl, sb] = await Promise.all([
                perizinanService.getKeluar({ status: statusFilter || undefined, search: search || undefined }),
                perizinanService.getSambang({ status: statusFilter === 'berlangsung' || statusFilter === 'selesai' ? statusFilter : undefined, search: search || undefined }),
            ]);
            setKeluarList(kl);
            setSambangList(sb);
        } catch (err: unknown) {
            addToast('error', getErrorMessage(err, 'Gagal memuat data perizinan'));
        } finally {
            setLoading(false);
        }
    }, [statusFilter, search, addToast]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    useEffect(() => {
        if (!canManage) return;
        santriService.getAll({ status: 'aktif', limit: 300 }).then((res) => {
            const list: Santri[] = res.data || [];
            setSantriList(list);
            if (list.length > 0) {
                setKeluarForm(f => ({ ...f, santri_id: f.santri_id || list[0].id }));
                setSambangForm(f => ({ ...f, santri_id: f.santri_id || list[0].id }));
            }
        }).catch(() => { /* ignore */ });
    }, [canManage]);

    const nowWib = nowWibComparable();
    const isOverdue = (item: PerizinanKeluarItem) =>
        item.status === 'keluar' && item.estimasi_kembali < nowWib;

    const countKeluarAktif = keluarList.filter(k => k.status === 'keluar').length;
    const countPending = keluarList.filter(k => k.status === 'pending').length;
    const countTerlambat = keluarList.filter(isOverdue).length;
    const countSambangAktif = sambangList.filter(s => s.status === 'berlangsung').length;

    const handleCreateKeluar = async (e?: FormEvent) => {
        e?.preventDefault();
        setSubmitting(true);
        try {
            const res = await perizinanService.createKeluar(keluarForm);
            addToast('success', res?.message || 'Izin keluar berhasil disimpan');
            setIsKeluarModalOpen(false);
            setKeluarForm(f => ({
                ...f,
                kategori_custom: '',
                tujuan: '',
                penjemput: '',
                waktu_keluar: defaultDateTimeLocal(0),
                estimasi_kembali: defaultDateTimeLocal(2),
            }));
            await fetchData();
        } catch (err: unknown) {
            addToast('error', getErrorMessage(err, 'Gagal menyimpan izin keluar'));
        } finally {
            setSubmitting(false);
        }
    };

    const handleUpdateStatus = async (id: number, status: 'keluar' | 'kembali' | 'ditolak') => {
        try {
            const res = await perizinanService.updateKeluarStatus(id, { status });
            addToast('success', res?.message || 'Status izin diperbarui');
            await fetchData();
        } catch (err: unknown) {
            addToast('error', getErrorMessage(err, 'Gagal memperbarui status'));
        }
    };

    const stopNfcScan = () => {
        if (nfcAbortRef.current) {
            nfcAbortRef.current.abort();
            nfcAbortRef.current = null;
        }
        setNfcListening(false);
    };

    useEffect(() => {
        return () => stopNfcScan();
    }, []);

    const processRfidScan = async (rawUid: string) => {
        const clean = rawUid.trim();
        if (!clean || rfidProcessing) return;
        setRfidProcessing(true);
        try {
            const res = await perizinanService.rfidScan(clean, activeTab);
            const data = res?.data;
            if (data?.action === 'returned') {
                addToast('success', res?.message || 'Santri tercatat sudah kembali');
                setRfidUid('');
                await fetchData();
            } else if (data?.action === 'lookup' && data?.santri?.id) {
                const santriId = Number(data.santri.id);
                if (activeTab === 'keluar') {
                    setKeluarForm(f => ({
                        ...f,
                        santri_id: santriId,
                        waktu_keluar: defaultDateTimeLocal(0),
                        estimasi_kembali: defaultDateTimeLocal(2),
                    }));
                    setIsKeluarModalOpen(true);
                } else {
                    setSambangForm(f => ({ ...f, santri_id: santriId }));
                    setIsSambangModalOpen(true);
                }
                addToast('success', `Kartu terdeteksi: ${data.santri.nama}`);
                setRfidUid('');
            }
        } catch (err: unknown) {
            addToast('error', getErrorMessage(err, 'Gagal memproses kartu RFID'));
            setRfidUid('');
        } finally {
            setRfidProcessing(false);
        }
    };

    const handleRfidReturn = async (e: FormEvent) => {
        e.preventDefault();
        await processRfidScan(rfidUid);
    };

    onNfcUidRef.current = (uid: string) => {
        void processRfidScan(uid);
    };

    // Tangkap tap RFID langsung di halaman Perizinan tanpa perlu klik kolom input
    useRfidScannerListener(canManage, (uid) => {
        void processRfidScan(uid);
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
            addToast('success', 'NFC Android aktif! Tempelkan kartu santri di belakang HP.');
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

    const handleDeleteKeluar = async (id: number) => {
        if (!confirm('Hapus data izin keluar ini?')) return;
        try {
            await perizinanService.deleteKeluar(id);
            addToast('success', 'Data perizinan dihapus');
            await fetchData();
        } catch (err: unknown) {
            addToast('error', getErrorMessage(err, 'Gagal menghapus data'));
        }
    };

    const handleCreateSambang = async (e?: FormEvent) => {
        e?.preventDefault();
        setSubmitting(true);
        try {
            await perizinanService.createSambang(sambangForm);
            addToast('success', 'Kunjungan sambang berhasil dicatat');
            setIsSambangModalOpen(false);
            setSambangForm(f => ({ ...f, nama_penjenguk: '', no_hp: '', waktu_datang: '', keperluan: '' }));
            await fetchData();
        } catch (err: unknown) {
            addToast('error', getErrorMessage(err, 'Gagal mencatat sambang'));
        } finally {
            setSubmitting(false);
        }
    };

    const handleFinishSambang = async (id: number) => {
        try {
            await perizinanService.finishSambang(id);
            addToast('success', 'Kunjungan sambang ditandai selesai');
            await fetchData();
        } catch (err: unknown) {
            addToast('error', getErrorMessage(err, 'Gagal memperbarui sambang'));
        }
    };

    const handleDeleteSambang = async (id: number) => {
        if (!confirm('Hapus catatan sambang ini?')) return;
        try {
            await perizinanService.deleteSambang(id);
            addToast('success', 'Catatan sambang dihapus');
            await fetchData();
        } catch (err: unknown) {
            addToast('error', getErrorMessage(err, 'Gagal menghapus catatan sambang'));
        }
    };

    return (
        <div className="page-content animate-fade-in">
            <ToastContainer toasts={toasts} removeToast={removeToast} />

            <div className="premium-header">
                <div className="premium-header-content">
                    <div className="premium-header-icon-box">
                        <DoorOpen size={26} />
                    </div>
                    <div className="premium-header-text">
                        <h1 className="premium-header-title">Perizinan Keluar &amp; Sambang</h1>
                        <p className="premium-header-subtitle">
                            Pantau izin keluar/pulang santri, scan kembali ke pondok, dan buku tamu sambang wali.
                        </p>
                    </div>
                </div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    {activeTab === 'keluar' ? (
                        <button type="button" className="btn btn-primary" style={{ minHeight: 44 }} onClick={() => setIsKeluarModalOpen(true)}>
                            <Plus size={17} /> {canManage ? 'Catat Izin Keluar' : 'Ajukan Izin Keluar'}
                        </button>
                    ) : canManage ? (
                        <button type="button" className="btn btn-primary" style={{ minHeight: 44 }} onClick={() => setIsSambangModalOpen(true)}>
                            <Plus size={17} /> Catat Sambang Wali
                        </button>
                    ) : null}
                </div>
            </div>

            {/* KPI Ringkas */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12, marginBottom: 20 }}>
                <div className="card" style={{ padding: '14px 16px' }}>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 700 }}>Sedang Keluar</div>
                    <div style={{ fontSize: 26, fontWeight: 900, color: 'var(--primary)', marginTop: 4 }}>{countKeluarAktif}</div>
                </div>
                <div className="card" style={{ padding: '14px 16px' }}>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 700 }}>Menunggu Persetujuan</div>
                    <div style={{ fontSize: 26, fontWeight: 900, color: '#b45309', marginTop: 4 }}>{countPending}</div>
                </div>
                <div className="card" style={{ padding: '14px 16px' }}>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 700 }}>Terlambat Kembali</div>
                    <div style={{ fontSize: 26, fontWeight: 900, color: '#b91c1c', marginTop: 4 }}>{countTerlambat}</div>
                </div>
                <div className="card" style={{ padding: '14px 16px' }}>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 700 }}>Sambang Berlangsung</div>
                    <div style={{ fontSize: 26, fontWeight: 900, color: '#1d4ed8', marginTop: 4 }}>{countSambangAktif}</div>
                </div>
            </div>

            {/* Tab Switcher + Filter */}
            <div className="card" style={{ padding: '14px 16px', marginBottom: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <button
                            type="button"
                            className={`btn ${activeTab === 'keluar' ? 'btn-primary' : 'btn-ghost'}`}
                            style={{ minHeight: 44 }}
                            onClick={() => { setActiveTab('keluar'); setStatusFilter(''); }}
                        >
                            <DoorOpen size={16} /> Izin Keluar &amp; Pulang
                        </button>
                        <button
                            type="button"
                            className={`btn ${activeTab === 'sambang' ? 'btn-primary' : 'btn-ghost'}`}
                            style={{ minHeight: 44 }}
                            onClick={() => { setActiveTab('sambang'); setStatusFilter(''); }}
                        >
                            <Users size={16} /> Sambang Wali
                        </button>
                    </div>

                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', flex: '1 1 280px', justifyContent: 'flex-end' }}>
                        <div style={{ position: 'relative', flex: '1 1 200px', maxWidth: 280 }}>
                            <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                            <input
                                type="text"
                                className="form-input"
                                placeholder="Cari nama santri / tujuan..."
                                value={search}
                                onChange={e => setSearch(e.target.value)}
                                style={{ paddingLeft: 36, minHeight: 44 }}
                            />
                        </div>
                        {activeTab === 'keluar' ? (
                            <select className="form-input" value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={{ width: 'auto', minHeight: 44 }}>
                                <option value="">Semua Status</option>
                                <option value="pending">Menunggu</option>
                                <option value="keluar">Sedang Keluar</option>
                                <option value="kembali">Sudah Kembali</option>
                                <option value="ditolak">Ditolak</option>
                            </select>
                        ) : (
                            <select className="form-input" value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={{ width: 'auto', minHeight: 44 }}>
                                <option value="">Semua Status</option>
                                <option value="berlangsung">Sedang Berlangsung</option>
                                <option value="selesai">Selesai</option>
                            </select>
                        )}
                    </div>
                </div>

                {/* Smart RFID + NFC Scanner */}
                {canManage && (
                    <form onSubmit={handleRfidReturn} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', paddingTop: 10, borderTop: '1px solid var(--border-light)', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700, color: 'var(--primary)' }}>
                            <Wifi size={16} />
                            {activeTab === 'keluar' ? 'Scan RFID (Keluar / Kembali):' : 'Scan RFID Sambang:'}
                        </div>
                        <input
                            ref={rfidInputRef}
                            type="text"
                            className="form-input"
                            placeholder={activeTab === 'keluar'
                                ? 'Tap kartu RFID: otomatis catat kembali atau buka form izin keluar...'
                                : 'Tap kartu RFID santri untuk buka form sambang...'}
                            value={rfidUid}
                            onChange={e => setRfidUid(e.target.value)}
                            disabled={rfidProcessing}
                            style={{ flex: '1 1 220px', minHeight: 44 }}
                        />
                        <button type="submit" className="btn btn-primary" style={{ minHeight: 44 }} disabled={rfidProcessing || !rfidUid.trim()}>
                            {rfidProcessing ? 'Memproses...' : 'Proses RFID'}
                        </button>
                        {webNfcSupported && (
                            <button
                                type="button"
                                className={`btn ${nfcListening ? 'btn-primary' : 'btn-ghost'}`}
                                onClick={toggleNfcScan}
                                style={{ minHeight: 44, border: '1px solid var(--border)' }}
                            >
                                <Smartphone size={16} /> {nfcListening ? 'NFC Aktif (Stop)' : 'Scan NFC HP'}
                            </button>
                        )}
                    </form>
                )}
            </div>

            {/* Content List */}
            {loading ? (
                <LoadingSpinner message="Memuat data perizinan..." />
            ) : activeTab === 'keluar' ? (
                keluarList.length === 0 ? (
                    <div className="card" style={{ padding: 24 }}>
                        <EmptyState message="Belum ada catatan izin keluar/pulang." />
                    </div>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        {keluarList.map((item) => {
                            const badge = STATUS_BADGE[item.status] || STATUS_BADGE.keluar;
                            const overdue = isOverdue(item);
                            return (
                                <div key={item.id} className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                                            <SantriAvatar santri={{ nama: item.santri_nama, profil_lengkap: item.profil_lengkap }} size={50} borderRadius={12} objectFit="contain" objectPosition="center" />
                                            <div style={{ minWidth: 0 }}>
                                                <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-primary)' }}>{item.santri_nama}</div>
                                                <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                                                    {[item.desa !== '-' ? item.desa : '', item.daerah !== '-' ? item.daerah : ''].filter(Boolean).join(', ') || '-'} · {item.kategori_custom || KATEGORI_OPTIONS.find(k => k.value === item.kategori)?.label || item.kategori}
                                                </div>
                                            </div>
                                        </div>
                                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                                            {overdue && (
                                                <Badge variant="error">
                                                    <AlertTriangle size={12} style={{ marginRight: 4 }} /> TERLAMBAT
                                                </Badge>
                                            )}
                                            <Badge variant={badge.variant}>{badge.label}</Badge>
                                        </div>
                                    </div>

                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 8, padding: '10px 12px', borderRadius: 12, background: 'var(--surface-hover)', fontSize: 13 }}>
                                        <div><strong>Tujuan:</strong> {item.tujuan}</div>
                                        {item.penjemput && <div><strong>Penjemput:</strong> {item.penjemput}</div>}
                                        <div><Clock size={13} style={{ display: 'inline', marginRight: 4 }} /><strong>Keluar:</strong> {item.waktu_keluar}</div>
                                        <div><strong>Estimasi Kembali:</strong> {item.estimasi_kembali}</div>
                                        {item.waktu_kembali && <div style={{ color: 'var(--primary)', fontWeight: 700 }}><strong>Kembali:</strong> {item.waktu_kembali}</div>}
                                    </div>

                                    {canManage && (
                                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                                            {item.status === 'pending' && (
                                                <>
                                                    <button type="button" className="btn btn-primary btn-sm" style={{ minHeight: 40 }} onClick={() => handleUpdateStatus(item.id, 'keluar')}>
                                                        <CheckCircle2 size={15} /> Setujui Keluar
                                                    </button>
                                                    <button type="button" className="btn btn-ghost btn-sm" style={{ minHeight: 40, color: '#b91c1c' }} onClick={() => handleUpdateStatus(item.id, 'ditolak')}>
                                                        <XCircle size={15} /> Tolak
                                                    </button>
                                                </>
                                            )}
                                            {item.status === 'keluar' && (
                                                <button type="button" className="btn btn-primary btn-sm" style={{ minHeight: 40 }} onClick={() => handleUpdateStatus(item.id, 'kembali')}>
                                                    <UserCheck size={15} /> Tandai Sudah Kembali
                                                </button>
                                            )}
                                            <button type="button" className="btn btn-ghost btn-sm" style={{ minHeight: 40, color: '#b91c1c' }} onClick={() => handleDeleteKeluar(item.id)} aria-label="Hapus">
                                                <Trash2 size={15} />
                                            </button>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )
            ) : sambangList.length === 0 ? (
                <div className="card" style={{ padding: 24 }}>
                    <EmptyState message="Belum ada catatan kunjungan sambang wali." />
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {sambangList.map((sb) => (
                        <div key={sb.id} className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                                    <SantriAvatar santri={{ nama: sb.santri_nama, profil_lengkap: sb.profil_lengkap }} size={50} borderRadius={12} objectFit="contain" objectPosition="center" />
                                    <div style={{ minWidth: 0 }}>
                                        <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-primary)' }}>{sb.santri_nama}</div>
                                        <div style={{ fontSize: 13, color: 'var(--text-secondary)', fontWeight: 600 }}>
                                            Penjenguk: {sb.nama_penjenguk} ({sb.hubungan})
                                        </div>
                                    </div>
                                </div>
                                <Badge variant={sb.status === 'berlangsung' ? 'info' : 'success'}>
                                    {sb.status === 'berlangsung' ? 'Sedang Berlangsung' : 'Selesai'}
                                </Badge>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 8, padding: '10px 12px', borderRadius: 12, background: 'var(--surface-hover)', fontSize: 13 }}>
                                <div><strong>Tanggal:</strong> {sb.tanggal}</div>
                                <div><strong>Datang:</strong> {sb.waktu_datang} WIB</div>
                                {sb.waktu_pulang && <div><strong>Pulang:</strong> {sb.waktu_pulang} WIB</div>}
                                {sb.no_hp && <div><strong>No. HP:</strong> {sb.no_hp}</div>}
                                {sb.keperluan && <div><strong>Keperluan:</strong> {sb.keperluan}</div>}
                            </div>

                            {canManage && (
                                <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                                    {sb.status === 'berlangsung' && (
                                        <button type="button" className="btn btn-primary btn-sm" style={{ minHeight: 40 }} onClick={() => handleFinishSambang(sb.id)}>
                                            <CheckCircle2 size={15} /> Selesai Sambang
                                        </button>
                                    )}
                                    <button type="button" className="btn btn-ghost btn-sm" style={{ minHeight: 40, color: '#b91c1c' }} onClick={() => handleDeleteSambang(sb.id)} aria-label="Hapus">
                                        <Trash2 size={15} />
                                    </button>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}

            {/* Modal Izin Keluar */}
            <Modal
                isOpen={isKeluarModalOpen}
                onClose={() => setIsKeluarModalOpen(false)}
                title={canManage ? 'Catat Izin Keluar Santri' : 'Ajukan Izin Keluar'}
                size="md"
                footer={
                    <>
                        <button type="button" className="btn btn-ghost btn-md" onClick={() => setIsKeluarModalOpen(false)}>Batal</button>
                        <button type="submit" form="izinKeluarForm" className="btn btn-primary btn-md" disabled={submitting}>
                            {submitting ? 'Menyimpan...' : 'Simpan Izin'}
                        </button>
                    </>
                }
            >
                <form id="izinKeluarForm" onSubmit={handleCreateKeluar} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    {(() => {
                        const selectedSantri = santriList.find(s => s.id === Number(keluarForm.santri_id));
                        if (!selectedSantri) return null;
                        return (
                            <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 14,
                                padding: 12,
                                borderRadius: 12,
                                background: 'var(--surface-hover)',
                                border: '1px solid var(--border-light)',
                            }}>
                                <SantriAvatar
                                    santri={{ nama: selectedSantri.nama, profil_lengkap: selectedSantri.profil_lengkap }}
                                    size={64}
                                    borderRadius={12}
                                    objectFit="contain"
                                    objectPosition="center"
                                />
                                <div style={{ minWidth: 0 }}>
                                    <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>{selectedSantri.nama}</div>
                                    <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                                        {[selectedSantri.desa !== '-' ? selectedSantri.desa : '', selectedSantri.daerah !== '-' ? selectedSantri.daerah : ''].filter(Boolean).join(', ') || '-'}
                                    </div>
                                </div>
                            </div>
                        );
                    })()}
                    {canManage && (
                        <div className="form-group">
                            <label className="form-label">Santri</label>
                            <select className="form-input" value={keluarForm.santri_id} onChange={e => setKeluarForm(f => ({ ...f, santri_id: Number(e.target.value) }))} required>
                                {santriList.map(s => (
                                    <option key={s.id} value={s.id}>{s.nama}</option>
                                ))}
                            </select>
                        </div>
                    )}
                    <div className="form-group">
                        <label className="form-label">Kategori Izin</label>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
                            {KATEGORI_OPTIONS.map((opt) => {
                                const active = keluarForm.kategori === opt.value;
                                return (
                                    <button
                                        key={opt.value}
                                        type="button"
                                        aria-pressed={active}
                                        onClick={() => setKeluarForm(f => ({
                                            ...f,
                                            kategori: opt.value,
                                            kategori_custom: opt.value === 'lainnya' ? f.kategori_custom : '',
                                        }))}
                                        style={{
                                            minHeight: 44,
                                            padding: '10px 12px',
                                            borderRadius: 10,
                                            border: `1.5px solid ${active ? 'var(--primary)' : 'var(--border)'}`,
                                            background: active ? 'var(--primary-glow)' : 'var(--surface)',
                                            color: active ? 'var(--primary)' : 'var(--text-secondary)',
                                            fontSize: 13.5,
                                            fontWeight: active ? 700 : 600,
                                            cursor: 'pointer',
                                            transition: 'background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease',
                                        }}
                                    >
                                        {opt.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                    {keluarForm.kategori === 'lainnya' && (
                        <div className="form-group">
                            <label className="form-label" htmlFor="kategori-custom">Tulis kategori izin</label>
                            <input
                                id="kategori-custom"
                                type="text"
                                className="form-input"
                                style={{ minHeight: 44 }}
                                placeholder="Contoh: Acara keluarga / Tugas pondok / Urusan kampus"
                                value={keluarForm.kategori_custom}
                                onChange={e => setKeluarForm(f => ({ ...f, kategori_custom: e.target.value }))}
                                required
                                autoFocus
                            />
                        </div>
                    )}
                    <div className="form-group">
                        <label className="form-label">Penjemput / Pendamping</label>
                        <input type="text" className="form-input" placeholder="Opsional (mis. Ayah)" value={keluarForm.penjemput} onChange={e => setKeluarForm(f => ({ ...f, penjemput: e.target.value }))} />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Tujuan &amp; Keperluan</label>
                        <input type="text" className="form-input" placeholder="Contoh: Beli perlengkapan / Kontrol dokter" value={keluarForm.tujuan} onChange={e => setKeluarForm(f => ({ ...f, tujuan: e.target.value }))} required />
                    </div>
                    <div className="grid-2-cols">
                        <div className="form-group">
                            <label className="form-label">Waktu Keluar</label>
                            <input type="datetime-local" className="form-input" value={keluarForm.waktu_keluar} onChange={e => setKeluarForm(f => ({ ...f, waktu_keluar: e.target.value }))} required />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Estimasi Kembali</label>
                            <input type="datetime-local" className="form-input" value={keluarForm.estimasi_kembali} onChange={e => setKeluarForm(f => ({ ...f, estimasi_kembali: e.target.value }))} required />
                        </div>
                    </div>
                </form>
            </Modal>

            {/* Modal Sambang Wali */}
            <Modal
                isOpen={isSambangModalOpen}
                onClose={() => setIsSambangModalOpen(false)}
                title="Catat Kunjungan Sambang Wali"
                size="md"
                footer={
                    <>
                        <button type="button" className="btn btn-ghost btn-md" onClick={() => setIsSambangModalOpen(false)}>Batal</button>
                        <button type="submit" form="sambangForm" className="btn btn-primary btn-md" disabled={submitting}>
                            {submitting ? 'Menyimpan...' : 'Simpan Sambang'}
                        </button>
                    </>
                }
            >
                <form id="sambangForm" onSubmit={handleCreateSambang} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    {(() => {
                        const selectedSantri = santriList.find(s => s.id === Number(sambangForm.santri_id));
                        if (!selectedSantri) return null;
                        return (
                            <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 14,
                                padding: 12,
                                borderRadius: 12,
                                background: 'var(--surface-hover)',
                                border: '1px solid var(--border-light)',
                            }}>
                                <SantriAvatar
                                    santri={{ nama: selectedSantri.nama, profil_lengkap: selectedSantri.profil_lengkap }}
                                    size={64}
                                    borderRadius={12}
                                    objectFit="contain"
                                    objectPosition="center"
                                />
                                <div style={{ minWidth: 0 }}>
                                    <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>{selectedSantri.nama}</div>
                                    <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                                        {[selectedSantri.desa !== '-' ? selectedSantri.desa : '', selectedSantri.daerah !== '-' ? selectedSantri.daerah : ''].filter(Boolean).join(', ') || '-'}
                                    </div>
                                </div>
                            </div>
                        );
                    })()}
                    <div className="form-group">
                        <label className="form-label">Santri yang Disambangi</label>
                        <select className="form-input" value={sambangForm.santri_id} onChange={e => setSambangForm(f => ({ ...f, santri_id: Number(e.target.value) }))} required>
                            {santriList.map(s => (
                                <option key={s.id} value={s.id}>{s.nama}</option>
                            ))}
                        </select>
                    </div>
                    <div className="grid-2-cols">
                        <div className="form-group">
                            <label className="form-label">Nama Penjenguk</label>
                            <input type="text" className="form-input" placeholder="Nama orang tua / wali" value={sambangForm.nama_penjenguk} onChange={e => setSambangForm(f => ({ ...f, nama_penjenguk: e.target.value }))} required />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Hubungan</label>
                            <input type="text" className="form-input" placeholder="Ayah / Ibu / Wali" value={sambangForm.hubungan} onChange={e => setSambangForm(f => ({ ...f, hubungan: e.target.value }))} required />
                        </div>
                    </div>
                    <div className="grid-3-cols">
                        <div className="form-group">
                            <label className="form-label">Tanggal</label>
                            <input type="date" className="form-input" value={sambangForm.tanggal} onChange={e => setSambangForm(f => ({ ...f, tanggal: e.target.value }))} required />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Jam Datang</label>
                            <input type="time" className="form-input" value={sambangForm.waktu_datang} onChange={e => setSambangForm(f => ({ ...f, waktu_datang: e.target.value }))} />
                        </div>
                        <div className="form-group">
                            <label className="form-label">No. HP Wali</label>
                            <input type="text" className="form-input" placeholder="08..." value={sambangForm.no_hp} onChange={e => setSambangForm(f => ({ ...f, no_hp: e.target.value }))} />
                        </div>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Keperluan / Titipan</label>
                        <input type="text" className="form-input" placeholder="Opsional" value={sambangForm.keperluan} onChange={e => setSambangForm(f => ({ ...f, keperluan: e.target.value }))} />
                    </div>
                </form>
            </Modal>
        </div>
    );
}
