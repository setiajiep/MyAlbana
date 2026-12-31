import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ortuService } from '../../services/services';
import { getErrorMessage } from '../../utils/error';
import { ArrowLeft, KeyRound, CalendarDays, CheckCircle2, Clock } from 'lucide-react';

interface OrtuRiwayatItem {
    tanggal: string;
    status: string;
    nama_sesi: string;
    nama_kelas: string;
    waktu_absen?: string;
}

interface OrtuIzinItem {
    id: number;
    jenis: string;
    tanggal_mulai: string;
    tanggal_selesai: string;
    keterangan?: string;
}

interface OrtuLookupData {
    bulan: string;
    santri: { nama: string; kelas?: string; nama_kelas?: string; gedung?: string; wali?: string; [key: string]: unknown };
    summary: { pct: number; hadir: number; izin: number; sakit: number; alfa: number; cuti: number; [key: string]: number };
    ringkasan: Record<string, number>;
    riwayat: OrtuRiwayatItem[];
    izin?: OrtuIzinItem[];
    [key: string]: unknown;
}

const STATUS_STYLE: Record<string, { label: string; bg: string; fg: string }> = {
    hadir: { label: 'Hadir', bg: '#dcfce7', fg: '#166534' },
    izin: { label: 'Izin', bg: '#fef3c7', fg: '#92400e' },
    sakit: { label: 'Sakit', bg: '#dbeafe', fg: '#1e40af' },
    alfa: { label: 'Alfa', bg: '#fee2e2', fg: '#991b1b' },
    cuti: { label: 'Cuti', bg: '#ede9fe', fg: '#5b21b6' },
};

