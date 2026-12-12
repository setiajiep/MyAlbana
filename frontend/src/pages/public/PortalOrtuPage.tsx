import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ortuService } from '../../services/services';
import { ArrowLeft, KeyRound, CalendarDays, CheckCircle2, Clock } from 'lucide-react';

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
    const [data, setData] = useState<any>(null);

    const fetchChild = async (kodeVal: string, bulanVal: string) => {
        const clean = kodeVal.trim().toUpperCase();
        if (!clean) return;
        setLoading(true);
        setError('');
        try {
            const res = await ortuService.lookup(clean, bulanVal);
            setData(res);
        } catch (err: any) {
            setData(null);
            setError(err?.response?.data?.message || 'Kode akses tidak ditemukan');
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
                        <div style={{ marginTop: 12, padding: '10px 12px', borderRadius: 10, background: '#fee2e2', color: '#991b1b', fontSize: 13, fontWeight: 600 }}>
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

                        {data.izin && data.izin.length > 0 && (
                            <div className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
                                <div style={{ fontWeight: 800, fontSize: 15, display: 'flex', alignItems: 'center', gap: 6 }}>
                                    <CalendarDays size={16} style={{ color: 'var(--primary)' }} /> Jadwal Izin &amp; Cuti
                                </div>
                                {data.izin.map((iz: any) => (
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
                                    {data.riwayat.map((r: any, idx: number) => {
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
