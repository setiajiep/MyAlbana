import { useCallback, useEffect, useRef, useState } from 'react';
import { getErrorMessage } from '../../utils/error';
import { absensiService } from '../../services/services';
import { kelasService } from '../../services/kelasService';
import { sesiService } from '../../services/sesiService';
import { useAuth } from '../../contexts/AuthContext';
import { canManageAbsensi, hasAdminAccess, isFullAdmin } from '../../utils/permissions';
import { useToast } from '../../hooks/useToast';
import { ToastContainer } from '../../components/ui/Toast';
import { Badge } from '../../components/ui/Badge';
import { SantriAvatar } from '../../components/ui/SantriAvatar';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { ClipboardList, Clock, CalendarDays, Landmark, ArrowLeft, BarChart3, Check, Search, MessageSquare, Wifi, Link2, LayoutGrid, ListChecks, AlertTriangle, Table2, Lock, FileEdit, Trash2, CheckCircle2, XCircle, ShieldCheck, KeyRound, Copy, Smartphone, ChevronLeft, ChevronRight } from 'lucide-react';
import { RekapHarianView } from '../../components/absensi/RekapHarianView';
import type { Santri, RekapAbsensi, RekapHarianResponse } from '../../types/models';
import { useNavigate, useSearchParams } from 'react-router-dom';

type AbsenStatus = 'hadir' | 'izin' | 'sakit' | 'alfa' | 'cuti';

interface HeatmapSesiCol {
    id: number;
    nama_sesi: string;
    jam_mulai: string;
    jam_selesai: string;
}

interface HeatmapRow {
    id: number;
    nama: string;
    hadir: number;
    izin: number;
    sakit: number;
    alfa: number;
    cuti?: number;
    total: number;
    pct: number;
    by_sesi: Record<number, { hadir: number; total: number; pct: number | null }>;
}

const NEXT_STATUS: Record<AbsenStatus, AbsenStatus> = {
    hadir: 'izin',
    izin: 'sakit',
    sakit: 'alfa',
    alfa: 'cuti',
    cuti: 'hadir',
};

const STATUS_META: Record<AbsenStatus, { code: string; label: string; bg: string; fg: string }> = {
    hadir: { code: 'H', label: 'Hadir', bg: '#dcfce7', fg: '#166534' },
    izin: { code: 'I', label: 'Izin', bg: '#fef3c7', fg: '#92400e' },
    sakit: { code: 'S', label: 'Sakit', bg: '#dbeafe', fg: '#1e40af' },
    alfa: { code: 'A', label: 'Alfa', bg: '#fee2e2', fg: '#991b1b' },
    cuti: { code: 'C', label: 'Cuti', bg: '#ede9fe', fg: '#5b21b6' },
};

interface KelasOption {
    id: number;
    nama_kelas: string;
    gedung?: string;
}

interface SesiOption {
    id: number;
    nama_sesi: string;
    jam_mulai: string;
    jam_selesai: string;
    aktif?: number;
    jadwal_tipe?: string;
    jadwal_nilai?: string;
}

interface SantriWithRfid extends Santri {
    rfid_uid?: string | null;
    kode_akses?: string | null;
}

interface IzinRecord {
    id: number;
    santri_id: number;
    santri_nama?: string;
    jenis: 'izin' | 'cuti';
    tanggal_mulai: string;
    tanggal_selesai: string;
    keterangan?: string;
}

interface KoreksiRecord {
    id: number;
    santri_id: number;
    santri_nama?: string;
    nama_kelas?: string;
    nama_sesi?: string;
    tanggal: string;
    status_lama: AbsenStatus;
    status_baru: AbsenStatus;
    alasan?: string;
    status_approval: string;
}

interface ScopeRecord {
    id: number;
    user_id: number;
    user_nama?: string;
    user_role?: string;
    scope_type: 'pj_absen' | 'wali_gedung';
    kelas_id?: number | null;
    nama_kelas?: string | null;
    gedung?: string | null;
    sesi_id?: number | null;
    nama_sesi?: string | null;
}

interface StaffOption {
    id: number;
    name: string;
    role: string;
}

