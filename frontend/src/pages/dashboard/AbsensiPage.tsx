import { useEffect, useState } from 'react';
import { absensiService, santriService } from '../../services/services';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../hooks/useToast';
import { ToastContainer } from '../../components/ui/Toast';
import { Badge, statusBadge, statusLabel } from '../../components/ui/Badge';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { Pagination } from '../../components/ui/Pagination';
import { ClipboardList, Save } from 'lucide-react';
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
            <div className="page-header">
                <h1 className="page-title"><ClipboardList size={24} />Absensi</h1>
            </div>

            {/* Tabs */}
            <div className="tabs">
                {(user?.role === 'admin' || user?.role === 'guru') && (
                    <div className={`tab-item ${tab === 'input' ? 'active' : ''}`} onClick={() => setTab('input')}>
                        📝 Input Absensi
                    </div>
                )}
                <div className={`tab-item ${tab === 'rekap' ? 'active' : ''}`} onClick={() => setTab('rekap')}>
                    📊 Rekap Absensi
                </div>
            </div>

            {tab === 'input' && (
                <>
                    {/* Filters */}
                    <div className="card" style={{ padding: 20, marginBottom: 20 }}>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 14 }}>
                            <div className="form-group">
                                <label className="form-label">Tanggal</label>
                                <input type="date" className="form-input" value={tanggal} onChange={e => setTanggal(e.target.value)} />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Sesi</label>
                                <select className="form-input" value={sesi} onChange={e => setSesi(e.target.value as typeof sesi)}>
                                    <option value="fajar">Fajar/Subuh</option>
                                    <option value="pagi">Pagi</option>
                                    <option value="siang">Siang</option>
                                    <option value="malam">Malam</option>
                                </select>
                            </div>
                            <div className="form-group">
                                <label className="form-label">Kelompok</label>
                                <input className="form-input" placeholder="Semua kelompok" value={kelompok} onChange={e => setKelompok(e.target.value)} />
                            </div>
                        </div>
                    </div>

                    {canInput && (
                        <>
                            {/* Quick set buttons */}
                            <div className="card" style={{ padding: 16, marginBottom: 20 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                                    <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>Set semua:</span>
                                    {(['hadir', 'izin', 'sakit', 'alfa'] as AbsenStatus[]).map(s => (
                                        <button key={s} className="btn btn-ghost btn-sm" onClick={() => setAll(s)} style={{ textTransform: 'capitalize' }}>
                                            {statusLabel(s)}
                                        </button>
                                    ))}
                                    <div style={{ marginLeft: 'auto' }}>
                                        <button className="btn btn-primary btn-md" onClick={handleSave} disabled={saving}>
                                            {saving ? <span className="spinner" /> : <><Save size={14} /> Simpan Absensi</>}
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* Santri absensi table */}
                            <div className="card">
                                <div className="table-wrapper">
                                    <table className="data-table">
                                        <thead>
                                            <tr>
                                                <th>No</th>
                                                <th>Nama Santri</th>
                                                <th>Kelompok</th>
                                                <th>Status</th>
                                                <th>Catatan</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {loading ? (
                                                <tr><td colSpan={5} style={{ textAlign: 'center', padding: 40 }}><LoadingSpinner /></td></tr>
                                            ) : santriList.length === 0 ? (
                                                <tr><td colSpan={5} style={{ textAlign: 'center', padding: 40, color: 'var(--text-secondary)' }}>
                                                    Tidak ada santri aktif
                                                </td></tr>
                                            ) : santriList.map((s, i) => (
                                                <tr key={s.id}>
                                                    <td style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{i + 1}</td>
                                                    <td>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                                            <div className="avatar" style={{ width: 28, height: 28, fontSize: 10 }}>
                                                                {s.nama.split(' ').map(n => n[0]).slice(0, 2).join('')}
                                                            </div>
                                                            <span style={{ fontWeight: 500 }}>{s.nama}</span>
                                                        </div>
                                                    </td>
                                                    <td>{s.kelompok || '-'}</td>
                                                    <td>
                                                        <div style={{ display: 'flex', gap: 6 }}>
                                                            {(['hadir', 'izin', 'sakit', 'alfa'] as AbsenStatus[]).map(status => {
                                                                const isSelected = records[s.id]?.status === status;
                                                                const colors: Record<AbsenStatus, string> = {
                                                                    hadir: 'var(--success)', izin: 'var(--warning)',
                                                                    sakit: '#3B82F6', alfa: 'var(--error)',
                                                                };
                                                                return (
                                                                    <button
                                                                        key={status}
                                                                        onClick={() => setRecords(prev => ({ ...prev, [s.id]: { ...prev[s.id], status } }))}
                                                                        style={{
                                                                            padding: '4px 10px', borderRadius: 6, fontSize: 12, fontWeight: 600,
                                                                            border: `1.5px solid ${isSelected ? colors[status] : '#E2E8F0'}`,
                                                                            background: isSelected ? colors[status] + '20' : 'white',
                                                                            color: isSelected ? colors[status] : 'var(--text-secondary)',
                                                                            cursor: 'pointer', transition: 'all 0.15s',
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
                                                            style={{ fontSize: 13, padding: '6px 10px' }}
                                                            placeholder="Catatan (opsional)"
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
                    <div style={{ marginTop: 24 }}>
                        <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>📋 Riwayat Absensi</h3>
                        <div className="card">
                            <div className="table-wrapper">
                                <table className="data-table">
                                    <thead>
                                        <tr>
                                            <th>Tanggal</th>
                                            <th>Santri</th>
                                            <th>Kelompok</th>
                                            <th>Sesi</th>
                                            <th>Status</th>
                                            <th>Catatan</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {listLoading ? (
                                            <tr><td colSpan={6} style={{ textAlign: 'center', padding: 30 }}>Memuat...</td></tr>
                                        ) : absensiList.length === 0 ? (
                                            <tr><td colSpan={6} style={{ textAlign: 'center', padding: 30, color: 'var(--text-secondary)' }}>Belum ada data</td></tr>
                                        ) : absensiList.map(a => (
                                            <tr key={a.id}>
                                                <td style={{ fontSize: 13 }}>{a.tanggal}</td>
                                                <td style={{ fontWeight: 500 }}>{a.santri_nama}</td>
                                                <td>{a.kelompok || '-'}</td>
                                                <td style={{ textTransform: 'capitalize', fontSize: 13 }}>{a.sesi}</td>
                                                <td><Badge variant={statusBadge(a.status)}>{statusLabel(a.status)}</Badge></td>
                                                <td style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{a.catatan || '-'}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            <div style={{ padding: '0 20px' }}>
                                <Pagination currentPage={listPage} totalPages={listTotalPages} onPageChange={setListPage} total={listTotal} limit={LIMIT} />
                            </div>
                        </div>
                    </div>
                </>
            )}

            {tab === 'rekap' && (
                <>
                    <div className="card" style={{ padding: 20, marginBottom: 20 }}>
                        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                            <div className="form-group">
                                <label className="form-label">Bulan</label>
                                <input type="month" className="form-input" value={bulan} onChange={e => setBulan(e.target.value)} />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Kelompok</label>
                                <input className="form-input" placeholder="Semua" value={kelompok} onChange={e => setKelompok(e.target.value)} />
                            </div>
                        </div>
                    </div>

                    <div className="card">
                        <div className="table-wrapper">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>No</th>
                                        <th>Nama Santri</th>
                                        <th>Kelompok</th>
                                        <th style={{ color: 'var(--success)' }}>Hadir</th>
                                        <th style={{ color: 'var(--warning)' }}>Izin</th>
                                        <th style={{ color: '#3B82F6' }}>Sakit</th>
                                        <th style={{ color: 'var(--error)' }}>Alfa</th>
                                        <th>Total</th>
                                        <th>% Hadir</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {rekapLoading ? (
                                        <tr><td colSpan={9} style={{ textAlign: 'center', padding: 30 }}>Memuat...</td></tr>
                                    ) : rekap.length === 0 ? (
                                        <tr><td colSpan={9} style={{ textAlign: 'center', padding: 30, color: 'var(--text-secondary)' }}>Tidak ada data</td></tr>
                                    ) : rekap.slice((rekapPage - 1) * LIMIT, rekapPage * LIMIT).map((r, i) => {
                                        const pct = r.total > 0 ? Math.round((r.hadir / r.total) * 100) : 0;
                                        return (
                                            <tr key={r.id}>
                                                <td style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{(rekapPage - 1) * LIMIT + i + 1}</td>
                                                <td style={{ fontWeight: 500 }}>{r.nama}</td>
                                                <td>{r.kelompok || '-'}</td>
                                                <td style={{ fontWeight: 700, color: 'var(--success)' }}>{r.hadir}</td>
                                                <td style={{ fontWeight: 700, color: 'var(--warning)' }}>{r.izin}</td>
                                                <td style={{ fontWeight: 700, color: '#3B82F6' }}>{r.sakit}</td>
                                                <td style={{ fontWeight: 700, color: 'var(--error)' }}>{r.alfa}</td>
                                                <td>{r.total}</td>
                                                <td>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                                        <div style={{ width: 60, height: 6, background: '#E2E8F0', borderRadius: 3 }}>
                                                            <div style={{
                                                                width: `${pct}%`, height: '100%',
                                                                background: pct >= 75 ? 'var(--success)' : pct >= 50 ? 'var(--warning)' : 'var(--error)',
                                                                borderRadius: 3,
                                                            }} />
                                                        </div>
                                                        <span style={{ fontSize: 13, fontWeight: 600 }}>{pct}%</span>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                        <div style={{ padding: '0 20px' }}>
                            <Pagination
                                currentPage={rekapPage}
                                totalPages={Math.ceil(rekap.length / LIMIT)}
                                onPageChange={setRekapPage}
                                total={rekap.length}
                                limit={LIMIT}
                            />
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
