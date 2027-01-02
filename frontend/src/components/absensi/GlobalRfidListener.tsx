import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { CheckCircle2, Clock, CalendarOff, AlertTriangle, X, Wifi } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { canManageAbsensi } from '../../utils/permissions';
import { useRfidScannerListener } from '../../hooks/useRfidScannerListener';
import { absensiService } from '../../services/services';
import { getErrorMessage } from '../../utils/error';
import { SantriAvatar } from '../ui/SantriAvatar';

type BannerTone = 'success' | 'warning' | 'info' | 'error';

interface RfidBanner {
    id: number;
    tone: BannerTone;
    title: string;
    subtitle: string;
    note?: string | null;
    santri?: { nama: string; profil_lengkap?: Record<string, unknown> | string | null } | null;
}

const EXCLUDED_PATHS = ['/dashboard/perizinan', '/dashboard/penitipan'];

function formatDurasi(menit: number | null | undefined): string {
    if (menit == null || Number.isNaN(Number(menit)) || Number(menit) <= 0) return '';
    const m = Math.round(Number(menit));
    const jam = Math.floor(m / 60);
    const sisa = m % 60;
    if (jam === 0) return `${sisa} mnt`;
    return sisa > 0 ? `${jam}j ${sisa}m` : `${jam}j`;
}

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

export function GlobalRfidListener() {
    const { user } = useAuth();
    const { pathname } = useLocation();
    const [banner, setBanner] = useState<RfidBanner | null>(null);
    const dismissRef = useRef<number | null>(null);
    const processingRef = useRef(false);

    const isSantriAbsensiPage = pathname === '/dashboard/absensi' || pathname === '/dashboard/absensi/';
    const enabled = canManageAbsensi(user) && !isSantriAbsensiPage && !EXCLUDED_PATHS.some((p) => pathname.startsWith(p));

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

            const santriObj = !isGuru && data?.santri ? { nama: data.santri.nama, profil_lengkap: data.santri.profil_lengkap } : null;

            if (data?.recorded) {
                if (isGuru && data.action === 'selesai') {
                    const isEarly = data.keterangan_selesai === 'lebih_awal';
                    const menitAwal = Number(data.menit_lebih_awal || 0);
                    const durasiLabel = formatDurasi(data.durasi_menit);
                    const jamSelesai = data?.waktu_selesai ? `${data.waktu_selesai} WIB` : jam;
                    showBanner({
                        tone: isEarly ? 'warning' : 'success',
                        title: isEarly
                            ? `${nama}${roleTag} — Selesai lebih awal${menitAwal > 0 ? ` (${menitAwal} mnt)` : ''}`
                            : `${nama}${roleTag} — Selesai mengajar`,
                        subtitle: [sesiNama, jamSelesai, durasiLabel ? `Durasi ${durasiLabel}` : ''].filter(Boolean).join(' · ') + badalTag,
                        santri: santriObj,
                    });
                } else {
                    const isLate = data.keterangan_waktu === 'terlambat';
                    const menit = Number(data.menit_terlambat || 0);
                    showBanner({
                        tone: isLate ? 'warning' : 'success',
                        title: isLate
                            ? `${nama}${roleTag} — Terlambat${menit > 0 ? ` (${menit} mnt)` : ''}`
                            : `${nama}${roleTag} — Hadir`,
                        subtitle: [sesiNama, jam].filter(Boolean).join(' · ') + badalTag,
                        note: data.warning_izin_keluar || null,
                        santri: santriObj,
                    });
                }
            } else if (data?.reason === 'holiday') {
                showBanner({
                    tone: 'info',
                    title: `${sesiNama || 'Sesi'} sedang libur`,
                    subtitle: data.keterangan_libur || 'Tidak mencatat absensi otomatis',
                    santri: santriObj,
                });
            } else if (data?.reason === 'too_soon_checkout') {
                const wait = Number(data.menit_tunggu || 0);
                showBanner({
                    tone: 'warning',
                    title: `${nama}${roleTag} baru saja absen hadir`,
                    subtitle: [sesiNama, wait > 0 ? `Tunggu ${wait} mnt untuk absen selesai` : 'Tunggu sebentar sebelum absen selesai'].filter(Boolean).join(' · '),
                    santri: santriObj,
                });
            } else if (data?.reason === 'already_completed') {
                const durasiLabel = formatDurasi(data.durasi_menit);
                const range = data.waktu_absen && data.waktu_selesai ? `${data.waktu_absen}–${data.waktu_selesai} WIB` : jam;
                showBanner({
                    tone: 'info',
                    title: `${nama}${roleTag} sudah selesai mengajar`,
                    subtitle: [sesiNama, range, durasiLabel ? `Durasi ${durasiLabel}` : ''].filter(Boolean).join(' · ') + badalTag,
                    santri: santriObj,
                });
            } else if (data?.reason === 'already_recorded') {
                const ket = data.keterangan_waktu === 'terlambat'
                    ? `terlambat${data.menit_terlambat ? ` ${data.menit_terlambat} mnt` : ''}`
                    : (data.status || 'hadir');
                showBanner({
                    tone: 'info',
                    title: `${nama}${roleTag} sudah absen (${ket})`,
                    subtitle: [sesiNama, jam].filter(Boolean).join(' · ') + badalTag,
                    santri: santriObj,
                });
            } else {
                showBanner({
                    tone: 'info',
                    title: 'Absensi tidak dicatat',
                    subtitle: res?.message || 'Di luar jam sesi pengajian',
                    santri: santriObj,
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

    useRfidScannerListener(enabled, (uid) => {
        void handleScan(uid);
    });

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
            {banner.santri ? (
                <SantriAvatar
                    santri={banner.santri}
                    size={52}
                    borderRadius={12}
                    objectFit="contain"
                    objectPosition="center"
                />
            ) : (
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
            )}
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
