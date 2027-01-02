import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { CheckCircle2, Clock, CalendarOff, AlertTriangle, X, Wifi } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { canManageAbsensi } from '../../utils/permissions';
import { absensiService } from '../../services/services';
import { getErrorMessage } from '../../utils/error';

type BannerTone = 'success' | 'warning' | 'info' | 'error';

interface RfidBanner {
    id: number;
    tone: BannerTone;
    title: string;
    subtitle: string;
    note?: string | null;
}

const EXCLUDED_PATHS = ['/dashboard/perizinan', '/dashboard/penitipan', '/dashboard/absensi'];
const MAX_KEY_GAP_MS = 85;
const MIN_UID_LENGTH = 4;

function playBeep(tone: BannerTone) {
    try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const playTone = (freq: number, start: number, duration: number) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.value = freq;
            gain.gain.setValueAtTime(0.08, ctx.currentTime + start);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + duration);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(ctx.currentTime + start);
            osc.stop(ctx.currentTime + start + duration);
        };
        if (tone === 'success') {
            playTone(880, 0, 0.11);
            playTone(1174, 0.13, 0.14);
        } else if (tone === 'warning') {
            playTone(620, 0, 0.14);
            playTone(520, 0.16, 0.18);
        } else {
            playTone(300, 0, 0.22);
        }
    } catch {
        // Abaikan jika browser memblokir autoplay audio
    }
}

function isEditableElement(el: Element | null): boolean {
    if (!el) return false;
    const tag = el.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
    return (el as HTMLElement).isContentEditable;
}

