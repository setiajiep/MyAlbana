import { useEffect, useState } from 'react';
import { absensiService, santriService } from '../../services/services';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../hooks/useToast';
import { ToastContainer } from '../../components/ui/Toast';
import { Badge, statusBadge, statusLabel } from '../../components/ui/Badge';
import { EmptyState, LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { Pagination } from '../../components/ui/Pagination';
import { ClipboardList, Save, Calendar, Clock, Search, CheckCircle, XCircle, AlertTriangle, Info, CalendarDays } from 'lucide-react';
import type { Santri, Absensi, RekapAbsensi } from '../../types/models';

type AbsenStatus = 'hadir' | 'izin' | 'sakit' | 'alfa';

export function AbsensiPage() {
    const { user } = useAuth();
    const [tab, setTab] = useState<'input' | 'rekap'>(user?.role === 'santri' ? 'rekap' : 'input');
    const { toasts, addToast, removeToast } = useToast();

    // Input state
    const [santriList, setSantriList] = useState<Santri[]>([]);
    const [loading, setLoading] = useState(false);
    const [tanggal, setTanggal] = useState(new Date().toISOString().split('T')[0]);
    const [sesi, setSesi] = useState<'fajar' | 'pagi' | 'siang' | 'malam'>('pagi');
    const [kelompok, setKelompok] = useState('');
    const [records, setRecords] = useState<Record<number, { status: AbsenStatus; catatan: string }>>({});
    const [saving, setSaving] = useState(false);

    // Rekap state
    const [rekap, setRekap] = useState<RekapAbsensi[]>([]);
    const [bulan, setBulan] = useState(new Date().toISOString().substring(0, 7));
    const [rekapLoading, setRekapLoading] = useState(false);
    const [rekapPage, setRekapPage] = useState(1);
    const LIMIT = 20;

    // Absensi list state (history)
    const [absensiList, setAbsensiList] = useState<Absensi[]>([]);
    const [listLoading, setListLoading] = useState(false);
    const [listPage, setListPage] = useState(1);
    const [listTotal, setListTotal] = useState(0);
    const [listTotalPages, setListTotalPages] = useState(1);

    const canInput = user?.role === 'admin' || user?.role === 'guru';

    const fetchSantri = async () => {
        setLoading(true);
        try {
            const params: Record<string, string | number> = { status: 'aktif', limit: 100 };
            if (kelompok) params.kelompok = kelompok;
            const res = await santriService.getAll(params);
            const list = res.data || [];
            setSantriList(list);
            // Initialize records
            const init: Record<number, { status: AbsenStatus; catatan: string }> = {};
            list.forEach((s: Santri) => {
                if (!records[s.id]) init[s.id] = { status: 'hadir', catatan: '' };
            });
            setRecords(prev => ({ ...init, ...prev }));
        } catch { addToast('error', 'Gagal memuat santri'); }
        finally { setLoading(false); }
    };

    const fetchAbsensiList = async () => {
        setListLoading(true);
        try {
            const params: Record<string, string | number> = { page: listPage, limit: LIMIT };
            if (tanggal) params.tanggal = tanggal;
            if (sesi) params.sesi = sesi;
            const res = await absensiService.getAll(params);
            setAbsensiList(res.data || []);
            setListTotal(res.meta?.total || 0);
            setListTotalPages(res.meta?.totalPages || 1);
        } catch { }
        finally { setListLoading(false); }
    };

    const fetchRekap = async () => {
        setRekapLoading(true);
        try {
            const params: Record<string, string> = { bulan };
            if (kelompok) params.kelompok = kelompok;
            const data = await absensiService.getRekap(params);
            setRekap(data || []);
        } catch { addToast('error', 'Gagal memuat rekap'); }
        finally { setRekapLoading(false); }
    };

    useEffect(() => { fetchSantri(); }, [kelompok]);
    useEffect(() => { fetchAbsensiList(); }, [listPage, tanggal, sesi]);
    useEffect(() => { if (tab === 'rekap') fetchRekap(); }, [tab, bulan, kelompok]);

    const handleSave = async () => {
        const recordsArr = Object.entries(records).map(([santri_id, r]) => ({
            santri_id: parseInt(santri_id), ...r,
        }));
        if (recordsArr.length === 0) { addToast('error', 'Tidak ada santri'); return; }

        setSaving(true);
        try {
            await absensiService.create({ tanggal, sesi, records: recordsArr });
            addToast('success', `Absensi ${recordsArr.length} santri berhasil disimpan`);
            fetchAbsensiList();
        } catch { addToast('error', 'Gagal menyimpan absensi'); }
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
            <div className="page-header" style={{ marginBottom: 24 }}>
                <div>
                    <h1 className="page-title" style={{ fontSize: 24, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{ background: 'var(--primary-glow)', padding: 8, borderRadius: 10, color: 'var(--primary)', display: 'flex' }}>
                            <ClipboardList size={20} />
                        </div>
                        Pencatatan Absensi
                    </h1>
                    <p style={{ color: 'var(--text-secondary)', marginTop: 6, fontSize: 14 }}>
                        Kelola data kehadiran santri, input absensi harian, dan pantau rekapitulasi.
                    </p>
                </div>
            </div>

            {/* Tabs */}
            <div style={{ display: 'flex', borderBottom: '1px solid var(--border-light)', marginBottom: 24, gap: 24 }}>
                {(user?.role === 'admin' || user?.role === 'guru') && (
                    <button
                        onClick={() => setTab('input')}
                        style={{
                            padding: '12px 0', background: 'none', border: 'none', borderBottom: `2px solid ${tab === 'input' ? 'var(--primary)' : 'transparent'}`,
                            color: tab === 'input' ? 'var(--primary)' : 'var(--text-secondary)', fontWeight: 600, fontSize: 14,
                            cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, transition: 'all 0.2s',
                        }}
                    >
                        📝 Input & Riwayat
                    </button>
                )}
                <button
                    onClick={() => setTab('rekap')}
                    style={{
                        padding: '12px 0', background: 'none', border: 'none', borderBottom: `2px solid ${tab === 'rekap' ? 'var(--primary)' : 'transparent'}`,
                        color: tab === 'rekap' ? 'var(--primary)' : 'var(--text-secondary)', fontWeight: 600, fontSize: 14,
                        cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, transition: 'all 0.2s',
                    }}
                >
                    📊 Rekapitulasi Bulan
                </button>
            </div>

            {tab === 'input' && (
                <>
                    {/* Filters */}
                    <div className="card" style={{ padding: '16px 20px', marginBottom: 24 }}>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16 }}>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label" style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                                    <CalendarDays size={14} style={{ color: 'var(--primary)' }} /> Tanggal
                                </label>
                                <input type="date" className="form-input" style={{ background: '#f8fafc', border: '1px solid var(--border-light)' }} value={tanggal} onChange={e => setTanggal(e.target.value)} />
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label" style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                                    <Clock size={14} style={{ color: 'var(--primary)' }} /> Sesi Waktu
                                </label>
                                <select className="form-input" style={{ background: '#f8fafc', border: '1px solid var(--border-light)' }} value={sesi} onChange={e => setSesi(e.target.value as typeof sesi)}>
                                    <option value="fajar">🌅 Fajar / Subuh</option>
                                    <option value="pagi">☀️ Pagi</option>
                                    <option value="siang">🌞 Siang</option>
                                    <option value="malam">🌙 Malam</option>
                                </select>
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label" style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                                    <Search size={14} style={{ color: 'var(--primary)' }} /> Kelompok / Kelas
                                </label>
                                <input className="form-input" style={{ background: '#f8fafc', border: '1px solid var(--border-light)' }} placeholder="Semua Kelompok" value={kelompok} onChange={e => setKelompok(e.target.value)} />
                            </div>
                        </div>
                    </div>

                    {canInput && (
                        <>
                            {/* Quick set buttons */}
                            <div className="card" style={{ padding: '16px 20px', marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                    <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Mass Action:</span>
                                    {(['hadir', 'izin', 'sakit', 'alfa'] as AbsenStatus[]).map(s => {
                                        const colors: Record<AbsenStatus, string> = { hadir: 'var(--success)', izin: 'var(--warning)', sakit: '#3B82F6', alfa: 'var(--error)' };
                                        return (
                                            <button key={s} className="btn btn-ghost btn-sm" onClick={() => setAll(s)} style={{ textTransform: 'capitalize', color: colors[s], background: colors[s] + '10', fontWeight: 600 }}>
                                                Set {statusLabel(s)}
                                            </button>
                                        );
                                    })}
                                </div>
                                <button className="btn btn-primary" onClick={handleSave} disabled={saving} style={{ boxShadow: '0 4px 12px rgba(59, 130, 246, 0.25)' }}>
                                    {saving ? <span className="spinner" /> : <><Save size={16} /> Simpan Data Absensi</>}
                                </button>
                            </div>

                            {/* Santri absensi table */}
                            <div className="card" style={{ padding: 0, overflow: 'hidden', marginBottom: 32 }}>
                                <div className="table-wrapper">
                                    <table className="data-table">
                                        <thead>
                                            <tr style={{ background: '#f8fafc' }}>
                                                <th style={{ width: 60, textAlign: 'center' }}>No</th>
                                                <th>Profil Santri</th>
                                                <th>Kelompok</th>
                                                <th>Status Kehadiran</th>
                                                <th>Catatan Tambahan</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {loading ? (
                                                <tr><td colSpan={5} style={{ textAlign: 'center', padding: '60px 0' }}><LoadingSpinner /></td></tr>
                                            ) : santriList.length === 0 ? (
                                                <tr>
                                                    <td colSpan={5} style={{ padding: '60px 0' }}>
                                                        <EmptyState message="Tidak ada data santri untuk filter kelompok ini." />
                                                    </td>
                                                </tr>
                                            ) : santriList.map((s, i) => (
                                                <tr key={s.id} style={{ transition: 'background 0.15s ease' }}>
                                                    <td style={{ color: 'var(--text-muted)', fontSize: 13, textAlign: 'center', fontWeight: 500 }}>{i + 1}</td>
                                                    <td>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                                                            <div style={{
                                                                width: 40, height: 40, borderRadius: 12,
                                                                background: 'linear-gradient(135deg, #f0fdf4 0%, #bbf7d0 100%)',
                                                                color: '#166534', fontWeight: 700, fontSize: 14,
                                                                display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                                                                border: '1px solid #bbf7d0'
                                                            }}>
                                                                {s.nama.split(' ').map(n => n[0]).slice(0, 2).join('')}
                                                            </div>
                                                            <span style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-primary)' }}>{s.nama}</span>
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <span style={{ padding: '4px 10px', background: '#f1f5f9', color: '#475569', borderRadius: 6, fontSize: 12, fontWeight: 600 }}>
                                                            {s.kelompok || 'Belum ada kelompok'}
                                                        </span>
                                                    </td>
                                                    <td>
                                                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                                            {(['hadir', 'izin', 'sakit', 'alfa'] as AbsenStatus[]).map(status => {
                                                                const isSelected = records[s.id]?.status === status;
                                                                const colors: Record<AbsenStatus, string> = { hadir: 'var(--success)', izin: 'var(--warning)', sakit: '#3B82F6', alfa: 'var(--error)' };
                                                                return (
                                                                    <button
                                                                        key={status}
                                                                        onClick={() => setRecords(prev => ({ ...prev, [s.id]: { ...prev[s.id], status } }))}
                                                                        style={{
                                                                            padding: '6px 12px', borderRadius: 8, fontSize: 13, fontWeight: 600,
                                                                            border: `1.5px solid ${isSelected ? colors[status] : '#E2E8F0'}`,
                                                                            background: isSelected ? colors[status] + '15' : 'white',
                                                                            color: isSelected ? colors[status] : 'var(--text-muted)',
                                                                            cursor: 'pointer', transition: 'all 0.2s',
                                                                            boxShadow: isSelected ? `0 2px 8px ${colors[status]}25` : 'none'
                                                                        }}
                                                                    >
                                                                        {statusLabel(status)}
                                                                    </button>
                                                                );
                                                            })}
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <input
                                                            className="form-input"
                                                            style={{ fontSize: 13, padding: '8px 12px', background: '#f8fafc', border: '1px solid var(--border-light)' }}
                                                            placeholder="Tambahkan catatan (opsional)..."
                                                            value={records[s.id]?.catatan || ''}
                                                            onChange={e => setRecords(prev => ({
                                                                ...prev,
                                                                [s.id]: { ...prev[s.id], catatan: e.target.value },
                                                            }))}
                                                        />
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </>
                    )}

                    {/* Absensi History */}
                    <div style={{ marginTop: 32 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
                            <div style={{ background: '#f1f5f9', padding: 8, borderRadius: 8, color: '#64748b', display: 'flex' }}>
                                <Clock size={16} />
                            </div>
                            <h3 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>Riwayat Kehadiran (Filter aktif)</h3>
                        </div>
                        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                            <div className="table-wrapper">
                                <table className="data-table">
                                    <thead>
                                        <tr style={{ background: '#f8fafc' }}>
                                            <th>Tanggal</th>
                                            <th>Profil Santri</th>
                                            <th>Kelompok</th>
                                            <th>Sesi</th>
                                            <th>Status</th>
                                            <th>Catatan</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {listLoading ? (
                                            Array.from({ length: 3 }).map((_, i) => (
                                                <tr key={i} style={{ animation: 'pulse 1.5s ease-in-out infinite' }}>
                                                    {Array.from({ length: 6 }).map((_, j) => (
                                                        <td key={j}><div style={{ height: 16, background: '#f1f5f9', borderRadius: 4 }} /></td>
                                                    ))}
                                                </tr>
                                            ))
                                        ) : absensiList.length === 0 ? (
                                            <tr>
                                                <td colSpan={6} style={{ padding: '40px 0' }}>
                                                    <EmptyState message="Belum ada riwayat absensi yang tersimpan pada filter ini." />
                                                </td>
                                            </tr>
                                        ) : absensiList.map(a => (
                                            <tr key={a.id} style={{ transition: 'background 0.15s ease' }}>
                                                <td style={{ fontSize: 13, color: 'var(--text-secondary)', fontWeight: 500 }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                                        <Calendar size={12} style={{ color: 'var(--text-muted)' }} /> {a.tanggal}
                                                    </div>
                                                </td>
                                                <td style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: 14 }}>{a.santri_nama}</td>
                                                <td>
                                                    <span style={{ padding: '4px 8px', background: '#f8fafc', color: '#64748b', borderRadius: 4, fontSize: 12, fontWeight: 600, border: '1px solid #e2e8f0' }}>
                                                        {a.kelompok || 'Belum ada'}
                                                    </span>
                                                </td>
                                                <td>
                                                    <span style={{ textTransform: 'capitalize', fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>
                                                        {a.sesi === 'fajar' ? '🌅 Fajar' : a.sesi === 'pagi' ? '☀️ Pagi' : a.sesi === 'siang' ? '🌞 Siang' : '🌙 Malam'}
                                                    </span>
                                                </td>
                                                <td>
                                                    <Badge variant={statusBadge(a.status)}>{statusLabel(a.status)}</Badge>
                                                </td>
                                                <td>
                                                    {a.catatan ? (
                                                        <span style={{ fontSize: 13, color: 'var(--text-secondary)', display: 'flex', alignItems: 'flex-start', gap: 6 }}>
                                                            <Info size={14} style={{ color: '#94a3b8', marginTop: 2, flexShrink: 0 }} /> {a.catatan}
                                                        </span>
                                                    ) : (
                                                        <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>-</span>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            {listTotalPages > 1 && (
                                <div style={{ padding: '16px 20px', borderTop: '1px solid var(--border-light)', background: '#fefefe' }}>
                                    <Pagination currentPage={listPage} totalPages={listTotalPages} onPageChange={setListPage} total={listTotal} limit={LIMIT} />
                                </div>
                            )}
                        </div>
                    </div>
                </>
            )}

            {tab === 'rekap' && (
                <>
                    <div className="card" style={{ padding: '16px 20px', marginBottom: 24 }}>
                        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                            <div className="form-group" style={{ marginBottom: 0, minWidth: 200 }}>
                                <label className="form-label" style={{ fontWeight: 600 }}>Periode Bulan</label>
                                <input type="month" className="form-input" style={{ background: '#f8fafc' }} value={bulan} onChange={e => setBulan(e.target.value)} />
                            </div>
                            <div className="form-group" style={{ marginBottom: 0, minWidth: 200 }}>
                                <label className="form-label" style={{ fontWeight: 600 }}>Filter Kelompok</label>
                                <input className="form-input" style={{ background: '#f8fafc' }} placeholder="Semua Kelompok" value={kelompok} onChange={e => setKelompok(e.target.value)} />
                            </div>
                        </div>
                    </div>

                    <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                        <div className="table-wrapper">
                            <table className="data-table">
                                <thead>
                                    <tr style={{ background: '#f8fafc' }}>
                                        <th style={{ width: 60, textAlign: 'center' }}>No</th>
                                        <th>Nama Santri</th>
                                        <th>Kelompok</th>
                                        <th style={{ color: 'var(--success)', textAlign: 'center' }}>Hadir</th>
                                        <th style={{ color: 'var(--warning)', textAlign: 'center' }}>Izin</th>
                                        <th style={{ color: '#3B82F6', textAlign: 'center' }}>Sakit</th>
                                        <th style={{ color: 'var(--error)', textAlign: 'center' }}>Alfa</th>
                                        <th style={{ textAlign: 'center' }}>Total Sesi</th>
                                        <th style={{ width: 140 }}>Rasio Kehadiran</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {rekapLoading ? (
                                        Array.from({ length: 5 }).map((_, i) => (
                                            <tr key={i} style={{ animation: 'pulse 1.5s ease-in-out infinite' }}>
                                                {Array.from({ length: 9 }).map((_, j) => (
                                                    <td key={j}><div style={{ height: 16, background: '#f1f5f9', borderRadius: 4 }} /></td>
                                                ))}
                                            </tr>
                                        ))
                                    ) : rekap.length === 0 ? (
                                        <tr>
                                            <td colSpan={9} style={{ padding: '60px 0' }}>
                                                <EmptyState message="Tidak ada data rekapitulasi untuk periode ini." />
                                            </td>
                                        </tr>
                                    ) : rekap.slice((rekapPage - 1) * LIMIT, rekapPage * LIMIT).map((r, i) => {
                                        const pct = r.total > 0 ? Math.round((r.hadir / r.total) * 100) : 0;
                                        const isLow = pct < 50 && pct > 0;
                                        return (
                                            <tr key={r.id} style={{ transition: 'background 0.15s ease' }}>
                                                <td style={{ fontSize: 13, color: 'var(--text-muted)', textAlign: 'center', fontWeight: 500 }}>{(rekapPage - 1) * LIMIT + i + 1}</td>
                                                <td style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: 14 }}>
                                                    {r.nama}
                                                    {isLow && <span title="Kehadiran sangat rendah"><AlertTriangle size={14} style={{ color: 'var(--error)', marginLeft: 8, verticalAlign: 'middle' }} /></span>}
                                                </td>
                                                <td>
                                                    <span style={{ padding: '4px 8px', background: '#f8fafc', color: '#64748b', borderRadius: 4, fontSize: 12, fontWeight: 600, border: '1px solid #e2e8f0' }}>
                                                        {r.kelompok || '-'}
                                                    </span>
                                                </td>
                                                <td style={{ fontWeight: 700, color: 'var(--success)', textAlign: 'center', fontSize: 15 }}>{r.hadir}</td>
                                                <td style={{ fontWeight: 700, color: 'var(--warning)', textAlign: 'center', fontSize: 15 }}>{r.izin}</td>
                                                <td style={{ fontWeight: 700, color: '#3B82F6', textAlign: 'center', fontSize: 15 }}>{r.sakit}</td>
                                                <td style={{ fontWeight: 700, color: 'var(--error)', textAlign: 'center', fontSize: 15 }}>{r.alfa}</td>
                                                <td style={{ textAlign: 'center', fontSize: 13, color: 'var(--text-secondary)', fontWeight: 600 }}>{r.total}</td>
                                                <td>
                                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 700, color: pct >= 75 ? 'var(--success)' : pct >= 50 ? 'var(--warning)' : 'var(--error)' }}>
                                                            <span>{pct}%</span>
                                                            {pct >= 75 ? <CheckCircle size={12} /> : pct >= 50 ? <AlertTriangle size={12} /> : <XCircle size={12} />}
                                                        </div>
                                                        <div style={{ width: '100%', height: 6, background: '#f1f5f9', borderRadius: 3, overflow: 'hidden' }}>
                                                            <div style={{
                                                                width: `${pct}%`, height: '100%',
                                                                background: pct >= 75 ? 'var(--success)' : pct >= 50 ? 'var(--warning)' : 'var(--error)',
                                                                borderRadius: 3, transition: 'width 1s ease-out'
                                                            }} />
                                                        </div>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                        {Math.ceil(rekap.length / LIMIT) > 1 && (
                            <div style={{ padding: '16px 20px', borderTop: '1px solid var(--border-light)', background: '#fefefe' }}>
                                <Pagination
                                    currentPage={rekapPage}
                                    totalPages={Math.ceil(rekap.length / LIMIT)}
                                    onPageChange={setRekapPage}
                                    total={rekap.length}
                                    limit={LIMIT}
                                />
                            </div>
                        )}
                    </div>
                </>
            )}
        </div>
    );
}
