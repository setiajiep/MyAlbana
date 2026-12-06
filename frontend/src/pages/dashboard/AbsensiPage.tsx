import { useEffect, useState } from 'react';
import { absensiService } from '../../services/services';
import { kelasService } from '../../services/kelasService';
import { sesiService } from '../../services/sesiService';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../hooks/useToast';
import { ToastContainer } from '../../components/ui/Toast';
import { statusLabel } from '../../components/ui/Badge';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { ClipboardList, Clock, CalendarDays, Landmark, ArrowLeft, BarChart3, Check } from 'lucide-react';
import type { Santri, RekapAbsensi } from '../../types/models';
import { useNavigate, useSearchParams } from 'react-router-dom';

type AbsenStatus = 'hadir' | 'izin' | 'sakit' | 'alfa';

export function AbsensiPage() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const [tab, setTab] = useState<'input' | 'rekap'>(user?.role === 'santri' ? 'rekap' : 'input');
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
    const [records, setRecords] = useState<Record<number, { status: AbsenStatus; catatan: string }>>({});
    const [saving, setSaving] = useState(false);

    // Rekap state
    const [rekap, setRekap] = useState<RekapAbsensi[]>([]);
    const [bulan, setBulan] = useState(new Date().toISOString().substring(0, 7));
    const [rekapLoading, setRekapLoading] = useState(false);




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
    useEffect(() => { if (tab === 'rekap') fetchRekap(); }, [tab, bulan, kelasId]);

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
            <div style={{ marginBottom: 24 }}>
                <button className="btn btn-ghost btn-sm" onClick={() => navigate(-1)} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px', borderRadius: 12, background: 'var(--surface)', border: '1px solid var(--border-light)', fontSize: 13, fontWeight: 700, boxShadow: 'var(--shadow-xs)' }}>
                    <ArrowLeft size={14} /> Kembali
                </button>
            </div>

            <div className="premium-header">
                <div className="premium-header-content">
                    <div className="premium-header-icon-box">
                        <ClipboardList size={28} />
                    </div>
                    <div className="premium-header-text">
                        <h1 className="premium-header-title">
                            Absensi Kegiatan {searchParams.get('kelas_id') && kelasList.find(k => k.id === kelasId)?.nama_kelas ? ` - ${kelasList.find(k => k.id === kelasId).nama_kelas}` : ''}
                        </h1>
                        <p className="premium-header-subtitle">Kelola kehadiran santri berdasarkan kelas dan sesi waktu dengan rapi.</p>
                    </div>
                </div>
            </div>

            <div style={{ display: 'flex', borderBottom: '2px solid var(--border-light)', marginBottom: 24, gap: 24, padding: '0 4px', overflowX: 'auto' }}>
                {canInput && (
                    <button
                        type="button"
                        onClick={() => setTab('input')}
                        style={{
                            padding: '12px 0 14px 0',
                            fontSize: 15,
                            fontWeight: 700,
                            color: tab === 'input' ? 'var(--primary)' : 'var(--text-secondary)',
                            borderBottom: tab === 'input' ? '3px solid var(--primary)' : '3px solid transparent',
                            marginBottom: -2,
                            transition: 'var(--transition)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            background: 'none',
                            cursor: 'pointer',
                            whiteSpace: 'nowrap'
                        }}
                    >
                        <ClipboardList size={17} /> Input Kehadiran
                    </button>
                )}
                <button
                    type="button"
                    onClick={() => setTab('rekap')}
                    style={{
                        padding: '12px 0 14px 0',
                        fontSize: 15,
                        fontWeight: 700,
                        color: tab === 'rekap' ? 'var(--primary)' : 'var(--text-secondary)',
                        borderBottom: tab === 'rekap' ? '3px solid var(--primary)' : '3px solid transparent',
                        marginBottom: -2,
                        transition: 'var(--transition)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        background: 'none',
                        cursor: 'pointer',
                        whiteSpace: 'nowrap'
                    }}
                >
                    <BarChart3 size={17} /> Rekapitulasi
                </button>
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
                    {tab === 'input' ? (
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

            {tab === 'input' ? (
                <>
                    <div className="card" style={{ padding: '16px 18px', marginBottom: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-secondary)' }}>Set Semua:</span>
                                {(['hadir', 'izin', 'sakit', 'alfa'] as AbsenStatus[]).map(s => (
                                    <button
                                        key={s}
                                        type="button"
                                        className="btn btn-secondary btn-sm"
                                        onClick={() => setAll(s)}
                                        style={{ minHeight: 38, padding: '6px 12px', textTransform: 'capitalize' }}
                                    >
                                        {statusLabel(s)}
                                    </button>
                                ))}
                            </div>
                            <button type="button" className="btn btn-primary" onClick={handleSave} disabled={saving || santriList.length === 0}>
                                <Check size={16} /> {saving ? 'Menyimpan...' : 'Simpan Absensi'}
                            </button>
                        </div>

                        {santriList.length > 0 && (() => {
                            const vals = Object.values(records);
                            const h = vals.filter(v => v.status === 'hadir').length;
                            const iz = vals.filter(v => v.status === 'izin').length;
                            const sk = vals.filter(v => v.status === 'sakit').length;
                            const al = vals.filter(v => v.status === 'alfa').length;
                            return (
                                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', paddingTop: 10, borderTop: '1px solid var(--border-light)', fontSize: 12.5, fontWeight: 700 }}>
                                    <span style={{ padding: '4px 10px', borderRadius: 999, background: '#dcfce7', color: '#166534' }}>Hadir: {h}</span>
                                    <span style={{ padding: '4px 10px', borderRadius: 999, background: '#fef3c7', color: '#92400e' }}>Izin: {iz}</span>
                                    <span style={{ padding: '4px 10px', borderRadius: 999, background: '#dbeafe', color: '#1e40af' }}>Sakit: {sk}</span>
                                    <span style={{ padding: '4px 10px', borderRadius: 999, background: '#fee2e2', color: '#991b1b' }}>Alfa: {al}</span>
                                </div>
                            );
                        })()}
                    </div>

                    <div className="card" style={{ padding: 0, overflow: 'hidden', marginBottom: 32 }}>
                        <div className="table-wrapper">
                            <table className="data-table mobile-cards">
                                <thead>
                                    <tr>
                                        <th style={{ width: 60, textAlign: 'center' }}>No</th>
                                        <th>Nama Santri</th>
                                        <th>Kehadiran</th>
                                        <th>Catatan</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {loading ? (
                                        <tr><td colSpan={4} style={{ textAlign: 'center', padding: 40 }}><LoadingSpinner /></td></tr>
                                    ) : santriList.length === 0 ? (
                                        <tr><td colSpan={4} style={{ textAlign: 'center', padding: 40 }}>Tidak ada santri di kelas ini.</td></tr>
                                    ) : santriList.map((s, i) => {
                                        const activeStyleMap: Record<AbsenStatus, { bg: string; color: string; border: string }> = {
                                            hadir: { bg: '#059669', color: '#fdfefd', border: '#059669' },
                                            izin: { bg: '#d97706', color: '#fdfefd', border: '#d97706' },
                                            sakit: { bg: '#2563eb', color: '#fdfefd', border: '#2563eb' },
                                            alfa: { bg: '#dc2626', color: '#fdfefd', border: '#dc2626' },
                                        };
                                        return (
                                        <tr key={s.id}>
                                            <td data-label="No" style={{ textAlign: 'center' }}>{i + 1}</td>
                                            <td data-label="Nama Santri" style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{s.nama}</td>
                                            <td data-label="Kehadiran">
                                                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                                                    {(['hadir', 'izin', 'sakit', 'alfa'] as AbsenStatus[]).map(status => {
                                                        const isSelected = records[s.id]?.status === status;
                                                        const stColor = activeStyleMap[status];
                                                        return (
                                                            <button
                                                                key={status}
                                                                type="button"
                                                                onClick={() => setRecords(prev => ({ ...prev, [s.id]: { ...prev[s.id], status } }))}
                                                                className="btn btn-sm"
                                                                style={{
                                                                    fontSize: 12,
                                                                    fontWeight: 700,
                                                                    padding: '6px 10px',
                                                                    minHeight: 40,
                                                                    minWidth: 58,
                                                                    background: isSelected ? stColor.bg : 'var(--surface-hover)',
                                                                    color: isSelected ? stColor.color : 'var(--text-secondary)',
                                                                    border: `1px solid ${isSelected ? stColor.border : 'var(--border)'}`,
                                                                }}
                                                            >
                                                                {statusLabel(status)}
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            </td>
                                            <td data-label="Catatan">
                                                <input
                                                    className="form-input"
                                                    style={{ fontSize: 14, padding: '8px 12px', background: 'var(--surface-hover)', width: '100%' }}
                                                    placeholder="Tambah catatan..."
                                                    value={records[s.id]?.catatan || ''}
                                                    onChange={e => setRecords(p => ({ ...p, [s.id]: { ...p[s.id], catatan: e.target.value } }))}
                                                />
                                            </td>
                                        </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </>
            ) : (
                <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                    <div className="table-wrapper">
                        <table className="data-table mobile-cards">
                            <thead>
                                <tr>
                                    <th>Nama Santri</th>
                                    <th style={{ textAlign: 'center' }}>H</th>
                                    <th style={{ textAlign: 'center' }}>I</th>
                                    <th style={{ textAlign: 'center' }}>S</th>
                                    <th style={{ textAlign: 'center' }}>A</th>
                                    <th style={{ width: 140 }}>Persentase</th>
                                </tr>
                            </thead>
                            <tbody>
                                {rekapLoading ? (
                                    <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40 }}>Memuat...</td></tr>
                                ) : rekap.length === 0 ? (
                                    <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40 }}>Data kosong.</td></tr>
                                ) : rekap.map(r => (
                                    <tr key={r.id}>
                                        <td data-label="Nama Santri" style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{r.nama}</td>
                                        <td data-label="Hadir (H)" style={{ textAlign: 'center', color: 'var(--success)', fontWeight: 600 }}>{r.hadir}</td>
                                        <td data-label="Izin (I)" style={{ textAlign: 'center', color: 'var(--warning)', fontWeight: 600 }}>{r.izin}</td>
                                        <td data-label="Sakit (S)" style={{ textAlign: 'center' }}>{r.sakit}</td>
                                        <td data-label="Alfa (A)" style={{ textAlign: 'center', color: 'var(--error)', fontWeight: 600 }}>{r.alfa}</td>
                                        <td data-label="Persentase">
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', justifyContent: 'flex-end' }}>
                                                <div style={{ flex: 1, minWidth: 60, height: 8, background: '#f1f5f9', borderRadius: 4, overflow: 'hidden', border: '1px solid var(--border-light)' }}>
                                                    <div style={{ width: `${r.total > 0 ? (r.hadir / r.total) * 100 : 0}%`, height: '100%', background: 'linear-gradient(90deg, var(--primary) 0%, var(--primary-light) 100%)' }} />
                                                </div>
                                                <span style={{ fontSize: 13, fontWeight: 800, color: 'var(--primary)', minWidth: 40 }}>{r.total > 0 ? Math.round((r.hadir / r.total) * 100) : 0}%</span>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

        </div>
    );
}