export function GlobalRfidListener() {
    const { user } = useAuth();
    const { pathname } = useLocation();
    const [banner, setBanner] = useState<RfidBanner | null>(null);
    const bufferRef = useRef('');
    const lastKeyTimeRef = useRef(0);
    const timerRef = useRef<number | null>(null);
    const dismissRef = useRef<number | null>(null);
    const processingRef = useRef(false);

    const enabled = canManageAbsensi(user) && !EXCLUDED_PATHS.some((p) => pathname.startsWith(p));

    const showBanner = useCallback((next: Omit<RfidBanner, 'id'>) => {
        if (dismissRef.current) window.clearTimeout(dismissRef.current);
        setBanner({ ...next, id: Date.now() });
        playBeep(next.tone);
        dismissRef.current = window.setTimeout(() => setBanner(null), 5000);
    }, []);

    const handleScan = useCallback(async (uid: string) => {
        if (processingRef.current) return;
        processingRef.current = true;
        try {
            const res = await absensiService.rfidAuto(uid);
            const data = res?.data;
            const isGuru = data?.tipe === 'guru';
            const nama = isGuru ? (data?.guru?.nama || 'Guru') : (data?.santri?.nama || 'Santri');
            const roleTag = isGuru ? ' (Guru)' : '';
            const badalTag = isGuru && data?.sesuai_jadwal === false ? ' · Pengganti' : '';
            const sesiNama = data?.sesi?.nama_sesi ? `Sesi ${data.sesi.nama_sesi}` : '';
            const jam = data?.waktu_absen ? `${data.waktu_absen} WIB` : '';

            if (data?.recorded) {
                const isLate = data.keterangan_waktu === 'terlambat';
                const menit = Number(data.menit_terlambat || 0);
                showBanner({
                    tone: isLate ? 'warning' : 'success',
                    title: isLate
                        ? `${nama}${roleTag} — Terlambat${menit > 0 ? ` (${menit} mnt)` : ''}`
                        : `${nama}${roleTag} — Hadir`,
                    subtitle: [sesiNama, jam].filter(Boolean).join(' · ') + badalTag,
                    note: data.warning_izin_keluar || null,
                });
            } else if (data?.reason === 'holiday') {
                showBanner({
                    tone: 'info',
                    title: `${sesiNama || 'Sesi'} sedang libur`,
                    subtitle: data.keterangan_libur || 'Tidak mencatat absensi otomatis',
                });
            } else if (data?.reason === 'already_recorded') {
                const ket = data.keterangan_waktu === 'terlambat'
                    ? `terlambat${data.menit_terlambat ? ` ${data.menit_terlambat} mnt` : ''}`
                    : (data.status || 'hadir');
                showBanner({
                    tone: 'info',
                    title: `${nama}${roleTag} sudah absen (${ket})`,
                    subtitle: [sesiNama, jam].filter(Boolean).join(' · ') + badalTag,
                });
            } else {
                showBanner({
                    tone: 'info',
                    title: 'Absensi tidak dicatat',
                    subtitle: res?.message || 'Di luar jam sesi pengajian',
                });
            }
        } catch (err: unknown) {
            showBanner({
                tone: 'error',
                title: 'Kartu RFID belum terdaftar',
                subtitle: getErrorMessage(err, `UID: ${uid}`),
            });
        } finally {
            processingRef.current = false;
        }
    }, [showBanner]);

    useEffect(() => {
        if (!enabled) {
            bufferRef.current = '';
            return;
        }

        const onKeyDown = (e: KeyboardEvent) => {
            if (e.ctrlKey || e.metaKey || e.altKey) return;
            if (isEditableElement(document.activeElement)) return;

            const now = Date.now();
            if (e.key === 'Enter') {
                const uid = bufferRef.current.trim();
                bufferRef.current = '';
                if (timerRef.current) window.clearTimeout(timerRef.current);
                if (uid.length >= MIN_UID_LENGTH) {
                    e.preventDefault();
                    void handleScan(uid);
                }
                return;
            }

            if (e.key.length === 1 && /^[a-zA-Z0-9]$/.test(e.key)) {
                if (now - lastKeyTimeRef.current > MAX_KEY_GAP_MS) {
                    bufferRef.current = '';
                }
                bufferRef.current += e.key;
                lastKeyTimeRef.current = now;

                if (timerRef.current) window.clearTimeout(timerRef.current);
                timerRef.current = window.setTimeout(() => {
                    bufferRef.current = '';
                }, 160);
            }
        };

        window.addEventListener('keydown', onKeyDown);
        return () => {
            window.removeEventListener('keydown', onKeyDown);
            if (timerRef.current) window.clearTimeout(timerRef.current);
        };
    }, [enabled, handleScan]);

    useEffect(() => {
        return () => {
            if (dismissRef.current) window.clearTimeout(dismissRef.current);
        };
    }, []);

    if (!banner) return null;

    const palette: Record<BannerTone, { bg: string; border: string; fg: string; iconBg: string }> = {
        success: { bg: '#f0fdf4', border: '#86efac', fg: '#166534', iconBg: '#dcfce7' },
        warning: { bg: '#fffbeb', border: '#fcd34d', fg: '#92400e', iconBg: '#fef3c7' },
        info: { bg: '#eff6ff', border: '#93c5fd', fg: '#1e40af', iconBg: '#dbeafe' },
        error: { bg: '#fef2f2', border: '#fca5a5', fg: '#991b1b', iconBg: '#fee2e2' },
    };
    const style = palette[banner.tone];

    return (
        <div
            role="status"
            aria-live="polite"
            style={{
                position: 'fixed',
                top: 76,
                right: 20,
                zIndex: 9999,
                width: 'min(380px, calc(100vw - 32px))',
                background: style.bg,
                border: `1.5px solid ${style.border}`,
                borderRadius: 14,
                padding: '14px 16px',
                boxShadow: '0 12px 28px rgba(15, 23, 42, 0.14)',
                display: 'flex',
                alignItems: 'flex-start',
                gap: 12,
                color: style.fg,
            }}
        >
            <div style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                background: style.iconBg,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
            }}>
                {banner.tone === 'success' ? <CheckCircle2 size={20} /> :
                    banner.tone === 'warning' ? <Clock size={20} /> :
                        banner.tone === 'info' ? <CalendarOff size={20} /> :
                            <AlertTriangle size={20} />}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 11, fontWeight: 600, opacity: 0.78, display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Wifi size={11} /> Absensi RFID otomatis
                </div>
                <div style={{ fontSize: 14.5, fontWeight: 700, lineHeight: 1.3, marginTop: 2 }}>
                    {banner.title}
                </div>
                <div style={{ fontSize: 12.5, opacity: 0.9, marginTop: 2 }}>
                    {banner.subtitle}
                </div>
                {banner.note && (
                    <div style={{ fontSize: 12, fontWeight: 600, marginTop: 6, padding: '4px 8px', borderRadius: 6, background: 'rgba(255,255,255,0.65)' }}>
                        {banner.note}
                    </div>
                )}
            </div>
            <button
                type="button"
                aria-label="Tutup notifikasi absensi"
                onClick={() => setBanner(null)}
                style={{
                    background: 'none',
                    border: 'none',
                    color: style.fg,
                    cursor: 'pointer',
                    padding: 4,
                    opacity: 0.75,
                    flexShrink: 0,
                }}
            >
                <X size={16} />
            </button>
        </div>
    );
}