interface KodeOrtuRecord {
    id: number;
    nama: string;
    wali?: string | null;
    kode_akses?: string | null;
    daerah?: string;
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

interface WindowWithNfcAndAudio extends Window {
    webkitAudioContext?: typeof AudioContext;
    NDEFReader?: new () => NDEFReaderLike;
}

function getWibToday(): string {
    return new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().split('T')[0];
}

function shiftIsoDate(iso: string, deltaDays: number): string {
    const dt = new Date(`${iso}T00:00:00`);
    if (Number.isNaN(dt.getTime())) return iso;
    dt.setDate(dt.getDate() + deltaDays);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function isSesiScheduledOnDate(sesi: Pick<SesiOption, 'jadwal_tipe' | 'jadwal_nilai'> | { jadwal_tipe?: string | null; jadwal_nilai?: string | null } | null | undefined, isoDate: string): boolean {
    const tipe = sesi?.jadwal_tipe || 'harian';
    const raw = String(sesi?.jadwal_nilai || '').trim();
    if (tipe === 'harian' || !raw) return true;
    const parts = raw.split(',').map(x => x.trim()).filter(Boolean);
    if (tipe === 'mingguan') {
        const dow = String(new Date(`${isoDate}T00:00:00`).getDay());
        return parts.includes(dow);
    }
    if (tipe === 'tanggal') {
        const dayNum = String(Number(isoDate.split('-')[2]));
        return parts.map(p => String(Number(p))).includes(dayNum);
    }
    if (tipe === 'khusus') {
        return parts.includes(isoDate);
    }
    return true;
}

export function AbsensiPage() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const [tab, setTab] = useState<'input' | 'rfid' | 'rekap' | 'kelola'>(user?.role === 'santri' ? 'rekap' : 'input');
    const { toasts, addToast, removeToast } = useToast();

    // Data lists
    const [kelasList, setKelasList] = useState<KelasOption[]>([]);
    const [sesiList, setSesiList] = useState<SesiOption[]>([]);

    // Input state
    const [santriList, setSantriList] = useState<SantriWithRfid[]>([]);
    const [loading, setLoading] = useState(false);
    const [tanggal, setTanggal] = useState(searchParams.get('tanggal') || new Date().toISOString().split('T')[0]);
    const [sesiId, setSesiId] = useState<number>(0);
    const [kelasId, setKelasId] = useState<number>(parseInt(searchParams.get('kelas_id') || '0'));
    const [records, setRecords] = useState<Record<number, { status: AbsenStatus; catatan: string }>>({});
    const [saving, setSaving] = useState(false);
    const [santriSearch, setSantriSearch] = useState('');
    const [openNotes, setOpenNotes] = useState<Record<number, boolean>>({});
    const [inputMode, setInputMode] = useState<'kartu' | 'tap'>('kartu');

    // Rekap state
    const [rekap, setRekap] = useState<RekapAbsensi[]>([]);
    const [rekapHarian, setRekapHarian] = useState<RekapHarianResponse | null>(null);
    const [rekapTanggal, setRekapTanggal] = useState(searchParams.get('tanggal') || getWibToday());
    const [bulan, setBulan] = useState(new Date().toISOString().substring(0, 7));
    const [rekapLoading, setRekapLoading] = useState(false);
    const [rekapView, setRekapView] = useState<'harian' | 'kartu' | 'heatmap' | 'atensi'>('harian');
    const [rekapRange, setRekapRange] = useState<'bulan' | '7d' | '30d'>('bulan');
    const [atensiThreshold, setAtensiThreshold] = useState<number>(70);
    const [heatmapSesi, setHeatmapSesi] = useState<HeatmapSesiCol[]>([]);
    const [heatmapRows, setHeatmapRows] = useState<HeatmapRow[]>([]);
    const [rekapSearch, setRekapSearch] = useState('');

    // Izin terjadwal & Koreksi state
    const [activeIzinMap, setActiveIzinMap] = useState<Record<number, { jenis: 'izin' | 'cuti'; keterangan: string }>>({});
    const [izinList, setIzinList] = useState<IzinRecord[]>([]);
    const [koreksiList, setKoreksiList] = useState<KoreksiRecord[]>([]);
    const [kelolaLoading, setKelolaLoading] = useState(false);
    const [izinForm, setIzinForm] = useState({ santri_id: 0, jenis: 'izin' as 'izin' | 'cuti', tanggal_mulai: new Date().toISOString().split('T')[0], tanggal_selesai: new Date().toISOString().split('T')[0], keterangan: '' });
    const [koreksiForm, setKoreksiForm] = useState({ santri_id: 0, status_lama: 'alfa' as AbsenStatus, status_baru: 'sakit' as AbsenStatus, alasan: '' });

    // Scope PJ/Wali Gedung & Kode Akses Orang Tua
    const [myScopes, setMyScopes] = useState<ScopeRecord[]>([]);
    const [allScopes, setAllScopes] = useState<ScopeRecord[]>([]);
    const [staffList, setStaffList] = useState<StaffOption[]>([]);
    const [scopeForm, setScopeForm] = useState({ user_id: 0, scope_type: 'pj_absen' as 'pj_absen' | 'wali_gedung', kelas_id: '', gedung: '', sesi_id: '' });
    const [kodeOrtuList, setKodeOrtuList] = useState<KodeOrtuRecord[]>([]);
    const [generatingKode, setGeneratingKode] = useState(false);

    // RFID state
    const rfidInputRef = useRef<HTMLInputElement | null>(null);
    const [rfidUid, setRfidUid] = useState('');
    const [rfidScanning, setRfidScanning] = useState(false);
    const [lastTapped, setLastTapped] = useState<{ santri: SantriWithRfid; time: string; alreadyRecorded?: boolean } | null>(null);
    const [showTappedFullscreen, setShowTappedFullscreen] = useState(false);
    const [rfidLogs, setRfidLogs] = useState<Array<{ santri: SantriWithRfid; time: string }>>([]);
    const [unregisteredUid, setUnregisteredUid] = useState<string | null>(null);
    const [pairSantriId, setPairSantriId] = useState<number>(0);
    const [pairing, setPairing] = useState(false);
    const [rfidSubMode, setRfidSubMode] = useState<'scan' | 'setting'>('scan');
    const [settingSantriId, setSettingSantriId] = useState<number>(0);
    const [settingRfidUid, setSettingRfidUid] = useState('');
    const [settingSaving, setSettingSaving] = useState(false);
    const settingInputRef = useRef<HTMLInputElement | null>(null);
    const webNfcSupported = typeof window !== 'undefined' && 'NDEFReader' in window;
    const [nfcListening, setNfcListening] = useState(false);
    const nfcListeningRef = useRef(false);
    const nfcAbortRef = useRef<AbortController | null>(null);
    const onNfcUidRef = useRef<(uid: string) => void>(() => { });

    const focusRfidInputIfDesktop = (ref: React.RefObject<HTMLInputElement | null>, delay = 60) => {
        if (nfcListeningRef.current) return;
        const isDesktop = typeof window === 'undefined' || !window.matchMedia || window.matchMedia('(pointer: fine)').matches;
        if (!isDesktop) return;
        setTimeout(() => ref.current?.focus(), delay);
    };

    const formatNfcSerial = (serialNumber: string): string => {
        const clean = String(serialNumber || '').trim().toLowerCase();
        const bytes = clean.split(/[:\-\s]+/).filter(Boolean);
        if (bytes.length === 4 && bytes.every(b => /^[0-9a-f]{2}$/.test(b))) {
            const num = parseInt([...bytes].reverse().join(''), 16);
            return String(num).padStart(10, '0');
        }
        return clean;
    };

    const stopNfcScan = () => {
        if (nfcAbortRef.current) {
            nfcAbortRef.current.abort();
            nfcAbortRef.current = null;
        }
        nfcListeningRef.current = false;
        setNfcListening(false);
    };

    const playBeep = (ok = true) => {
        try {
            const Ctx = window.AudioContext || (window as WindowWithNfcAndAudio).webkitAudioContext;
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
        } catch { /* audio playback optional */ }
    };




    const canInput = canManageAbsensi(user);
    const canApproveKoreksi = hasAdminAccess(user, 'absensi');
    const isAdminFull = isFullAdmin(user);

    useEffect(() => {
        const fetchMeta = async () => {
            try {
                const [kRes, sRes, scRes] = await Promise.all([
                    kelasService.getAll(),
                    sesiService.getAll(),
                    canInput ? absensiService.getMyScopes().catch(() => []) : Promise.resolve([])
                ]);
                const scopes = scRes || [];
                setMyScopes(scopes);

                let availableKelas: KelasOption[] = kRes.data;
                if (user?.role === 'guru' && scopes.length > 0) {
                    const hasAll = scopes.some((sc: ScopeRecord) => !sc.kelas_id && !sc.gedung);
                    if (!hasAll) {
                        availableKelas = kRes.data.filter((k: KelasOption) =>
                            scopes.some((sc: ScopeRecord) =>
                                (sc.kelas_id && sc.kelas_id === k.id) ||
                                (sc.gedung && k.gedung && sc.gedung.toLowerCase() === k.gedung.toLowerCase())
                            )
                        );
                    }
                }
                setKelasList(availableKelas);
                const activeSesi = sRes.data.filter((s: SesiOption) => s.aktif);
                setSesiList(activeSesi);
                if (activeSesi.length > 0) {
                    const sesiFromUrl = parseInt(searchParams.get('sesi_id') || '0');
                    setSesiId(sesiFromUrl || activeSesi[0].id);
                }
                if (availableKelas.length > 0) {
                    const fromUrl = parseInt(searchParams.get('kelas_id') || '0');
                    setKelasId(fromUrl || availableKelas[0].id);
                }
            } catch { addToast('error', 'Gagal memuat metadata kelas/sesi'); }
        };
        fetchMeta();
    }, [addToast, canInput, searchParams, user?.role]);

    const fetchSantriInKelas = useCallback(async () => {
        if (!kelasId) return;
        setLoading(true);
        try {
            const res = await kelasService.getSantri(kelasId);
            const list: SantriWithRfid[] = res.data || [];
            setSantriList(list);

            const init: Record<number, { status: AbsenStatus; catatan: string }> = {};
            list.forEach((s: SantriWithRfid) => {
                init[s.id] = { status: 'hadir', catatan: '' };
            });
            setRecords(init);
        } catch { addToast('error', 'Gagal memuat santri'); }
        finally { setLoading(false); }
    }, [kelasId, addToast]);



    const fetchRekap = useCallback(async () => {
        setRekapLoading(true);
        try {
            if (rekapView === 'harian') {
                const params: Record<string, string> = { tanggal: rekapTanggal };
                if (kelasId) params.kelas_id = kelasId.toString();
                const daily = await absensiService.getRekapHarian(params);
                setRekapHarian(daily || null);
                return;
            }

            const params: Record<string, string> = {};
            if (rekapRange === 'bulan') {
                params.bulan = bulan;
            } else {
                const days = rekapRange === '7d' ? 6 : 29;
                const end = new Date();
                const start = new Date();
                start.setDate(end.getDate() - days);
                params.start_date = start.toISOString().split('T')[0];
                params.end_date = end.toISOString().split('T')[0];
            }
            if (kelasId) params.kelas_id = kelasId.toString();

            if (canInput && (rekapView === 'heatmap' || rekapView === 'atensi')) {
                const hm = await absensiService.getHeatmap(params);
                setHeatmapSesi(hm?.sesi || []);
                setHeatmapRows(hm?.rows || []);
            } else {
                const data = await absensiService.getRekap({ bulan, ...(kelasId ? { kelas_id: kelasId.toString() } : {}) });
                setRekap(data || []);
            }
        } catch { addToast('error', 'Gagal memuat rekap'); }
        finally { setRekapLoading(false); }
    }, [rekapRange, rekapTanggal, bulan, kelasId, canInput, rekapView, addToast]);

    useEffect(() => { if (canInput && kelasId) fetchSantriInKelas(); }, [canInput, kelasId, fetchSantriInKelas]);
    useEffect(() => {
        if (!canInput || !kelasId || !sesiId || !tanggal || santriList.length === 0) return;
        Promise.all([
            absensiService.getAll({ kelas_id: kelasId, sesi_id: sesiId, tanggal, limit: 200 }),
            canInput ? absensiService.getIzin({ tanggal }) : Promise.resolve([])
        ]).then(([res, izinAktif]) => {
            const existing = res?.data || [];
            const izinMap: Record<number, { jenis: 'izin' | 'cuti'; keterangan: string }> = {};
            (izinAktif || []).forEach((iz: IzinRecord) => {
                izinMap[iz.santri_id] = { jenis: iz.jenis, keterangan: iz.keterangan || '' };
            });
            setActiveIzinMap(izinMap);

            setRecords(prev => {
                const next = { ...prev };
                existing.forEach((a: { santri_id: number; status: AbsenStatus }) => {
                    if (next[a.santri_id]) {
                        next[a.santri_id] = { status: a.status, catatan: next[a.santri_id].catatan || '' };
                    }
                });
                Object.entries(izinMap).forEach(([sidStr, info]) => {
                    const sid = Number(sidStr);
                    if (next[sid]) {
                        next[sid] = { status: info.jenis, catatan: info.keterangan || next[sid].catatan };
                    }
                });
                return next;
            });
        }).catch(() => { });
    }, [canInput, kelasId, sesiId, tanggal, santriList.length]);

    const fetchKelola = useCallback(async () => {
        if (!canInput) return;
        setKelolaLoading(true);
        try {
            const [iz, kor, scData, kodeData] = await Promise.all([
                absensiService.getIzin(),
                absensiService.getKoreksi(),
                isAdminFull ? absensiService.getScopes().catch(() => null) : Promise.resolve(null),
                isAdminFull ? absensiService.getKodeOrtu().catch(() => []) : Promise.resolve([])
            ]);
            setIzinList(iz || []);
            setKoreksiList(kor || []);
            if (scData) {
                setAllScopes(scData.scopes || []);
                setStaffList(scData.staff || []);
                if (scData.staff?.length > 0) {
                    setScopeForm(f => ({ ...f, user_id: f.user_id || scData.staff[0].id }));
                }
            }
            if (kodeData) setKodeOrtuList(kodeData || []);
            if (santriList.length > 0) {
                setIzinForm(f => ({ ...f, santri_id: f.santri_id || santriList[0].id }));
                setKoreksiForm(f => ({ ...f, santri_id: f.santri_id || santriList[0].id }));
            }
        } catch { addToast('error', 'Gagal memuat data izin & koreksi'); }
        finally { setKelolaLoading(false); }
    }, [canInput, isAdminFull, santriList, addToast]);

    const handleAddScope = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!scopeForm.user_id) return;
        try {
            await absensiService.createScope({
                user_id: scopeForm.user_id,
                scope_type: scopeForm.scope_type,
                kelas_id: scopeForm.kelas_id ? Number(scopeForm.kelas_id) : null,
                gedung: scopeForm.gedung.trim() || null,
                sesi_id: scopeForm.sesi_id ? Number(scopeForm.sesi_id) : null,
            });
            addToast('success', 'Penugasan cakupan disimpan');
            setScopeForm(f => ({ ...f, kelas_id: '', gedung: '', sesi_id: '' }));
            fetchKelola();
        } catch (err: unknown) { addToast('error', getErrorMessage(err, 'Gagal menyimpan cakupan')); }
    };

    const handleDeleteScope = async (id: number) => {
        try {
            await absensiService.deleteScope(id);
            addToast('success', 'Cakupan dihapus');
            fetchKelola();
        } catch { addToast('error', 'Gagal menghapus cakupan'); }
    };

    const handleGenerateKodeOrtu = async () => {
        setGeneratingKode(true);
        try {
            const res = await absensiService.generateKodeOrtu();
            setKodeOrtuList(res?.list || []);
            addToast('success', `${res?.generated || 0} kode akses baru dibuat`);
        } catch { addToast('error', 'Gagal membuat kode akses'); }
        finally { setGeneratingKode(false); }
    };

    useEffect(() => { if (tab === 'kelola') fetchKelola(); }, [tab, fetchKelola]);
    useEffect(() => { if (tab === 'rekap') fetchRekap(); }, [tab, fetchRekap]);
    useEffect(() => {
        if (tab === 'rfid') {
            if (rfidSubMode === 'scan') {
                focusRfidInputIfDesktop(rfidInputRef, 80);
            } else {
                if (!settingSantriId && santriList.length > 0) setSettingSantriId(santriList[0].id);
                focusRfidInputIfDesktop(settingInputRef, 80);
            }
        } else {
            stopNfcScan();
        }
    }, [tab, rfidSubMode, santriList, settingSantriId]);

    useEffect(() => {
        if (!showTappedFullscreen || !lastTapped) return;
        const timer = setTimeout(() => {
            setShowTappedFullscreen(false);
            focusRfidInputIfDesktop(rfidInputRef, 60);
        }, 4500);
        return () => clearTimeout(timer);
    }, [showTappedFullscreen, lastTapped]);

    useEffect(() => {
        return () => stopNfcScan();
    }, []);

    const handleSettingPair = async (e: React.FormEvent) => {
        e.preventDefault();
        const uid = settingRfidUid.trim();
        if (!settingSantriId || !uid) return;
        setSettingSaving(true);
        try {
            await absensiService.pairRfid(settingSantriId, uid);
            playBeep(true);
            const targetName = santriList.find(s => s.id === settingSantriId)?.nama || 'Santri';
            addToast('success', `Kartu RFID (${uid}) berhasil dipasangkan ke ${targetName}`);
            setSettingRfidUid('');
            await fetchSantriInKelas();
        } catch (err: unknown) {
            playBeep(false);
            addToast('error', getErrorMessage(err, 'Gagal memasangkan kartu RFID'));
            setSettingRfidUid('');
        } finally {
            setSettingSaving(false);
            focusRfidInputIfDesktop(settingInputRef, 60);
        }
    };

    const lastTapRef = useRef<{ uid: string; at: number } | null>(null);

    const processRfidTap = async (rawUid: string) => {
        const uid = rawUid.trim();
        if (!uid || !kelasId || !sesiId || !tanggal || rfidScanning) return;
        const nowMs = Date.now();
        if (lastTapRef.current && lastTapRef.current.uid === uid && nowMs - lastTapRef.current.at < 2500) {
            setRfidUid('');
            return;
        }
        lastTapRef.current = { uid, at: nowMs };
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
            const nowStr = res?.data?.waktu_absen || new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
            if (res?.data?.already_recorded) {
                playBeep(false);
                setLastTapped({ santri, time: nowStr, alreadyRecorded: true });
                setShowTappedFullscreen(true);
                addToast('warning', res?.message || `${santri?.nama || 'Santri'} sudah tercatat absen pada sesi ini`);
                setRfidUid('');
                return;
            }
            playBeep(true);
            setLastTapped({ santri, time: nowStr, alreadyRecorded: false });
            setShowTappedFullscreen(true);
            setRfidLogs(prev => [{ santri, time: nowStr }, ...prev.slice(0, 29)]);
            if (santri?.id) {
                setRecords(prev => ({
                    ...prev,
                    [santri.id]: { status: 'hadir', catatan: prev[santri.id]?.catatan || '' }
                }));
            }
            addToast('success', `Selamat Datang, ${santri?.nama || 'Santri'}!`);
            setRfidUid('');
        } catch (err: unknown) {
            playBeep(false);
            const axiosErr = err as { response?: { status?: number } };
            if (axiosErr?.response?.status === 404) {
                setUnregisteredUid(uid);
                if (!pairSantriId && santriList.length > 0) setPairSantriId(santriList[0].id);
            }
            addToast('error', getErrorMessage(err, 'Gagal membaca kartu RFID'));
            setRfidUid('');
        } finally {
            setRfidScanning(false);
            focusRfidInputIfDesktop(rfidInputRef, 60);
        }
    };

    const handleRfidSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        await processRfidTap(rfidUid);
    };

    onNfcUidRef.current = (uid: string) => {
        if (rfidSubMode === 'setting') {
            setSettingRfidUid(uid);
            playBeep(true);
            addToast('success', `UID NFC terbaca: ${uid}`);
            return;
        }
        if (!rfidScanning) {
            void processRfidTap(uid);
        }
    };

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
            const NdefCtor = (window as WindowWithNfcAndAudio).NDEFReader;
            if (!NdefCtor) return;
            const ndef = new NdefCtor();
            await ndef.scan({ signal: controller.signal });
            nfcListeningRef.current = true;
            setNfcListening(true);
            rfidInputRef.current?.blur();
            settingInputRef.current?.blur();
            addToast('success', 'NFC Android aktif! Tempelkan kartu di belakang HP.');

            ndef.addEventListener('readingerror', () => {
                playBeep(false);
                addToast('error', 'Gagal membaca chip NFC, coba tempel ulang.');
            }, { signal: controller.signal });

            ndef.addEventListener('reading', (event: NDEFReadingEventLike) => {
                const uid = formatNfcSerial(event?.serialNumber || '');
                if (uid) {
                    onNfcUidRef.current(uid);
                } else {
                    playBeep(false);
                    addToast('error', 'UID kartu NFC tidak terbaca.');
                }
            }, { signal: controller.signal });
        } catch (err: unknown) {
            stopNfcScan();
            const errObj = err as { name?: string };
            if (errObj?.name === 'NotAllowedError') {
                addToast('error', 'Izin NFC ditolak. Aktifkan NFC di HP dan izinkan akses di Chrome.');
            } else if (errObj?.name === 'NotSupportedError') {
                addToast('error', 'Perangkat atau browser ini tidak mendukung Web NFC.');
            } else {
                addToast('error', getErrorMessage(err, 'Gagal mengaktifkan NFC Android'));
            }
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
        } catch (err: unknown) {
            addToast('error', getErrorMessage(err, 'Gagal memasangkan kartu RFID'));
        } finally {
            setPairing(false);
            focusRfidInputIfDesktop(rfidInputRef, 60);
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
        } catch (err: unknown) { addToast('error', getErrorMessage(err, 'Gagal menyimpan absensi')); }
        finally { setSaving(false); }
    };

    const setAll = (status: AbsenStatus) => {
        const newRecords: typeof records = {};
        santriList.forEach(s => {
            const locked = activeIzinMap[s.id];
            newRecords[s.id] = {
                status: locked ? locked.jenis : status,
                catatan: locked ? locked.keterangan : ''
            };
        });
        setRecords(newRecords);
    };

    const handleAddIzin = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!izinForm.santri_id) return;
        try {
            await absensiService.createIzin(izinForm);
            addToast('success', 'Izin/cuti terjadwal ditambahkan');
            setIzinForm(f => ({ ...f, keterangan: '' }));
            fetchKelola();
        } catch (err: unknown) { addToast('error', getErrorMessage(err, 'Gagal menambah izin/cuti')); }
    };

    const handleDeleteIzin = async (id: number) => {
        try {
            await absensiService.deleteIzin(id);
            addToast('success', 'Izin/cuti dihapus');
            fetchKelola();
        } catch { addToast('error', 'Gagal menghapus izin/cuti'); }
    };

    const handleAddKoreksi = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!koreksiForm.santri_id || !kelasId || !sesiId || !koreksiForm.alasan.trim()) {
            addToast('error', 'Lengkapi santri, kelas, sesi, dan alasan koreksi');
            return;
        }
        try {
            await absensiService.createKoreksi({
                ...koreksiForm,
                kelas_id: kelasId,
                sesi_id: sesiId,
                tanggal
            });
            addToast('success', 'Pengajuan koreksi dikirim');
            setKoreksiForm(f => ({ ...f, alasan: '' }));
            fetchKelola();
        } catch (err: unknown) { addToast('error', getErrorMessage(err, 'Gagal mengirim koreksi')); }
    };

    const handleReviewKoreksi = async (id: number, action: 'disetujui' | 'ditolak') => {
        try {
            await absensiService.reviewKoreksi(id, action);
            addToast('success', `Koreksi ${action}`);
            fetchKelola();
        } catch (err: unknown) { addToast('error', getErrorMessage(err, 'Gagal memproses koreksi')); }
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
                    flexWrap: 'wrap',
                    maxWidth: '100%',
                    gap: 4,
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
                    {canInput && (
                        <button
                            type="button"
                            onClick={() => setTab('kelola')}
                            style={{
                                padding: '8px 14px',
                                minHeight: 38,
                                borderRadius: 10,
                                fontSize: 13.5,
                                fontWeight: 700,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 7,
                                background: tab === 'kelola' ? 'var(--primary)' : 'transparent',
                                color: tab === 'kelola' ? 'var(--ivory)' : 'var(--text-secondary)',
                                transition: 'var(--transition)'
                            }}
                        >
                            <FileEdit size={16} /> Izin &amp; Koreksi
                        </button>
                    )}
                </div>
            </div>

            <div className="premium-header" style={{ marginBottom: 20 }}>
                <div className="premium-header-content">
                    <div className="premium-header-icon-box">
                        <ClipboardList size={26} />
                    </div>
                    <div className="premium-header-text">
                        <h1 className="premium-header-title">
                            Absensi Santri{searchParams.get('kelas_id') && kelasList.find(k => k.id === kelasId)?.nama_kelas ? ` · ${kelasList.find(k => k.id === kelasId)?.nama_kelas}` : ''}
                        </h1>
                        <p className="premium-header-subtitle">
                            Catat kehadiran per sesi dan pantau rekapitulasi bulanan.
                            {myScopes.length > 0 && (
                                <span style={{ marginLeft: 8, padding: '2px 8px', borderRadius: 6, background: 'var(--primary-glow)', color: 'var(--primary)', fontWeight: 700, fontSize: 12 }}>
                                    {myScopes.map(sc => sc.scope_type === 'wali_gedung' ? `Wali Gedung ${sc.gedung || ''}` : `PJ Absen ${sc.nama_kelas || ''}`).join(' · ')}
                                </span>
                            )}
                        </p>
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
                            {sesiList.map(s => {
                                const scheduled = (tab === 'input' || tab === 'rfid') ? isSesiScheduledOnDate(s, tanggal) : true;
                                return (
                                    <option key={s.id} value={s.id}>
                                        {s.nama_sesi} ({s.jam_mulai} - {s.jam_selesai}){!scheduled ? ' · Tidak terjadwal' : ''}
                                    </option>
                                );
                            })}
                        </select>
                    </div>
                    {(tab === 'input' || tab === 'rfid') ? (
                        <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label" style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                                <CalendarDays size={14} style={{ color: 'var(--primary)' }} /> Tanggal
                            </label>
                            <input type="date" className="form-input" style={{ background: '#f8fafc' }} value={tanggal} onChange={e => setTanggal(e.target.value)} />
                        </div>
                    ) : tab === 'rekap' && rekapView === 'harian' ? (
                        <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label" style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                                <CalendarDays size={14} style={{ color: 'var(--primary)' }} /> Tanggal rekap
                            </label>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                <button
                                    type="button"
                                    aria-label="Hari sebelumnya"
                                    className="btn btn-secondary btn-sm"
                                    onClick={() => setRekapTanggal(prev => shiftIsoDate(prev, -1))}
                                    style={{ minWidth: 38, minHeight: 38, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                                >
                                    <ChevronLeft size={16} />
                                </button>
                                <input type="date" className="form-input" style={{ background: '#f8fafc', flex: 1 }} value={rekapTanggal} onChange={e => setRekapTanggal(e.target.value)} />
                                <button
                                    type="button"
                                    aria-label="Hari berikutnya"
                                    className="btn btn-secondary btn-sm"
                                    onClick={() => setRekapTanggal(prev => shiftIsoDate(prev, 1))}
                                    style={{ minWidth: 38, minHeight: 38, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                                >
                                    <ChevronRight size={16} />
                                </button>
                            </div>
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
                    <div className="card" style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 16 }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                <div style={{
                                    width: 42, height: 42, borderRadius: 12,
                                    background: 'var(--primary-glow)', color: 'var(--primary)',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center'
                                }}>
                                    <Wifi size={20} />
                                </div>
                                <div>
                                    <div style={{ fontWeight: 800, fontSize: 16, color: 'var(--text-primary)' }}>
                                        {rfidSubMode === 'scan' ? 'Absensi Tap Kartu RFID' : 'Setting Kartu RFID Santri'}
                                    </div>
                                    <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                                        {rfidSubMode === 'scan'
                                            ? 'Tempelkan kartu RFID untuk mencatat waktu absen secara otomatis.'
                                            : 'Pilih santri lalu tempelkan kartu RFID untuk mendaftarkan UID kartu.'}
                                    </div>
                                </div>
                            </div>

                            {/* Sub-mode Toggle */}
                            <div style={{
                                display: 'inline-flex',
                                padding: 4,
                                borderRadius: 12,
                                background: 'var(--surface-hover)',
                                border: '1px solid var(--border)'
                            }}>
                                <button
                                    type="button"
                                    onClick={() => setRfidSubMode('scan')}
                                    style={{
                                        padding: '7px 14px',
                                        borderRadius: 9,
                                        fontSize: 12.5,
                                        fontWeight: 700,
                                        background: rfidSubMode === 'scan' ? 'var(--primary)' : 'transparent',
                                        color: rfidSubMode === 'scan' ? 'var(--ivory)' : 'var(--text-secondary)',
                                        cursor: 'pointer'
                                    }}
                                >
                                    Tap Absen
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setRfidSubMode('setting')}
                                    style={{
                                        padding: '7px 14px',
                                        borderRadius: 9,
                                        fontSize: 12.5,
                                        fontWeight: 700,
                                        background: rfidSubMode === 'setting' ? 'var(--primary)' : 'transparent',
                                        color: rfidSubMode === 'setting' ? 'var(--ivory)' : 'var(--text-secondary)',
                                        cursor: 'pointer'
                                    }}
                                >
                                    Setting Kartu
                                </button>
                            </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                                <button
                                    type="button"
                                    onClick={toggleNfcScan}
                                    className={nfcListening ? 'btn btn-primary btn-sm' : 'btn btn-outline btn-sm'}
                                    style={{
                                        minHeight: 44,
                                        padding: '0 14px',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: 8,
                                        borderColor: nfcListening ? 'var(--primary)' : 'var(--border)'
                                    }}
                                >
                                    <Smartphone size={16} />
                                    {nfcListening ? 'NFC Android Aktif (Ketuk untuk Matikan)' : 'Aktifkan Scan NFC HP (Android)'}
                                </button>
                                {!webNfcSupported && (
                                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                                        *Gunakan Google Chrome di HP Android (HTTPS) untuk scan NFC.
                                    </span>
                                )}
                            </div>
                        </div>

                        {rfidSubMode === 'scan' ? (
                            <>
                                <form onSubmit={handleRfidSubmit} style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                                    <input
                                        ref={rfidInputRef}
                                        type="text"
                                        className="form-input"
                                        placeholder="Tap kartu RFID atau ketik UID lalu tekan Enter..."
                                        value={rfidUid}
                                        onChange={e => setRfidUid(e.target.value)}
                                        disabled={rfidScanning}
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
                            </>
                        ) : (
                            <form onSubmit={handleSettingPair} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: 12 }}>
                                    <div className="form-group" style={{ marginBottom: 0 }}>
                                        <label className="form-label">1. Pilih Santri</label>
                                        <select
                                            className="form-input"
                                            style={{ minHeight: 44 }}
                                            value={settingSantriId}
                                            onChange={e => {
                                                setSettingSantriId(Number(e.target.value));
                                                setTimeout(() => settingInputRef.current?.focus(), 40);
                                            }}
                                        >
                                            {santriList.map(s => (
                                                <option key={s.id} value={s.id}>
                                                    {s.nama} {s.rfid_uid ? `(RFID: ${s.rfid_uid})` : '(Belum ada kartu)'}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="form-group" style={{ marginBottom: 0 }}>
                                        <label className="form-label">2. Tempelkan Kartu RFID</label>
                                        <input
                                            ref={settingInputRef}
                                            type="text"
                                            className="form-input"
                                            placeholder="Tempelkan kartu pada reader..."
                                            value={settingRfidUid}
                                            onChange={e => setSettingRfidUid(e.target.value)}
                                            disabled={settingSaving}
                                            style={{ minHeight: 44, fontWeight: 700 }}
                                        />
                                    </div>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                                    <button type="submit" className="btn btn-primary" disabled={settingSaving || !settingSantriId || !settingRfidUid.trim()} style={{ minHeight: 42, padding: '0 18px' }}>
                                        <Link2 size={16} /> {settingSaving ? 'Menyimpan...' : 'Simpan Kartu RFID'}
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>

                    {rfidSubMode === 'scan' && lastTapped && (
                        <div className="card" style={{
                            padding: 0,
                            overflow: 'hidden',
                            border: `2px solid ${lastTapped.alreadyRecorded ? '#d97706' : 'var(--primary)'}`,
                            background: 'var(--surface)',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'stretch'
                        }}>
                            <div style={{
                                width: '100%',
                                height: 340,
                                background: 'var(--surface-hover)',
                                borderBottom: '1px solid var(--border-light)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                padding: 8
                            }}>
                                <SantriAvatar
                                    key={`tapped-${lastTapped.santri?.id}-${lastTapped.time}`}
                                    santri={lastTapped.santri}
                                    width="100%"
                                    height="100%"
                                    size={140}
                                    borderRadius={12}
                                    objectFit="contain"
                                    objectPosition="center"
                                />
                            </div>
                            <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 6, background: 'var(--primary-glow)' }}>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                                    <span style={{ fontSize: 13, fontWeight: 800, color: lastTapped.alreadyRecorded ? '#b45309' : 'var(--primary)' }}>
                                        {lastTapped.alreadyRecorded ? 'Sudah Tercatat Sebelumnya' : 'Selamat Datang,'}
                                    </span>
                                    <Badge variant={lastTapped.alreadyRecorded ? 'warning' : 'success'}>
                                        {lastTapped.alreadyRecorded ? 'SUDAH ABSEN' : 'HADIR'} · {lastTapped.time} WIB
                                    </Badge>
                                </div>
                                <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.2, wordBreak: 'break-word' }}>
                                    {lastTapped.santri?.nama}
                                </div>
                                <div style={{ fontSize: 13.5, color: 'var(--text-secondary)', fontWeight: 600 }}>
                                    {[lastTapped.santri?.desa !== '-' ? lastTapped.santri?.desa : '', lastTapped.santri?.daerah !== '-' ? lastTapped.santri?.daerah : ''].filter(Boolean).join(', ') || '-'}
                                </div>
                            </div>
                        </div>
                    )}

                    {rfidSubMode === 'scan' && showTappedFullscreen && lastTapped && (
                        <div
                            onClick={() => {
                                setShowTappedFullscreen(false);
                                focusRfidInputIfDesktop(rfidInputRef, 60);
                            }}
                            style={{
                                position: 'fixed',
                                inset: 0,
                                zIndex: 9999,
                                background: 'var(--surface)',
                                display: 'flex',
                                flexDirection: 'column',
                                padding: '20px',
                                gap: 16
                            }}
                        >
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                                <Badge variant={lastTapped.alreadyRecorded ? 'warning' : 'success'}>
                                    {lastTapped.alreadyRecorded ? 'SUDAH ABSEN' : 'HADIR'} · {lastTapped.time} WIB
                                </Badge>
                                <button
                                    type="button"
                                    className="btn btn-ghost btn-sm"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setShowTappedFullscreen(false);
                                        focusRfidInputIfDesktop(rfidInputRef, 60);
                                    }}
                                    style={{ minHeight: 40, padding: '8px 14px', border: '1px solid var(--border)' }}
                                >
                                    Tutup
                                </button>
                            </div>

                            <div style={{
                                flex: 1,
                                minHeight: 0,
                                display: 'grid',
                                gridTemplateColumns: 'minmax(0, 1.15fr) minmax(0, 1fr)',
                                gap: 'clamp(12px, 2.5vw, 28px)',
                                alignItems: 'stretch'
                            }}>
                                <div style={{
                                    minHeight: 0,
                                    height: '100%',
                                    background: 'var(--surface-hover)',
                                    borderRadius: 20,
                                    border: `2px solid ${lastTapped.alreadyRecorded ? '#d97706' : 'var(--primary)'}`,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    padding: 'clamp(8px, 1.5vw, 16px)',
                                    overflow: 'hidden'
                                }}>
                                    <SantriAvatar
                                        key={`full-${lastTapped.santri?.id}-${lastTapped.time}`}
                                        santri={lastTapped.santri}
                                        width="100%"
                                        height="100%"
                                        size={180}
                                        borderRadius={14}
                                        objectFit="contain"
                                        objectPosition="center"
                                    />
                                </div>

                                <div style={{
                                    padding: 'clamp(16px, 3vw, 32px)',
                                    borderRadius: 20,
                                    background: 'var(--primary-glow)',
                                    border: '1px solid var(--border)',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'center',
                                    gap: 'clamp(8px, 1.5vw, 14px)',
                                    minWidth: 0
                                }}>
                                    <div style={{ fontSize: 'clamp(13px, 1.6vw, 18px)', fontWeight: 800, color: lastTapped.alreadyRecorded ? '#b45309' : 'var(--primary)' }}>
                                        {lastTapped.alreadyRecorded ? 'Sudah Tercatat Sebelumnya' : 'Selamat Datang,'}
                                    </div>
                                    <div style={{ fontSize: 'clamp(20px, 3.8vw, 44px)', fontWeight: 900, color: 'var(--text-primary)', lineHeight: 1.15, wordBreak: 'break-word' }}>
                                        {lastTapped.santri?.nama}
                                    </div>
                                    <div style={{ fontSize: 'clamp(13px, 1.8vw, 20px)', color: 'var(--text-secondary)', fontWeight: 600, wordBreak: 'break-word' }}>
                                        {[lastTapped.santri?.desa !== '-' ? lastTapped.santri?.desa : '', lastTapped.santri?.daerah !== '-' ? lastTapped.santri?.daerah : ''].filter(Boolean).join(', ') || '-'}
                                    </div>
                                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>
                                        Tap layar untuk menutup atau langsung scan kartu berikutnya
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {rfidSubMode === 'scan' && rfidLogs.length > 0 && (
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
                                            <SantriAvatar santri={item.santri} size={40} borderRadius={10} objectFit="contain" objectPosition="center" />
                                            <div style={{ minWidth: 0 }}>
                                                <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)' }}>{item.santri?.nama}</div>
                                                <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>Waktu Absen: {item.time} WIB</div>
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
                                    { code: 'C', status: 'cuti' as AbsenStatus, label: 'Cuti' },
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
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                <div style={{ display: 'inline-flex', padding: 3, borderRadius: 10, background: 'var(--surface-hover)', border: '1px solid var(--border)' }}>
                                    <button
                                        type="button"
                                        onClick={() => setInputMode('kartu')}
                                        style={{
                                            minHeight: 36, padding: '4px 10px', borderRadius: 8, fontSize: 12.5, fontWeight: 700,
                                            display: 'inline-flex', alignItems: 'center', gap: 5,
                                            background: inputMode === 'kartu' ? 'var(--primary)' : 'transparent',
                                            color: inputMode === 'kartu' ? 'var(--ivory)' : 'var(--text-secondary)',
                                            border: 'none', cursor: 'pointer'
                                        }}
                                    >
                                        <LayoutGrid size={14} /> Kartu
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setInputMode('tap')}
                                        style={{
                                            minHeight: 36, padding: '4px 10px', borderRadius: 8, fontSize: 12.5, fontWeight: 700,
                                            display: 'inline-flex', alignItems: 'center', gap: 5,
                                            background: inputMode === 'tap' ? 'var(--primary)' : 'transparent',
                                            color: inputMode === 'tap' ? 'var(--ivory)' : 'var(--text-secondary)',
                                            border: 'none', cursor: 'pointer'
                                        }}
                                    >
                                        <ListChecks size={14} /> Tap Cepat
                                    </button>
                                </div>
                                <button type="button" className="btn btn-primary" onClick={handleSave} disabled={saving || santriList.length === 0}>
                                    <Check size={16} /> {saving ? 'Menyimpan...' : 'Simpan Absensi'}
                                </button>
                            </div>
                        </div>

                        {santriList.length > 0 && (() => {
                            const vals = Object.values(records);
                            const h = vals.filter(v => v.status === 'hadir').length;
                            const iz = vals.filter(v => v.status === 'izin').length;
                            const sk = vals.filter(v => v.status === 'sakit').length;
                            const al = vals.filter(v => v.status === 'alfa').length;
                            const ct = vals.filter(v => v.status === 'cuti').length;
                            return (
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', paddingTop: 12, borderTop: '1px solid var(--border-light)' }}>
                                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', fontSize: 12, fontWeight: 700 }}>
                                        <span style={{ padding: '4px 10px', borderRadius: 999, background: STATUS_META.hadir.bg, color: STATUS_META.hadir.fg }}>H: {h}</span>
                                        <span style={{ padding: '4px 10px', borderRadius: 999, background: STATUS_META.izin.bg, color: STATUS_META.izin.fg }}>I: {iz}</span>
                                        <span style={{ padding: '4px 10px', borderRadius: 999, background: STATUS_META.sakit.bg, color: STATUS_META.sakit.fg }}>S: {sk}</span>
                                        <span style={{ padding: '4px 10px', borderRadius: 999, background: STATUS_META.alfa.bg, color: STATUS_META.alfa.fg }}>A: {al}</span>
                                        <span style={{ padding: '4px 10px', borderRadius: 999, background: STATUS_META.cuti.bg, color: STATUS_META.cuti.fg }}>C: {ct}</span>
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
                    ) : inputMode === 'tap' ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 88 }}>
                            <div style={{ fontSize: 12.5, color: 'var(--text-muted)', paddingInline: 4 }}>
                                Ketuk baris santri untuk mengganti status secara berurutan (Hadir → Izin → Sakit → Alfa → Cuti). Baris bertanda gembok terkunci oleh izin/cuti terjadwal.
                            </div>
                            {santriList
                                .filter(s => !santriSearch.trim() || (s.nama || '').toLowerCase().includes(santriSearch.toLowerCase()))
                                .map((s, i) => {
                                    const lockedInfo = activeIzinMap[s.id];
                                    const currentStatus = lockedInfo ? lockedInfo.jenis : (records[s.id]?.status || 'hadir');
                                    const meta = STATUS_META[currentStatus];
                                    return (
                                        <button
                                            key={s.id}
                                            type="button"
                                            disabled={!!lockedInfo}
                                            onClick={() => {
                                                if (lockedInfo) return;
                                                setRecords(prev => ({
                                                    ...prev,
                                                    [s.id]: { ...prev[s.id], status: NEXT_STATUS[currentStatus] }
                                                }));
                                            }}
                                            className="card"
                                            style={{
                                                padding: '10px 14px',
                                                minHeight: 56,
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'space-between',
                                                gap: 12,
                                                textAlign: 'left',
                                                width: '100%',
                                                cursor: lockedInfo ? 'not-allowed' : 'pointer',
                                                background: lockedInfo ? 'var(--surface-hover)' : undefined,
                                                transition: 'transform 0.08s ease, background-color 0.15s ease'
                                            }}
                                        >
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
                                                <span style={{ width: 24, fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>{i + 1}</span>
                                                <div style={{ minWidth: 0, flex: 1 }}>
                                                    <div style={{ fontWeight: 700, fontSize: 14.5, color: 'var(--text-primary)', lineHeight: 1.25, display: 'flex', alignItems: 'center', gap: 6 }}>
                                                        {s.nama}
                                                        {lockedInfo && <Lock size={13} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />}
                                                    </div>
                                                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                                                        {lockedInfo ? `${lockedInfo.jenis === 'cuti' ? 'Cuti' : 'Izin'} terjadwal${lockedInfo.keterangan ? `: ${lockedInfo.keterangan}` : ''}` : ([s.desa !== '-' ? s.desa : '', s.daerah !== '-' ? s.daerah : ''].filter(Boolean).join(', ') || '-')}
                                                    </div>
                                                </div>
                                            </div>
                                            <span style={{
                                                minWidth: 78,
                                                textAlign: 'center',
                                                padding: '8px 12px',
                                                borderRadius: 10,
                                                fontWeight: 800,
                                                fontSize: 13,
                                                background: meta.bg,
                                                color: meta.fg,
                                                flexShrink: 0
                                            }}>
                                                {meta.label}
                                            </span>
                                        </button>
                                    );
                                })}
                        </div>
                    ) : (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 350px), 1fr))', gap: 14, marginBottom: 88 }}>
                            {santriList
                                .filter(s => !santriSearch.trim() || (s.nama || '').toLowerCase().includes(santriSearch.toLowerCase()))
                                .map((s, i) => {
                                    const lockedInfo = activeIzinMap[s.id];
                                    const currentStatus = lockedInfo ? lockedInfo.jenis : (records[s.id]?.status || 'hadir');
                                    const currentNote = records[s.id]?.catatan || '';
                                    const showNote = !!openNotes[s.id] || !!currentNote;
                                    const btnOptions: Array<{ code: 'H' | 'I' | 'S' | 'A' | 'C'; status: AbsenStatus; title: string; bg: string }> = [
                                        { code: 'H', status: 'hadir', title: 'Hadir', bg: '#059669' },
                                        { code: 'I', status: 'izin', title: 'Izin', bg: '#d97706' },
                                        { code: 'S', status: 'sakit', title: 'Sakit', bg: '#2563eb' },
                                        { code: 'A', status: 'alfa', title: 'Alfa', bg: '#dc2626' },
                                        { code: 'C', status: 'cuti', title: 'Cuti', bg: '#7c3aed' },
                                    ];

                                    return (
                                        <div key={s.id} className="card" style={{ padding: 0, overflow: 'hidden', display: 'flex', alignItems: 'stretch', minHeight: 126 }}>
                                            {/* Left: Full-height Photo Panel */}
                                            <div style={{
                                                width: 98,
                                                flexShrink: 0,
                                                background: 'var(--surface-hover)',
                                                borderRight: '1px solid var(--border-light)',
                                                display: 'flex',
                                                alignItems: 'stretch'
                                            }}>
                                                <SantriAvatar santri={s} width="100%" height="100%" size={72} borderRadius={0} objectFit="contain" objectPosition="center" />
                                            </div>

                                            {/* Right: Name, Meta, and H/I/S/A Buttons */}
                                            <div style={{ flex: 1, minWidth: 0, padding: '12px 14px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 10 }}>
                                                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
                                                    <div style={{ minWidth: 0, flex: 1 }}>
                                                        <div style={{ fontWeight: 800, fontSize: 14.5, color: 'var(--text-primary)', lineHeight: 1.3, wordBreak: 'break-word' }}>
                                                            {i + 1}. {s.nama}
                                                        </div>
                                                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>
                                                            {[s.desa !== '-' ? s.desa : '', s.daerah !== '-' ? s.daerah : ''].filter(Boolean).join(', ') || '-'}
                                                        </div>
                                                        {s.rfid_uid && (
                                                            <div style={{ fontSize: 10.5, color: 'var(--primary)', fontWeight: 700, marginTop: 2 }}>
                                                                RFID: {s.rfid_uid}
                                                            </div>
                                                        )}
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => setOpenNotes(prev => ({ ...prev, [s.id]: !showNote }))}
                                                        title="Catatan"
                                                        aria-label={`Catatan untuk ${s.nama}`}
                                                        style={{
                                                            width: 34, height: 34, borderRadius: 9, flexShrink: 0,
                                                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                            background: showNote ? 'var(--primary-glow)' : 'var(--surface-hover)',
                                                            color: showNote ? 'var(--primary)' : 'var(--text-muted)',
                                                            border: '1px solid var(--border-light)'
                                                        }}
                                                    >
                                                        <MessageSquare size={14} />
                                                    </button>
                                                </div>

                                                {/* Compact 5-pill H, I, S, A, C beside photo */}
                                                {lockedInfo && (
                                                    <div style={{ fontSize: 11, fontWeight: 700, color: STATUS_META[lockedInfo.jenis].fg, background: STATUS_META[lockedInfo.jenis].bg, padding: '4px 8px', borderRadius: 8, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                                                        <Lock size={12} /> {lockedInfo.jenis === 'cuti' ? 'Cuti' : 'Izin'} terjadwal{lockedInfo.keterangan ? `: ${lockedInfo.keterangan}` : ''}
                                                    </div>
                                                )}
                                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 5 }}>
                                                    {btnOptions.map(opt => {
                                                        const isSelected = currentStatus === opt.status;
                                                        return (
                                                            <button
                                                                key={opt.code}
                                                                type="button"
                                                                disabled={!!lockedInfo}
                                                                title={opt.title}
                                                                onClick={() => {
                                                                    if (lockedInfo) return;
                                                                    setRecords(prev => ({
                                                                        ...prev,
                                                                        [s.id]: { ...prev[s.id], status: opt.status }
                                                                    }));
                                                                }}
                                                                style={{
                                                                    minHeight: 40,
                                                                    borderRadius: 10,
                                                                    fontSize: 13,
                                                                    fontWeight: 800,
                                                                    background: isSelected ? opt.bg : 'var(--surface-hover)',
                                                                    color: isSelected ? '#fdfefd' : 'var(--text-secondary)',
                                                                    border: `1px solid ${isSelected ? opt.bg : 'var(--border)'}`,
                                                                    opacity: lockedInfo && !isSelected ? 0.45 : 1,
                                                                    transition: 'background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease',
                                                                    cursor: lockedInfo ? 'not-allowed' : 'pointer'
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
                                                        style={{ fontSize: 12.5, padding: '6px 10px', background: 'var(--surface-hover)', width: '100%' }}
                                                        placeholder="Catatan (opsional)..."
                                                        value={currentNote}
                                                        onChange={e => setRecords(p => ({ ...p, [s.id]: { ...p[s.id], catatan: e.target.value } }))}
                                                    />
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                        </div>
                    )}

                    {santriList.length > 0 && (() => {
                        const vals = Object.values(records);
                        const h = vals.filter(v => v.status === 'hadir').length;
                        const iz = vals.filter(v => v.status === 'izin').length;
                        const sk = vals.filter(v => v.status === 'sakit').length;
                        const al = vals.filter(v => v.status === 'alfa').length;
                        const ct = vals.filter(v => v.status === 'cuti').length;
                        return (
                            <div style={{
                                position: 'sticky',
                                bottom: 12,
                                zIndex: 20,
                                background: 'var(--surface)',
                                border: '1px solid var(--border)',
                                borderRadius: 16,
                                padding: '12px 16px',
                                boxShadow: '0 8px 24px rgba(15, 23, 42, 0.12)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                flexWrap: 'wrap',
                                gap: 10
                            }}>
                                <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-secondary)', display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                                    <span style={{ color: STATUS_META.hadir.fg }}>H: {h}</span>
                                    <span style={{ color: STATUS_META.izin.fg }}>I: {iz}</span>
                                    <span style={{ color: STATUS_META.sakit.fg }}>S: {sk}</span>
                                    <span style={{ color: STATUS_META.alfa.fg }}>A: {al}</span>
                                    <span style={{ color: STATUS_META.cuti.fg }}>C: {ct}</span>
                                </div>
                                <button type="button" className="btn btn-primary" onClick={handleSave} disabled={saving} style={{ minHeight: 44 }}>
                                    <Check size={16} /> {saving ? 'Menyimpan...' : 'Simpan Absensi'}
                                </button>
                            </div>
                        );
                    })()}
                </>
            ) : tab === 'kelola' && canInput ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                    {kelolaLoading ? (
                        <div className="card" style={{ textAlign: 'center', padding: 40 }}><LoadingSpinner /></div>
                    ) : (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 360px), 1fr))', gap: 16 }}>
                            <div className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
                                <div>
                                    <div style={{ fontWeight: 800, fontSize: 16 }}>Izin &amp; Cuti Terjadwal</div>
                                    <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>Status santri pada rentang tanggal ini otomatis terkunci saat absensi.</div>
                                </div>
                                <form onSubmit={handleAddIzin} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                                    <select className="form-input" value={izinForm.santri_id} onChange={e => setIzinForm(f => ({ ...f, santri_id: Number(e.target.value) }))}>
                                        {santriList.map(s => <option key={s.id} value={s.id}>{s.nama}</option>)}
                                    </select>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
                                        <select className="form-input" value={izinForm.jenis} onChange={e => setIzinForm(f => ({ ...f, jenis: e.target.value as 'izin' | 'cuti' }))}>
                                            <option value="izin">Izin</option>
                                            <option value="cuti">Cuti</option>
                                        </select>
                                        <input type="date" className="form-input" value={izinForm.tanggal_mulai} onChange={e => setIzinForm(f => ({ ...f, tanggal_mulai: e.target.value }))} />
                                        <input type="date" className="form-input" value={izinForm.tanggal_selesai} onChange={e => setIzinForm(f => ({ ...f, tanggal_selesai: e.target.value }))} />
                                    </div>
                                    <input className="form-input" placeholder="Keterangan (misal: Pulang ke rumah / Acara keluarga)..." value={izinForm.keterangan} onChange={e => setIzinForm(f => ({ ...f, keterangan: e.target.value }))} />
                                    <button type="submit" className="btn btn-primary" style={{ minHeight: 44 }}>Simpan Jadwal Izin/Cuti</button>
                                </form>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 340, overflowY: 'auto' }}>
                                    {izinList.length === 0 ? (
                                        <div style={{ fontSize: 13, color: 'var(--text-muted)', textAlign: 'center', padding: 16 }}>Belum ada data izin/cuti terjadwal.</div>
                                    ) : izinList.map((iz: IzinRecord) => (
                                        <div key={iz.id} style={{ padding: '10px 12px', borderRadius: 10, background: 'var(--surface-hover)', border: '1px solid var(--border-light)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                                            <div style={{ minWidth: 0 }}>
                                                <div style={{ fontWeight: 700, fontSize: 13.5 }}>{iz.santri_nama}</div>
                                                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                                                    {iz.jenis.toUpperCase()} ({iz.tanggal_mulai} s/d {iz.tanggal_selesai}){iz.keterangan ? ` - ${iz.keterangan}` : ''}
                                                </div>
                                            </div>
                                            <button type="button" onClick={() => handleDeleteIzin(iz.id)} title="Hapus" style={{ minWidth: 36, minHeight: 36, borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface)', color: STATUS_META.alfa.fg, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                                                <Trash2 size={15} />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
                                <div>
                                    <div style={{ fontWeight: 800, fontSize: 16 }}>Koreksi Absensi</div>
                                    <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>Ajukan perubahan status absensi untuk kelas, sesi, dan tanggal yang dipilih di atas.</div>
                                </div>
                                <form onSubmit={handleAddKoreksi} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                                    <select className="form-input" value={koreksiForm.santri_id} onChange={e => setKoreksiForm(f => ({ ...f, santri_id: Number(e.target.value) }))}>
                                        {santriList.map(s => <option key={s.id} value={s.id}>{s.nama}</option>)}
                                    </select>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                                        <select className="form-input" value={koreksiForm.status_lama} onChange={e => setKoreksiForm(f => ({ ...f, status_lama: e.target.value as AbsenStatus }))}>
                                            <option value="alfa">Dari: Alfa</option>
                                            <option value="hadir">Dari: Hadir</option>
                                            <option value="izin">Dari: Izin</option>
                                            <option value="sakit">Dari: Sakit</option>
                                            <option value="cuti">Dari: Cuti</option>
                                        </select>
                                        <select className="form-input" value={koreksiForm.status_baru} onChange={e => setKoreksiForm(f => ({ ...f, status_baru: e.target.value as AbsenStatus }))}>
                                            <option value="sakit">Ke: Sakit</option>
                                            <option value="izin">Ke: Izin</option>
                                            <option value="hadir">Ke: Hadir</option>
                                            <option value="cuti">Ke: Cuti</option>
                                            <option value="alfa">Ke: Alfa</option>
                                        </select>
                                    </div>
                                    <input className="form-input" placeholder="Alasan koreksi (wajib diisi)..." value={koreksiForm.alasan} onChange={e => setKoreksiForm(f => ({ ...f, alasan: e.target.value }))} />
                                    <button type="submit" className="btn btn-primary" style={{ minHeight: 44 }}>Ajukan Koreksi</button>
                                </form>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 340, overflowY: 'auto' }}>
                                    {koreksiList.length === 0 ? (
                                        <div style={{ fontSize: 13, color: 'var(--text-muted)', textAlign: 'center', padding: 16 }}>Belum ada pengajuan koreksi.</div>
                                    ) : koreksiList.map((k: KoreksiRecord) => (
                                        <div key={k.id} style={{ padding: '10px 12px', borderRadius: 10, background: 'var(--surface-hover)', border: '1px solid var(--border-light)', display: 'flex', flexDirection: 'column', gap: 6 }}>
                                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                                                <div style={{ fontWeight: 700, fontSize: 13.5 }}>{k.santri_nama}</div>
                                                <Badge variant={k.status_approval === 'disetujui' ? 'success' : k.status_approval === 'ditolak' ? 'error' : 'warning'}>
                                                    {k.status_approval.toUpperCase()}
                                                </Badge>
                                            </div>
                                            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                                                {k.nama_kelas} ({k.nama_sesi}, {k.tanggal}): {k.status_lama} &rarr; {k.status_baru}
                                            </div>
                                            <div style={{ fontSize: 12.5, color: 'var(--text-primary)' }}>Alasan: {k.alasan}</div>
                                            {canApproveKoreksi && k.status_approval === 'pending' && (
                                                <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                                                    <button type="button" onClick={() => handleReviewKoreksi(k.id, 'disetujui')} className="btn btn-primary btn-sm" style={{ minHeight: 36, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                                                        <CheckCircle2 size={14} /> Setujui
                                                    </button>
                                                    <button type="button" onClick={() => handleReviewKoreksi(k.id, 'ditolak')} className="btn btn-secondary btn-sm" style={{ minHeight: 36, color: STATUS_META.alfa.fg, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                                                        <XCircle size={14} /> Tolak
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

                    {!kelolaLoading && isAdminFull && (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 360px), 1fr))', gap: 16 }}>
                            <div className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                    <ShieldCheck size={18} style={{ color: 'var(--primary)' }} />
                                    <div>
                                        <div style={{ fontWeight: 800, fontSize: 16 }}>Penugasan PJ Absen &amp; Wali Gedung</div>
                                        <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>Batasi akses kelas/gedung untuk guru atau pengurus tertentu.</div>
                                    </div>
                                </div>
                                <form onSubmit={handleAddScope} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                                        <select className="form-input" value={scopeForm.user_id} onChange={e => setScopeForm(f => ({ ...f, user_id: Number(e.target.value) }))}>
                                            {staffList.map(u => <option key={u.id} value={u.id}>{u.name} ({u.role})</option>)}
                                        </select>
                                        <select className="form-input" value={scopeForm.scope_type} onChange={e => setScopeForm(f => ({ ...f, scope_type: e.target.value as 'pj_absen' | 'wali_gedung' }))}>
                                            <option value="pj_absen">PJ Absen</option>
                                            <option value="wali_gedung">Wali Gedung</option>
                                        </select>
                                    </div>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                                        <select className="form-input" value={scopeForm.kelas_id} onChange={e => setScopeForm(f => ({ ...f, kelas_id: e.target.value }))}>
                                            <option value="">Semua Kelas</option>
                                            {kelasList.map(k => <option key={k.id} value={k.id}>{k.nama_kelas}</option>)}
                                        </select>
                                        <input className="form-input" placeholder="Gedung (opsional, misal: Putra)" value={scopeForm.gedung} onChange={e => setScopeForm(f => ({ ...f, gedung: e.target.value }))} />
                                    </div>
                                    <button type="submit" className="btn btn-primary" style={{ minHeight: 44 }}>Tambah Penugasan</button>
                                </form>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 260, overflowY: 'auto' }}>
                                    {allScopes.length === 0 ? (
                                        <div style={{ fontSize: 13, color: 'var(--text-muted)', textAlign: 'center', padding: 14 }}>Belum ada penugasan khusus (semua guru akses penuh).</div>
                                    ) : allScopes.map((sc: ScopeRecord) => (
                                        <div key={sc.id} style={{ padding: '8px 12px', borderRadius: 10, background: 'var(--surface-hover)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                                            <div>
                                                <div style={{ fontWeight: 700, fontSize: 13.5 }}>{sc.user_nama || '-'}</div>
                                                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                                                    {sc.scope_type === 'wali_gedung' ? 'Wali Gedung' : 'PJ Absen'}
                                                    {sc.nama_kelas ? ` · ${sc.nama_kelas}` : ''}
                                                    {sc.gedung ? ` · Gedung ${sc.gedung}` : ''}
                                                </div>
                                            </div>
                                            <button type="button" onClick={() => handleDeleteScope(sc.id)} style={{ minWidth: 34, minHeight: 34, borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface)', color: STATUS_META.alfa.fg, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                        <KeyRound size={18} style={{ color: 'var(--primary)' }} />
                                        <div>
                                            <div style={{ fontWeight: 800, fontSize: 16 }}>Kode Akses Portal Orang Tua</div>
                                            <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>Akses pantau anak di <a href="/ortu" target="_blank" rel="noreferrer" style={{ color: 'var(--primary)', fontWeight: 700 }}>/ortu</a></div>
                                        </div>
                                    </div>
                                    <button type="button" onClick={handleGenerateKodeOrtu} disabled={generatingKode} className="btn btn-primary btn-sm" style={{ minHeight: 38 }}>
                                        {generatingKode ? 'Membuat...' : 'Generate Kode'}
                                    </button>
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 320, overflowY: 'auto' }}>
                                    {kodeOrtuList.slice(0, 60).map((s: KodeOrtuRecord) => (
                                        <div key={s.id} style={{ padding: '8px 12px', borderRadius: 10, background: 'var(--surface-hover)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                                            <div style={{ minWidth: 0 }}>
                                                <div style={{ fontWeight: 700, fontSize: 13.5 }}>{s.nama}</div>
                                                <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>Wali: {s.wali}</div>
                                            </div>
                                            {s.kode_akses ? (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        if (!s.kode_akses) return;
                                                        navigator.clipboard?.writeText(s.kode_akses);
                                                        addToast('success', `Kode ${s.kode_akses} disalin`);
                                                    }}
                                                    style={{ padding: '5px 10px', borderRadius: 8, background: 'var(--surface)', border: '1px solid var(--border)', fontWeight: 800, fontSize: 12.5, display: 'inline-flex', alignItems: 'center', gap: 5, cursor: 'pointer' }}
                                                >
                                                    {s.kode_akses} <Copy size={12} />
                                                </button>
                                            ) : (
                                                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Belum ada</span>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div className="card" style={{ padding: '14px 16px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                        <div style={{ display: 'inline-flex', flexWrap: 'wrap', padding: 3, borderRadius: 10, background: 'var(--surface-hover)', border: '1px solid var(--border)' }}>
                            {([
                                { id: 'harian' as const, label: 'Harian', icon: <CalendarDays size={14} /> },
                                { id: 'kartu' as const, label: 'Kartu', icon: <LayoutGrid size={14} /> },
                                ...(canInput ? [
                                    { id: 'heatmap' as const, label: 'Heatmap', icon: <Table2 size={14} /> },
                                    { id: 'atensi' as const, label: 'Atensi', icon: <AlertTriangle size={14} /> },
                                ] : []),
                            ]).map(v => (
                                <button
                                    key={v.id}
                                    type="button"
                                    onClick={() => setRekapView(v.id)}
                                    style={{
                                        minHeight: 38, padding: '6px 12px', borderRadius: 8, fontSize: 13, fontWeight: 700,
                                        display: 'inline-flex', alignItems: 'center', gap: 6, border: 'none', cursor: 'pointer',
                                        background: rekapView === v.id ? 'var(--primary)' : 'transparent',
                                        color: rekapView === v.id ? 'var(--ivory)' : 'var(--text-secondary)'
                                    }}
                                >
                                    {v.icon} {v.label}
                                </button>
                            ))}
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            {canInput && (rekapView === 'heatmap' || rekapView === 'atensi') && (
                                <div style={{ display: 'inline-flex', gap: 4 }}>
                                    {([
                                        { id: 'bulan' as const, label: 'Bulanan' },
                                        { id: '7d' as const, label: '7 Hari' },
                                        { id: '30d' as const, label: '30 Hari' },
                                    ]).map(rg => (
                                        <button
                                            key={rg.id}
                                            type="button"
                                            onClick={() => setRekapRange(rg.id)}
                                            className="btn btn-secondary btn-sm"
                                            style={{
                                                minHeight: 36,
                                                background: rekapRange === rg.id ? 'var(--primary-glow)' : undefined,
                                                color: rekapRange === rg.id ? 'var(--primary)' : undefined,
                                                borderColor: rekapRange === rg.id ? 'var(--primary)' : undefined
                                            }}
                                        >
                                            {rg.label}
                                        </button>
                                    ))}
                                </div>
                            )}
                            <div style={{ position: 'relative', minWidth: 180 }}>
                                <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                                <input
                                    type="search"
                                    className="form-input"
                                    placeholder="Cari nama santri..."
                                    value={rekapSearch}
                                    onChange={e => setRekapSearch(e.target.value)}
                                    style={{ paddingLeft: 32, paddingTop: 6, paddingBottom: 6, fontSize: 13, minHeight: 36, background: 'var(--surface-hover)' }}
                                />
                            </div>
                        </div>
                    </div>

                    {rekapView === 'harian' ? (
                        <RekapHarianView
                            data={rekapHarian}
                            loading={rekapLoading}
                            tanggal={rekapTanggal}
                            kelasLabel={kelasList.find(k => k.id === kelasId)?.nama_kelas || ''}
                            search={rekapSearch}
                            isSesiScheduledOnDate={isSesiScheduledOnDate}
                            onCopySuccess={(msg) => addToast('success', msg)}
                            onCopyError={(msg) => addToast('error', msg)}
                        />
                    ) : rekapLoading ? (
                        <div className="card" style={{ textAlign: 'center', padding: 40 }}><LoadingSpinner /></div>
                    ) : rekapView === 'heatmap' && canInput ? (
                        heatmapRows.length === 0 ? (
                            <div className="card" style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Data heatmap belum tersedia.</div>
                        ) : (
                            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                                <div style={{ overflowX: 'auto', maxHeight: '68vh' }}>
                                    <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0, fontSize: 13, fontVariantNumeric: 'tabular-nums' }}>
                                        <thead>
                                            <tr style={{ background: 'var(--surface-hover)' }}>
                                                <th style={{ position: 'sticky', left: 0, top: 0, zIndex: 3, background: 'var(--surface-hover)', padding: '10px 14px', textAlign: 'left', borderBottom: '1px solid var(--border)', minWidth: 165 }}>Santri</th>
                                                {heatmapSesi.map(s => (
                                                    <th key={s.id} style={{ position: 'sticky', top: 0, zIndex: 2, background: 'var(--surface-hover)', padding: '10px 10px', textAlign: 'center', borderBottom: '1px solid var(--border)', minWidth: 84 }}>
                                                        {s.nama_sesi}
                                                    </th>
                                                ))}
                                                <th style={{ position: 'sticky', top: 0, zIndex: 2, background: 'var(--surface-hover)', padding: '10px 12px', textAlign: 'center', borderBottom: '1px solid var(--border)', minWidth: 76 }}>Total</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {heatmapRows
                                                .filter(r => !rekapSearch.trim() || r.nama.toLowerCase().includes(rekapSearch.toLowerCase()))
                                                .map(r => {
                                                    const cellStyle = (pct: number | null) => {
                                                        if (pct === null) return { background: 'transparent', color: 'var(--text-muted)' };
                                                        if (pct >= 80) return { background: '#dcfce7', color: '#166534' };
                                                        if (pct >= 50) return { background: '#fef3c7', color: '#92400e' };
                                                        return { background: '#fee2e2', color: '#991b1b', fontWeight: 800 };
                                                    };
                                                    return (
                                                        <tr key={r.id}>
                                                            <td style={{ position: 'sticky', left: 0, zIndex: 1, background: 'var(--surface)', padding: '9px 14px', fontWeight: 700, borderBottom: '1px solid var(--border-light)' }}>
                                                                {r.nama}
                                                            </td>
                                                            {heatmapSesi.map(s => {
                                                                const cell = r.by_sesi[s.id];
                                                                const pct = cell ? cell.pct : null;
                                                                return (
                                                                    <td key={s.id} style={{ padding: '8px 10px', textAlign: 'center', borderBottom: '1px solid var(--border-light)', ...cellStyle(pct) }}>
                                                                        {pct === null ? '-' : `${pct}%`}
                                                                    </td>
                                                                );
                                                            })}
                                                            <td style={{ padding: '8px 12px', textAlign: 'center', fontWeight: 800, borderBottom: '1px solid var(--border-light)', ...cellStyle(r.total > 0 ? r.pct : null) }}>
                                                                {r.total > 0 ? `${r.pct}%` : '-'}
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )
                    ) : rekapView === 'atensi' && canInput ? (
                        (() => {
                            const filtered = heatmapRows
                                .filter(r => r.total > 0 && r.pct < atensiThreshold)
                                .filter(r => !rekapSearch.trim() || r.nama.toLowerCase().includes(rekapSearch.toLowerCase()))
                                .sort((a, b) => a.pct - b.pct);
                            return (
                                <div className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                                        <div>
                                            <div style={{ fontWeight: 800, fontSize: 15 }}>Santri Perlu Atensi (&lt; {atensiThreshold}%)</div>
                                            <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>Ditemukan {filtered.length} santri di bawah ambang batas kehadiran.</div>
                                        </div>
                                        <div style={{ display: 'flex', gap: 6 }}>
                                            {[50, 70, 80].map(th => (
                                                <button
                                                    key={th}
                                                    type="button"
                                                    onClick={() => setAtensiThreshold(th)}
                                                    className="btn btn-secondary btn-sm"
                                                    style={{
                                                        minHeight: 36,
                                                        background: atensiThreshold === th ? 'var(--primary)' : undefined,
                                                        color: atensiThreshold === th ? 'var(--ivory)' : undefined
                                                    }}
                                                >
                                                    &lt; {th}%
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                    {filtered.length === 0 ? (
                                        <div style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>Tidak ada santri di bawah {atensiThreshold}% pada periode ini.</div>
                                    ) : (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                            {filtered.map(r => (
                                                <div key={r.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '10px 12px', borderRadius: 12, background: 'var(--surface-hover)', border: '1px solid var(--border-light)' }}>
                                                    <div style={{ minWidth: 0 }}>
                                                        <div style={{ fontWeight: 700, fontSize: 14 }}>{r.nama}</div>
                                                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                                                            Hadir {r.hadir}/{r.total} (Izin {r.izin}, Sakit {r.sakit}, Alfa {r.alfa})
                                                        </div>
                                                    </div>
                                                    <span style={{ padding: '6px 12px', borderRadius: 10, background: STATUS_META.alfa.bg, color: STATUS_META.alfa.fg, fontWeight: 800, fontSize: 14, flexShrink: 0 }}>
                                                        {r.pct}%
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            );
                        })()
                    ) : rekap.length === 0 ? (
                        <div className="card" style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Data rekap belum tersedia untuk bulan ini.</div>
                    ) : (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))', gap: 14 }}>
                            {rekap
                                .filter(r => !rekapSearch.trim() || (r.nama || '').toLowerCase().includes(rekapSearch.toLowerCase()))
                                .map(r => {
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
                                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 5, textAlign: 'center', fontSize: 12 }}>
                                                <div style={{ padding: '6px 4px', borderRadius: 8, background: STATUS_META.hadir.bg, color: STATUS_META.hadir.fg, fontWeight: 700 }}>H: {r.hadir}</div>
                                                <div style={{ padding: '6px 4px', borderRadius: 8, background: STATUS_META.izin.bg, color: STATUS_META.izin.fg, fontWeight: 700 }}>I: {r.izin}</div>
                                                <div style={{ padding: '6px 4px', borderRadius: 8, background: STATUS_META.sakit.bg, color: STATUS_META.sakit.fg, fontWeight: 700 }}>S: {r.sakit}</div>
                                                <div style={{ padding: '6px 4px', borderRadius: 8, background: STATUS_META.alfa.bg, color: STATUS_META.alfa.fg, fontWeight: 700 }}>A: {r.alfa}</div>
                                                <div style={{ padding: '6px 4px', borderRadius: 8, background: STATUS_META.cuti.bg, color: STATUS_META.cuti.fg, fontWeight: 700 }}>C: {r.cuti || 0}</div>
                                            </div>
                                        </div>
                                    );
                                })}
                        </div>
                    )}
                </div>
            )}

        </div>
    );
}