export function PortalOrtuPage() {
    const [kode, setKode] = useState('');
    const [bulan, setBulan] = useState(new Date().toISOString().substring(0, 7));
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [data, setData] = useState<OrtuLookupData | null>(null);
    const [selectedDate, setSelectedDate] = useState<string | null>(null);

    const fetchChild = async (kodeVal: string, bulanVal: string) => {
        const clean = kodeVal.trim().toUpperCase();
        if (!clean) return;
        setLoading(true);
        setError('');
        try {
            const res = await ortuService.lookup(clean, bulanVal);
            setData(res);
            setSelectedDate(null);
        } catch (err: unknown) {
            setData(null);
            setError(getErrorMessage(err, 'Kode akses tidak ditemukan'));
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        fetchChild(kode, bulan);
    };

    return (
        <div style={{ minHeight: '100vh', background: 'var(--bg)', padding: '24px 16px 64px' }}>
            <div style={{ maxWidth: 680, marginInline: 'auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                    <Link to="/login" className="btn btn-secondary btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, textDecoration: 'none', minHeight: 40 }}>
                        <ArrowLeft size={15} /> Kembali ke Login
                    </Link>
                    <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--primary)' }}>Portal Orang Tua · MyAlbana</span>
                </div>

                <div className="card" style={{ padding: 22 }}>
                    <h1 style={{ fontSize: 22, fontWeight: 800, marginBottom: 6 }}>Pantau Kehadiran Anak</h1>
                    <p style={{ fontSize: 13.5, color: 'var(--text-muted)', marginBottom: 16 }}>
                        Masukkan kode akses santri dari pengurus pondok untuk melihat rekap dan riwayat presensi bulanan.
                    </p>
                    <form onSubmit={handleSubmit} style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                        <div style={{ position: 'relative', flex: '1 1 200px' }}>
                            <KeyRound size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                            <input
                                className="form-input"
                                placeholder="Contoh: ALB-7K4M2P"
                                value={kode}
                                onChange={e => setKode(e.target.value.toUpperCase())}
                                style={{ paddingLeft: 38, minHeight: 44, textTransform: 'uppercase', fontWeight: 700 }}
                            />
                        </div>
                        <input
                            type="month"
                            className="form-input"
                            value={bulan}
                            onChange={e => {
                                setBulan(e.target.value);
                                if (data) fetchChild(kode, e.target.value);
                            }}
                            style={{ width: 165, minHeight: 44 }}
                        />
                        <button type="submit" className="btn btn-primary" disabled={loading || !kode.trim()} style={{ minHeight: 44 }}>
                            {loading ? 'Memeriksa...' : 'Lihat Kehadiran'}
                        </button>
                    </form>
                    {error && (
                        <div style={{ marginTop: 12, padding: '10px 12px', borderRadius: 10, background: 'var(--danger-bg)', color: 'var(--danger-fg)', fontSize: 13, fontWeight: 600 }}>
                            {error}
                        </div>
                    )}
                </div>

                {data && (
                    <>
                        <div className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                                <div>
                                    <div style={{ fontSize: 19, fontWeight: 800, color: 'var(--text-primary)' }}>{data.santri.nama}</div>
                                    <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                                        {data.santri.nama_kelas || 'Belum masuk kelas'}{data.santri.gedung ? ` (${data.santri.gedung})` : ''} · Wali: {data.santri.wali}
                                    </div>
                                </div>
                                <div style={{ textAlign: 'right' }}>
                                    <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--primary)', lineHeight: 1 }}>{data.summary.pct}%</div>
                                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>Kehadiran ({data.bulan})</div>
                                </div>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 6, textAlign: 'center', fontSize: 12.5 }}>
                                {(['hadir', 'izin', 'sakit', 'alfa', 'cuti'] as const).map(st => (
                                    <div key={st} style={{ padding: '8px 4px', borderRadius: 10, background: STATUS_STYLE[st].bg, color: STATUS_STYLE[st].fg, fontWeight: 800 }}>
                                        <div style={{ fontSize: 17 }}>{data.summary[st] || 0}</div>
                                        <div style={{ fontSize: 11 }}>{STATUS_STYLE[st].label}</div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {(() => {
                            const [yy, mm] = String(data.bulan).split('-').map(Number);
                            const daysInMonth = new Date(yy, mm, 0).getDate();
                            const firstDow = new Date(yy, mm - 1, 1).getDay();
                            const byDate: Record<string, OrtuRiwayatItem[]> = {};
                            (data.riwayat || []).forEach((r: OrtuRiwayatItem) => {
                                if (!byDate[r.tanggal]) byDate[r.tanggal] = [];
                                byDate[r.tanggal].push(r);
                            });

                            const dayTone = (items?: OrtuRiwayatItem[]) => {
                                if (!items || items.length === 0) return { bg: 'var(--surface-hover)', fg: 'var(--text-muted)', dot: '' };
                                const hasAlfa = items.some(x => x.status === 'alfa');
                                const hasSakit = items.some(x => x.status === 'sakit');
                                const hasIzin = items.some(x => x.status === 'izin');
                                const hasCuti = items.some(x => x.status === 'cuti');
                                if (hasAlfa) return { ...STATUS_STYLE.alfa, dot: `${items.filter(x => x.status === 'hadir').length}/${items.length}` };
                                if (hasSakit) return { ...STATUS_STYLE.sakit, dot: `${items.filter(x => x.status === 'hadir').length}/${items.length}` };
                                if (hasIzin) return { ...STATUS_STYLE.izin, dot: `${items.filter(x => x.status === 'hadir').length}/${items.length}` };
                                if (hasCuti) return { ...STATUS_STYLE.cuti, dot: `${items.filter(x => x.status === 'hadir').length}/${items.length}` };
                                return { ...STATUS_STYLE.hadir, dot: `${items.length}/${items.length}` };
                            };

                            const cells: Array<{ day: number | null; iso?: string }> = [];
                            for (let i = 0; i < firstDow; i++) cells.push({ day: null });
                            for (let d = 1; d <= daysInMonth; d++) {
                                const iso = `${data.bulan}-${String(d).padStart(2, '0')}`;
                                cells.push({ day: d, iso });
                            }

                            return (
                                <div className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                                        <div style={{ fontWeight: 800, fontSize: 15, display: 'flex', alignItems: 'center', gap: 6 }}>
                                            <CalendarDays size={16} style={{ color: 'var(--primary)' }} /> Kalender Kehadiran ({data.bulan})
                                        </div>
                                        {selectedDate && (
                                            <button type="button" onClick={() => setSelectedDate(null)} className="btn btn-secondary btn-sm" style={{ minHeight: 32 }}>
                                                Tampilkan Semua Tanggal
                                            </button>
                                        )}
                                    </div>
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 4, textAlign: 'center' }}>
                                        {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map(h => (
                                            <div key={h} style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', paddingBottom: 4 }}>{h}</div>
                                        ))}
                                        {cells.map((c, idx) => {
                                            if (!c.day || !c.iso) return <div key={`e-${idx}`} />;
                                            const items = byDate[c.iso];
                                            const tone = dayTone(items);
                                            const isSel = selectedDate === c.iso;
                                            return (
                                                <button
                                                    key={c.iso}
                                                    type="button"
                                                    onClick={() => setSelectedDate(isSel ? null : c.iso!)}
                                                    style={{
                                                        minHeight: 46,
                                                        borderRadius: 10,
                                                        padding: '4px 2px',
                                                        background: tone.bg,
                                                        color: tone.fg,
                                                        border: isSel ? '2px solid var(--primary)' : '1px solid var(--border-light)',
                                                        display: 'flex',
                                                        flexDirection: 'column',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        gap: 1,
                                                        cursor: 'pointer',
                                                        fontVariantNumeric: 'tabular-nums'
                                                    }}
                                                >
                                                    <span style={{ fontSize: 12.5, fontWeight: 800 }}>{c.day}</span>
                                                    {tone.dot && <span style={{ fontSize: 10, fontWeight: 700 }}>{tone.dot}</span>}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            );
                        })()}

                        {data.izin && data.izin.length > 0 && (
                            <div className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
                                <div style={{ fontWeight: 800, fontSize: 15, display: 'flex', alignItems: 'center', gap: 6 }}>
                                    <CalendarDays size={16} style={{ color: 'var(--primary)' }} /> Jadwal Izin &amp; Cuti
                                </div>
                                {data.izin.map((iz: OrtuIzinItem) => (
                                    <div key={iz.id} style={{ padding: '8px 12px', borderRadius: 10, background: 'var(--surface-hover)', fontSize: 13 }}>
                                        <strong>{iz.jenis.toUpperCase()}</strong>: {iz.tanggal_mulai} s/d {iz.tanggal_selesai}
                                        {iz.keterangan ? ` — ${iz.keterangan}` : ''}
                                    </div>
                                ))}
                            </div>
                        )}

                        <div className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
                            <div style={{ fontWeight: 800, fontSize: 15, display: 'flex', alignItems: 'center', gap: 6 }}>
                                <CheckCircle2 size={16} style={{ color: 'var(--primary)' }} /> Riwayat Presensi ({data.riwayat.length})
                            </div>
                            {data.riwayat.length === 0 ? (
                                <div style={{ fontSize: 13, color: 'var(--text-muted)', textAlign: 'center', padding: 16 }}>Belum ada catatan presensi pada bulan ini.</div>
                            ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                    {data.riwayat
                                        .filter((r: OrtuRiwayatItem) => !selectedDate || r.tanggal === selectedDate)
                                        .map((r: OrtuRiwayatItem, idx: number) => {
                                        const st = STATUS_STYLE[r.status] || STATUS_STYLE.hadir;
                                        return (
                                            <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '9px 12px', borderRadius: 10, background: 'var(--surface-hover)' }}>
                                                <div>
                                                    <div style={{ fontWeight: 700, fontSize: 13.5 }}>{r.tanggal} · {r.nama_sesi}</div>
                                                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                                                        {r.nama_kelas}{r.waktu_absen ? <><Clock size={11} /> {r.waktu_absen}</> : ''}
                                                    </div>
                                                </div>
                                                <span style={{ padding: '4px 10px', borderRadius: 8, background: st.bg, color: st.fg, fontWeight: 800, fontSize: 12 }}>
                                                    {st.label}
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
