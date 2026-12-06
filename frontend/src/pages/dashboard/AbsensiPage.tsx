import { useEffect, useRef, useState } from 'react';
import { absensiService } from '../../services/services';
import { kelasService } from '../../services/kelasService';
import { sesiService } from '../../services/sesiService';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../hooks/useToast';
import { ToastContainer } from '../../components/ui/Toast';
import { Badge } from '../../components/ui/Badge';
import { SantriAvatar } from '../../components/ui/SantriAvatar';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { ClipboardList, Clock, CalendarDays, Landmark, ArrowLeft, BarChart3, Check, Search, MessageSquare, Wifi, Link2 } from 'lucide-react';
import type { Santri, RekapAbsensi } from '../../types/models';
import { useNavigate, useSearchParams } from 'react-router-dom';

type AbsenStatus = 'hadir' | 'izin' | 'sakit' | 'alfa';

export function AbsensiPage() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const [tab, setTab] = useState<'input' | 'rfid' | 'rekap'>(user?.role === 'santri' ? 'rekap' : 'input');
    const { toasts, addToast, removeToast } = useToast();

    // Data lists
    const [kelasList, setKelasList] = useState<any[]>([]);
    const [sesiList, setSesiList] = useState<any[]>([]);

    // Input state
    const [santriList, setSantriList] = useState<Santri[]>([]);
    const [loading, setLoading] = useState(false);
    const [tanggal, setTanggal] = useState(new Date().toISOString().split('T')[0]);
    const [sesiId, setSesiId] = useState<number>(0);
    const [kelasId, setKelasId] = useState<number>(parseInt(searchParams.get('kelas_id') || '0'));
    const [records, setRecords] = useState<Record<number, { status: AbsenStatus; catatan: string; code?: 'H' | 'HT' | 'I' | 'S' | 'A' }>>({});
    const [saving, setSaving] = useState(false);
    const [santriSearch, setSantriSearch] = useState('');
    const [openNotes, setOpenNotes] = useState<Record<number, boolean>>({});

    // Rekap state
    const [rekap, setRekap] = useState<RekapAbsensi[]>([]);
    const [bulan, setBulan] = useState(new Date().toISOString().substring(0, 7));
    const [rekapLoading, setRekapLoading] = useState(false);

    // RFID state
    const rfidInputRef = useRef<HTMLInputElement | null>(null);
    const [rfidUid, setRfidUid] = useState('');
    const [rfidScanning, setRfidScanning] = useState(false);
    const [lastTapped, setLastTapped] = useState<{ santri: any; time: string } | null>(null);
    const [rfidLogs, setRfidLogs] = useState<Array<{ santri: any; time: string }>>([]);
    const [unregisteredUid, setUnregisteredUid] = useState<string | null>(null);
    const [pairSantriId, setPairSantriId] = useState<number>(0);
    const [pairing, setPairing] = useState(false);

    const playBeep = (ok = true) => {
        try {
            const Ctx = window.AudioContext || (window as any).webkitAudioContext;
            if (!Ctx) return;
            const ctx = new Ctx();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.value = ok ? 880 : 300;
            gain.gain.value = 0.08;
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start();
            osc.stop(ctx.currentTime + (ok ? 0.12 : 0.25));
        } catch { }
    };




    const canInput = user?.role === 'admin' || user?.role === 'guru';

    useEffect(() => {
        const fetchMeta = async () => {
            try {
                const [kRes, sRes] = await Promise.all([
                    kelasService.getAll(),
                    sesiService.getAll()
                ]);
                setKelasList(kRes.data);
                const activeSesi = sRes.data.filter((s: any) => s.aktif);
                setSesiList(activeSesi);
                if (activeSesi.length > 0) setSesiId(activeSesi[0].id);
                if (kRes.data.length > 0) {
                    const fromUrl = parseInt(searchParams.get('kelas_id') || '0');
                    setKelasId(fromUrl || kRes.data[0].id);
                }
            } catch { addToast('error', 'Gagal memuat metadata kelas/sesi'); }
        };
        fetchMeta();
    }, []);

    const fetchSantriInKelas = async () => {
        if (!kelasId) return;
        setLoading(true);
        try {
            const res = await kelasService.getSantri(kelasId);
            const list = res.data || [];
            setSantriList(list);

            const init: Record<number, { status: AbsenStatus; catatan: string }> = {};
            list.forEach((s: any) => {
                init[s.id] = { status: 'hadir', catatan: '' };
            });
            setRecords(init);
        } catch { addToast('error', 'Gagal memuat santri'); }
        finally { setLoading(false); }
    };



    const fetchRekap = async () => {
        setRekapLoading(true);
        try {
            const params: Record<string, string> = { bulan };
            if (kelasId) params.kelas_id = kelasId.toString();
            const data = await absensiService.getRekap(params);
            setRekap(data || []);
        } catch { addToast('error', 'Gagal memuat rekap'); }
        finally { setRekapLoading(false); }
    };

    useEffect(() => { if (kelasId) fetchSantriInKelas(); }, [kelasId]);
    useEffect(() => {
        if (!kelasId || !sesiId || !tanggal || santriList.length === 0) return;
        absensiService.getAll({ kelas_id: kelasId, sesi_id: sesiId, tanggal, limit: 200 })
            .then((res) => {
                const existing = res?.data || [];
                if (existing.length === 0) return;
                setRecords(prev => {
                    const next = { ...prev };
                    existing.forEach((a: any) => {
                        if (next[a.santri_id]) {
                            next[a.santri_id] = { status: a.status, catatan: next[a.santri_id].catatan || '' };
                        }
                    });
                    return next;
                });
            })
            .catch(() => { });
    }, [kelasId, sesiId, tanggal, santriList.length]);
    useEffect(() => { if (tab === 'rekap') fetchRekap(); }, [tab, bulan, kelasId]);
    useEffect(() => {
        if (tab === 'rfid') {
            setTimeout(() => rfidInputRef.current?.focus(), 80);
        }
    }, [tab]);

    const handleRfidSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const uid = rfidUid.trim();
        if (!uid || !kelasId || !sesiId || !tanggal) return;
        setRfidScanning(true);
        setUnregisteredUid(null);
        try {
            const res = await absensiService.rfidTap({
                rfid_uid: uid,
                kelas_id: kelasId,
                sesi_id: sesiId,
                tanggal,
                status: 'hadir'
            });
            const santri = res?.data?.santri;
            const nowStr = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
            playBeep(true);
            setLastTapped({ santri, time: nowStr });
            setRfidLogs(prev => [{ santri, time: nowStr }, ...prev.slice(0, 29)]);
            if (santri?.id) {
                setRecords(prev => ({
                    ...prev,
                    [santri.id]: { status: 'hadir', catatan: prev[santri.id]?.catatan || '' }
                }));
            }
            addToast('success', `${santri?.nama || 'Santri'} tercatat hadir`);
            setRfidUid('');
        } catch (err: any) {
            playBeep(false);
            if (err?.response?.status === 404) {
                setUnregisteredUid(uid);
                if (!pairSantriId && santriList.length > 0) setPairSantriId(santriList[0].id);
            }
            addToast('error', err?.response?.data?.message || 'Gagal membaca kartu RFID');
            setRfidUid('');
        } finally {
            setRfidScanning(false);
            setTimeout(() => rfidInputRef.current?.focus(), 60);
        }
    };

    const handlePairAndTap = async () => {
        if (!unregisteredUid || !pairSantriId) return;
        setPairing(true);
        try {
            await absensiService.pairRfid(pairSantriId, unregisteredUid);
            addToast('success', 'Kartu RFID berhasil dipasangkan');
            const uid = unregisteredUid;
            setUnregisteredUid(null);
            await fetchSantriInKelas();
            const res = await absensiService.rfidTap({
                rfid_uid: uid,
                kelas_id: kelasId,
                sesi_id: sesiId,
                tanggal,
                status: 'hadir'
            });
            const santri = res?.data?.santri;
            const nowStr = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
            playBeep(true);
            setLastTapped({ santri, time: nowStr });
            setRfidLogs(prev => [{ santri, time: nowStr }, ...prev.slice(0, 29)]);
        } catch (err: any) {
            addToast('error', err?.response?.data?.message || 'Gagal memasangkan kartu RFID');
        } finally {
            setPairing(false);
            setTimeout(() => rfidInputRef.current?.focus(), 60);
        }
    };

    const handleSave = async () => {
        const recordsArr = Object.entries(records).map(([santri_id, r]) => ({
            santri_id: parseInt(santri_id), ...r,
        }));
        if (recordsArr.length === 0) { addToast('error', 'Tidak ada santri di kelas ini'); return; }

        setSaving(true);
        try {
            await absensiService.create({ tanggal, sesi_id: sesiId, kelas_id: kelasId, records: recordsArr });
            addToast('success', `Absensi berhasil disimpan`);
        } catch (err: any) { addToast('error', err.response?.data?.message || 'Gagal menyimpan absensi'); }
        finally { setSaving(false); }
    };

    const setAll = (status: AbsenStatus) => {
        const newRecords: typeof records = {};
        santriList.forEach(s => { newRecords[s.id] = { status, catatan: '' }; });
        setRecords(newRecords);
    };

    return (
        <div className="page-content">
            <ToastContainer toasts={toasts} removeToast={removeToast} />
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => navigate(-1)} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '8px 14px', minHeight: 40, borderRadius: 12, background: 'var(--surface)', border: '1px solid var(--border)', fontSize: 13, fontWeight: 700 }}>
                    <ArrowLeft size={15} /> Kembali
                </button>

                {/* Segmented Pill Switcher */}
                <div style={{
                    display: 'inline-flex',
                    padding: 4,
                    borderRadius: 14,
                    background: 'var(--surface-hover)',
                    border: '1px solid var(--border)'
                }}>
                    {canInput && (
                        <>
                            <button
                                type="button"
                                onClick={() => setTab('input')}
                                style={{
                                    padding: '8px 14px',
                                    minHeight: 38,
                                    borderRadius: 10,
                                    fontSize: 13.5,
                                    fontWeight: 700,
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 7,
                                    background: tab === 'input' ? 'var(--primary)' : 'transparent',
                                    color: tab === 'input' ? 'var(--ivory)' : 'var(--text-secondary)',
                                    transition: 'var(--transition)'
                                }}
                            >
                                <ClipboardList size={16} /> Input
                            </button>
                            <button
                                type="button"
                                onClick={() => setTab('rfid')}
                                style={{
                                    padding: '8px 14px',
                                    minHeight: 38,
                                    borderRadius: 10,
                                    fontSize: 13.5,
                                    fontWeight: 700,
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 7,
                                    background: tab === 'rfid' ? 'var(--primary)' : 'transparent',
                                    color: tab === 'rfid' ? 'var(--ivory)' : 'var(--text-secondary)',
                                    transition: 'var(--transition)'
                                }}
                            >
                                <Wifi size={16} /> Scan RFID
                            </button>
                        </>
                    )}
                    <button
                        type="button"
                        onClick={() => setTab('rekap')}
                        style={{
                            padding: '8px 16px',
                            minHeight: 38,
                            borderRadius: 10,
                            fontSize: 13.5,
                            fontWeight: 700,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 7,
                            background: tab === 'rekap' ? 'var(--primary)' : 'transparent',
                            color: tab === 'rekap' ? 'var(--ivory)' : 'var(--text-secondary)',
                            transition: 'var(--transition)'
                        }}
                    >
                        <BarChart3 size={16} /> Rekapitulasi
                    </button>
                </div>
            </div>

            <div className="premium-header" style={{ marginBottom: 20 }}>
                <div className="premium-header-content">
                    <div className="premium-header-icon-box">
                        <ClipboardList size={26} />
                    </div>
                    <div className="premium-header-text">
                        <h1 className="premium-header-title">
                            Absensi Santri{searchParams.get('kelas_id') && kelasList.find(k => k.id === kelasId)?.nama_kelas ? ` · ${kelasList.find(k => k.id === kelasId).nama_kelas}` : ''}
                        </h1>
                        <p className="premium-header-subtitle">Catat kehadiran per sesi dan pantau rekapitulasi bulanan.</p>
                    </div>
                </div>
            </div>

            <div className="card" style={{ padding: '16px 20px', marginBottom: 24 }}>
                <div className="auto-grid" style={{ gap: 16 }}>
                    {!searchParams.get('kelas_id') && (
                        <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label" style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                                <Landmark size={14} style={{ color: 'var(--primary)' }} /> Pilih Kelas
                            </label>
                            <select className="form-input" style={{ background: '#f8fafc' }} value={kelasId} onChange={e => setKelasId(parseInt(e.target.value))}>
                                {kelasList.map(k => <option key={k.id} value={k.id}>{k.nama_kelas}</option>)}
                            </select>
                        </div>
                    )}
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label" style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                            <Clock size={14} style={{ color: 'var(--primary)' }} /> Pilih Sesi
                        </label>
                        <select className="form-input" style={{ background: '#f8fafc' }} value={sesiId} onChange={e => setSesiId(parseInt(e.target.value))}>
                            {sesiList.map(s => <option key={s.id} value={s.id}>{s.nama_sesi} ({s.jam_mulai} - {s.jam_selesai})</option>)}
                        </select>
                    </div>
                    {(tab === 'input' || tab === 'rfid') ? (
                        <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label" style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                                <CalendarDays size={14} style={{ color: 'var(--primary)' }} /> Tanggal
                            </label>
                            <input type="date" className="form-input" style={{ background: '#f8fafc' }} value={tanggal} onChange={e => setTanggal(e.target.value)} />
                        </div>
                    ) : (
                        <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label" style={{ fontWeight: 600 }}>Bulan</label>
                            <input type="month" className="form-input" style={{ background: '#f8fafc' }} value={bulan} onChange={e => setBulan(e.target.value)} />
                        </div>
                    )}
                </div>
            </div>

            {tab === 'rfid' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div className="card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <div style={{
                                width: 42, height: 42, borderRadius: 12,
                                background: 'var(--primary-glow)', color: 'var(--primary)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center'
                            }}>
                                <Wifi size={20} />
                            </div>
                            <div>
                                <div style={{ fontWeight: 800, fontSize: 16, color: 'var(--text-primary)' }}>Mode Tap Kartu RFID</div>
                                <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                                    Arahkan kursor ke kolom di bawah lalu tap kartu RFID (otomatis simpan sebagai Hadir).
                                </div>
                            </div>
                        </div>

                        <form onSubmit={handleRfidSubmit} style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                            <input
                                ref={rfidInputRef}
                                type="text"
                                className="form-input"
                                placeholder="Tap kartu RFID atau ketik UID lalu tekan Enter..."
                                value={rfidUid}
                                onChange={e => setRfidUid(e.target.value)}
                                disabled={rfidScanning}
                                autoFocus
                                style={{ flex: '1 1 240px', minHeight: 46, fontSize: 15, fontWeight: 700, letterSpacing: '0.03em' }}
                            />
                            <button type="submit" className="btn btn-primary" disabled={rfidScanning || !rfidUid.trim()} style={{ minHeight: 46, padding: '0 20px' }}>
                                <Check size={16} /> {rfidScanning ? 'Memproses...' : 'Catat Hadir'}
                            </button>
                        </form>

                        {unregisteredUid && (
                            <div style={{
                                padding: '14px',
                                borderRadius: 12,
                                background: 'var(--surface-hover)',
                                border: '1px solid var(--border)',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: 10
                            }}>
                                <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--danger, #dc2626)' }}>
                                    Kartu RFID "{unregisteredUid}" belum terdaftar. Pasangkan ke santri:
                                </div>
                                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                                    <select
                                        className="form-input"
                                        style={{ flex: '1 1 220px', minHeight: 42 }}
                                        value={pairSantriId}
                                        onChange={e => setPairSantriId(Number(e.target.value))}
                                    >
                                        {santriList.map(s => (
                                            <option key={s.id} value={s.id}>{s.nama}</option>
                                        ))}
                                    </select>
                                    <button
                                        type="button"
                                        className="btn btn-primary btn-sm"
                                        disabled={pairing || !pairSantriId}
                                        onClick={handlePairAndTap}
                                        style={{ minHeight: 42, padding: '0 14px' }}
                                    >
                                        <Link2 size={15} /> {pairing ? 'Menyimpan...' : 'Pasangkan & Absenkan'}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    {lastTapped && (
                        <div className="card" style={{
                            padding: '16px',
                            border: '1.5px solid var(--primary)',
                            background: 'var(--primary-glow)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 14,
                            flexWrap: 'wrap'
                        }}>
                            <SantriAvatar santri={lastTapped.santri} width={76} height={96} size={76} borderRadius={14} objectFit="contain" objectPosition="center" />
                            <div style={{ minWidth: 0, flex: 1 }}>
                                <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--primary)' }}>BERHASIL TAP · {lastTapped.time}</div>
                                <div style={{ fontSize: 17, fontWeight: 800, color: 'var(--text-primary)' }}>{lastTapped.santri?.nama}</div>
                                <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                                    {[lastTapped.santri?.desa, lastTapped.santri?.daerah].filter(Boolean).join(', ') || '-'}
                                </div>
                            </div>
                            <Badge variant="success">HADIR</Badge>
                        </div>
                    )}

                    {rfidLogs.length > 0 && (
                        <div className="card" style={{ padding: '16px' }}>
                            <div style={{ fontSize: 13.5, fontWeight: 800, marginBottom: 12, color: 'var(--text-primary)' }}>
                                Riwayat Tap Sesi Ini ({rfidLogs.length})
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                {rfidLogs.map((item, idx) => (
                                    <div key={`${item.santri?.id}-${idx}`} style={{
                                        padding: '10px 12px',
                                        borderRadius: 10,
                                        background: 'var(--surface-hover)',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',
                                        gap: 10
                                    }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                                            <SantriAvatar santri={item.santri} size={36} borderRadius={10} />
                                            <div style={{ minWidth: 0 }}>
                                                <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)' }}>{item.santri?.nama}</div>
                                                <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{item.time}</div>
                                            </div>
                                        </div>
                                        <Badge variant="success">HADIR</Badge>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            ) : tab === 'input' ? (
                <>
                    <div className="card" style={{ padding: '16px 18px', marginBottom: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-secondary)' }}>Set Semua:</span>
                                {([
                                    { code: 'H', status: 'hadir' as AbsenStatus, label: 'Hadir' },
                                    { code: 'I', status: 'izin' as AbsenStatus, label: 'Izin' },
                                    { code: 'S', status: 'sakit' as AbsenStatus, label: 'Sakit' },
                                    { code: 'A', status: 'alfa' as AbsenStatus, label: 'Alfa' },
                                ]).map(item => (
                                    <button
                                        key={item.code}
                                        type="button"
                                        className="btn btn-secondary btn-sm"
                                        title={`Set semua ${item.label}`}
                                        onClick={() => setAll(item.status)}
                                        style={{ minHeight: 36, minWidth: 40, padding: '6px 12px', fontWeight: 800 }}
                                    >
                                        {item.code}
                                    </button>
                                ))}
                            </div>
                            <button type="button" className="btn btn-primary" onClick={handleSave} disabled={saving || santriList.length === 0}>
                                <Check size={16} /> {saving ? 'Menyimpan...' : 'Simpan Absensi'}
                            </button>
                        </div>

                        {santriList.length > 0 && (() => {
                            const vals = Object.values(records);
                            const h = vals.filter(v => v.status === 'hadir' && v.code !== 'HT').length;
                            const ht = vals.filter(v => v.code === 'HT').length;
                            const iz = vals.filter(v => v.status === 'izin').length;
                            const sk = vals.filter(v => v.status === 'sakit').length;
                            const al = vals.filter(v => v.status === 'alfa').length;
                            return (
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', paddingTop: 12, borderTop: '1px solid var(--border-light)' }}>
                                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', fontSize: 12, fontWeight: 700 }}>
                                        <span style={{ padding: '4px 10px', borderRadius: 999, background: '#dcfce7', color: '#166534' }}>H: {h}</span>
                                        {ht > 0 && <span style={{ padding: '4px 10px', borderRadius: 999, background: '#ccfbf1', color: '#115e59' }}>HT: {ht}</span>}
                                        <span style={{ padding: '4px 10px', borderRadius: 999, background: '#fef3c7', color: '#92400e' }}>I: {iz}</span>
                                        <span style={{ padding: '4px 10px', borderRadius: 999, background: '#dbeafe', color: '#1e40af' }}>S: {sk}</span>
                                        <span style={{ padding: '4px 10px', borderRadius: 999, background: '#fee2e2', color: '#991b1b' }}>A: {al}</span>
                                    </div>
                                    <div style={{ position: 'relative', flex: '1 1 200px', maxWidth: 300 }}>
                                        <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                                        <input
                                            type="search"
                                            className="form-input"
                                            placeholder="Cari santri..."
                                            value={santriSearch}
                                            onChange={e => setSantriSearch(e.target.value)}
                                            style={{ paddingLeft: 36, paddingTop: 8, paddingBottom: 8, fontSize: 13.5, background: 'var(--surface-hover)' }}
                                        />
                                    </div>
                                </div>
                            );
                        })()}
                    </div>

                    {loading ? (
                        <div className="card" style={{ textAlign: 'center', padding: 40 }}><LoadingSpinner /></div>
                    ) : santriList.length === 0 ? (
                        <div className="card" style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Tidak ada santri di kelas ini.</div>
                    ) : (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 340px), 1fr))', gap: 14, marginBottom: 32 }}>
                            {santriList
                                .filter(s => !santriSearch.trim() || (s.nama || '').toLowerCase().includes(santriSearch.toLowerCase()))
                                .map((s, i) => {
                                    const currentStatus = records[s.id]?.status || 'hadir';
                                    const currentNote = records[s.id]?.catatan || '';
                                    const activeCode: 'H' | 'HT' | 'I' | 'S' | 'A' =
                                        records[s.id]?.code ||
                                        (currentStatus === 'izin' ? 'I' : currentStatus === 'sakit' ? 'S' : currentStatus === 'alfa' ? 'A' : 'H');
                                    const showNote = !!openNotes[s.id] || !!currentNote;
                                    const btnOptions: Array<{ code: 'H' | 'HT' | 'I' | 'S' | 'A'; status: AbsenStatus; title: string; bg: string }> = [
                                        { code: 'H', status: 'hadir', title: 'Hadir', bg: '#059669' },
                                        { code: 'HT', status: 'hadir', title: 'Hadir Terlambat', bg: '#0d9488' },
                                        { code: 'I', status: 'izin', title: 'Izin', bg: '#d97706' },
                                        { code: 'S', status: 'sakit', title: 'Sakit', bg: '#2563eb' },
                                        { code: 'A', status: 'alfa', title: 'Alfa', bg: '#dc2626' },
                                    ];

                                    return (
                                        <div key={s.id} className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
                                            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: 1 }}>
                                                    <SantriAvatar santri={s} width={68} height={86} size={68} borderRadius={12} objectFit="contain" objectPosition="center" />
                                                    <div style={{ minWidth: 0, flex: 1 }}>
                                                        <div style={{ fontWeight: 800, fontSize: 15, color: 'var(--text-primary)', lineHeight: 1.3, wordBreak: 'break-word' }}>
                                                            {i + 1}. {s.nama}
                                                        </div>
                                                        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>
                                                            {[s.desa !== '-' ? s.desa : '', s.daerah !== '-' ? s.daerah : ''].filter(Boolean).join(', ') || '-'}
                                                        </div>
                                                        {(s as any).rfid_uid && (
                                                            <div style={{ fontSize: 11, color: 'var(--primary)', fontWeight: 700, marginTop: 3 }}>
                                                                RFID: {(s as any).rfid_uid}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => setOpenNotes(prev => ({ ...prev, [s.id]: !showNote }))}
                                                    title="Catatan"
                                                    aria-label={`Catatan untuk ${s.nama}`}
                                                    style={{
                                                        width: 36, height: 36, borderRadius: 10, flexShrink: 0,
                                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                        background: showNote ? 'var(--primary-glow)' : 'var(--surface-hover)',
                                                        color: showNote ? 'var(--primary)' : 'var(--text-muted)',
                                                        border: '1px solid var(--border-light)'
                                                    }}
                                                >
                                                    <MessageSquare size={15} />
                                                </button>
                                            </div>

                                            {/* Compact 5-pill H, HT, I, S, A */}
                                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 6 }}>
                                                {btnOptions.map(opt => {
                                                    const isSelected = activeCode === opt.code;
                                                    return (
                                                        <button
                                                            key={opt.code}
                                                            type="button"
                                                            title={opt.title}
                                                            onClick={() => setRecords(prev => ({
                                                                ...prev,
                                                                [s.id]: {
                                                                    status: opt.status,
                                                                    code: opt.code,
                                                                    catatan: opt.code === 'HT' ? 'Terlambat' : (prev[s.id]?.catatan === 'Terlambat' ? '' : prev[s.id]?.catatan || '')
                                                                }
                                                            }))}
                                                            style={{
                                                                minHeight: 40,
                                                                borderRadius: 10,
                                                                fontSize: 13,
                                                                fontWeight: 800,
                                                                background: isSelected ? opt.bg : 'var(--surface-hover)',
                                                                color: isSelected ? '#fdfefd' : 'var(--text-secondary)',
                                                                border: `1px solid ${isSelected ? opt.bg : 'var(--border)'}`,
                                                                transition: 'background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease',
                                                                cursor: 'pointer'
                                                            }}
                                                        >
                                                            {opt.code}
                                                        </button>
                                                    );
                                                })}
                                            </div>

                                            {showNote && (
                                                <input
                                                    className="form-input"
                                                    style={{ fontSize: 13.5, padding: '8px 12px', background: 'var(--surface-hover)', width: '100%' }}
                                                    placeholder="Catatan (opsional)..."
                                                    value={currentNote}
                                                    onChange={e => setRecords(p => ({ ...p, [s.id]: { ...p[s.id], catatan: e.target.value } }))}
                                                />
                                            )}
                                        </div>
                                    );
                                })}
                        </div>
                    )}
                </>
            ) : (
                rekapLoading ? (
                    <div className="card" style={{ textAlign: 'center', padding: 40 }}><LoadingSpinner /></div>
                ) : rekap.length === 0 ? (
                    <div className="card" style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Data rekap belum tersedia untuk bulan ini.</div>
                ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))', gap: 14 }}>
                        {rekap.map(r => {
                            const pct = r.total > 0 ? Math.round((r.hadir / r.total) * 100) : 0;
                            return (
                                <div key={r.id} className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                                        <span style={{ fontWeight: 700, fontSize: 15, color: 'var(--text-primary)', lineHeight: 1.3 }}>{r.nama}</span>
                                        <span style={{ fontSize: 14, fontWeight: 800, color: 'var(--primary)', flexShrink: 0 }}>{pct}%</span>
                                    </div>
                                    <div style={{ width: '100%', height: 8, background: 'var(--border-light)', borderRadius: 999, overflow: 'hidden' }}>
                                        <div style={{ width: `${pct}%`, height: '100%', background: 'linear-gradient(90deg, var(--primary) 0%, var(--primary-light) 100%)', borderRadius: 999 }} />
                                    </div>
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 6, textAlign: 'center', fontSize: 12 }}>
                                        <div style={{ padding: '6px 4px', borderRadius: 8, background: '#dcfce7', color: '#166534', fontWeight: 700 }}>H: {r.hadir}</div>
                                        <div style={{ padding: '6px 4px', borderRadius: 8, background: '#fef3c7', color: '#92400e', fontWeight: 700 }}>I: {r.izin}</div>
                                        <div style={{ padding: '6px 4px', borderRadius: 8, background: '#dbeafe', color: '#1e40af', fontWeight: 700 }}>S: {r.sakit}</div>
                                        <div style={{ padding: '6px 4px', borderRadius: 8, background: '#fee2e2', color: '#991b1b', fontWeight: 700 }}>A: {r.alfa}</div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )
            )}

        </div>
    );
}
