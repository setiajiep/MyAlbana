import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Calendar, Plus, Trash2, Save, Clock, Search, Sparkles } from 'lucide-react';
import { kelasService } from '../../services/kelasService';
import { guruService } from '../../services/services';
import { sesiService } from '../../services/sesiService';
import { useAuth } from '../../contexts/AuthContext';
import { isFullAdmin } from '../../utils/permissions';
import { useToast } from '../../hooks/useToast';
import { ToastContainer } from '../../components/ui/Toast';
import { Modal } from '../../components/ui/Modal';
import { GenerateJadwalModal } from '../../components/ui/GenerateJadwalModal';
import { Badge } from '../../components/ui/Badge';
import { LoadingSpinner, EmptyState } from '../../components/ui/LoadingSpinner';

const DEFAULT_KELAS_ID = 1;

export function JadwalMengajarPage() {
    const { user } = useAuth();
    const { toasts, addToast, removeToast } = useToast();
    const isAdmin = isFullAdmin(user);

    interface PeriodeItem {
        id: number;
        nama?: string;
        nama_periode?: string;
        tahun?: string | number;
        keterangan?: string;
        nama_kitab?: string;
        status?: string;
        is_active?: number;
        target_sesi_id?: number;
        start_date?: string;
        target_date?: string;
        total_halaman?: number;
    }
    interface SesiItem {
        id: number;
        nama_sesi: string;
        aktif?: number;
        jam_mulai?: string;
        jam_selesai?: string;
    }
    interface GuruItem {
        id: number;
        nama: string;
    }
    interface JadwalItem {
        id: number;
        tanggal: string;
        sesi_id: number;
        nama_sesi?: string;
        guru_id: number;
        nama_guru?: string;
        target_halaman?: string | number;
        catatan?: string;
    }

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [list, setList] = useState<JadwalItem[]>([]);
    const [periodes, setPeriodes] = useState<PeriodeItem[]>([]);
    const [selectedPeriodeId, setSelectedPeriodeId] = useState<string>('');
    const [sesiList, setSesiList] = useState<SesiItem[]>([]);
    const [guruList, setGuruList] = useState<GuruItem[]>([]);
    const [filterMode, setFilterMode] = useState<'upcoming' | 'all'>('upcoming');
    const [search, setSearch] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);
    const [activePeriodeData, setActivePeriodeData] = useState<PeriodeItem | null>(null);
    const [form, setForm] = useState({
        tanggal: new Date().toISOString().split('T')[0],
        sesi_id: 0,
        guru_id: 0,
        target_halaman: '4.36',
        catatan: ''
    });

    const loadData = useCallback(async (periodeOverride?: string) => {
        setLoading(true);
        const paramPeriode = periodeOverride !== undefined ? periodeOverride : selectedPeriodeId;
        try {
            const [pRes, sRes, gRes] = await Promise.all([
                kelasService.getProgress(DEFAULT_KELAS_ID, paramPeriode ? { periode_id: paramPeriode } : undefined).catch(() => ({ data: {} })),
                sesiService.getAll().catch(() => ({ data: [] })),
                guruService.getAll().catch(() => ({ data: [] }))
            ]);

            const loadedPeriodes = pRes?.data?.periodes || [];
            setPeriodes(loadedPeriodes);
            setActivePeriodeData(pRes?.data?.active_periode || null);
            const resolvedPid = paramPeriode || (pRes?.data?.active_periode?.id ? String(pRes.data.active_periode.id) : '');
            if (!paramPeriode && resolvedPid) {
                setSelectedPeriodeId(resolvedPid);
            }

            const activeSesi = (sRes?.data || []).filter((s: SesiItem) => s.aktif);
            setSesiList(activeSesi);
            setGuruList(gRes?.data || []);

            const jmRes = await kelasService.getJadwalMengajar(
                DEFAULT_KELAS_ID,
                resolvedPid ? { periode_id: resolvedPid } : undefined
            ).catch(() => ({ data: [] }));
            setList(jmRes?.data || []);

            setForm(f => ({
                ...f,
                sesi_id: f.sesi_id || activeSesi[0]?.id || 0,
                guru_id: f.guru_id || gRes?.data?.[0]?.id || 0
            }));
        } catch {
            addToast('error', 'Gagal memuat jadwal mengajar');
        } finally {
            setLoading(false);
        }
    }, [selectedPeriodeId, addToast]);

    useEffect(() => { loadData(); }, [loadData]);

    const handleSave = async (e?: FormEvent) => {
        e?.preventDefault();
        setSubmitting(true);
        try {
            const pid = selectedPeriodeId && selectedPeriodeId !== 'all' ? Number(selectedPeriodeId) : undefined;
            await kelasService.addJadwalMengajar(DEFAULT_KELAS_ID, {
                periode_id: pid,
                tanggal: form.tanggal,
                sesi_id: Number(form.sesi_id),
                guru_id: Number(form.guru_id),
                target_halaman: parseFloat(form.target_halaman) || 0,
                catatan: form.catatan || undefined
            });
            addToast('success', 'Jadwal mengajar berhasil disimpan');
            setIsModalOpen(false);
            await loadData();
        } catch {
            addToast('error', 'Gagal menyimpan jadwal mengajar');
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (itemId: number) => {
        if (!confirm('Hapus jadwal mengajar ini?')) return;
        try {
            await kelasService.deleteJadwalMengajar(DEFAULT_KELAS_ID, itemId);
            addToast('success', 'Jadwal mengajar dihapus');
            await loadData();
        } catch {
            addToast('error', 'Gagal menghapus jadwal');
        }
    };

    const todayIso = new Date().toISOString().split('T')[0];
    const formatDateId = (iso?: string) => {
        if (!iso) return '-';
        const d = new Date(iso + 'T00:00:00');
        if (isNaN(d.getTime())) return iso;
        return d.toLocaleDateString('id-ID', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
    };

    const q = search.trim().toLowerCase();
    const filtered = list.filter((j: JadwalItem) => {
        if (filterMode === 'upcoming' && j.tanggal < todayIso) return false;
        if (q && !j.nama_guru?.toLowerCase().includes(q) && !j.nama_sesi?.toLowerCase().includes(q) && !j.tanggal?.includes(q)) return false;
        return true;
    });

    const grouped = filtered.reduce((acc: Record<string, JadwalItem[]>, item: JadwalItem) => {
        if (!acc[item.tanggal]) acc[item.tanggal] = [];
        acc[item.tanggal].push(item);
        return acc;
    }, {});
    const dateKeys = Object.keys(grouped).sort((a, b) => filterMode === 'upcoming' ? a.localeCompare(b) : b.localeCompare(a));

    return (
        <div className="page-content animate-fade-in">
            <ToastContainer toasts={toasts} removeToast={removeToast} />

            <div className="premium-header">
                <div className="premium-header-content">
                    <div className="premium-header-icon-box">
                        <Calendar size={28} />
                    </div>
                    <div className="premium-header-text">
                        <h1 className="premium-header-title">Jadwal Mengajar</h1>
                        <p className="premium-header-subtitle">Jadwal pengajian dewan guru per sesi dan target halaman.</p>
                    </div>
                </div>
                {isAdmin && (
                    <div className="jadwal-header-actions">
                        <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={() => setIsGenerateModalOpen(true)}
                            style={{ borderRadius: 12, padding: '10px 14px', fontWeight: 700, minHeight: 44, flex: '1 1 auto', justifyContent: 'center' }}
                        >
                            <Sparkles size={17} /> Generate Jadwal
                        </button>
                        <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() => setIsModalOpen(true)}
                            style={{ borderRadius: 12, padding: '10px 16px', fontWeight: 700, minHeight: 44, flex: '1 1 auto', justifyContent: 'center' }}
                        >
                            <Plus size={17} /> Tambah Jadwal
                        </button>
                    </div>
                )}
            </div>

            <div className="card jadwal-filter-card" style={{ padding: 14, marginBottom: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="jadwal-tabs">
                    {[
                        { id: 'upcoming' as const, label: 'Hari Ini & Mendatang' },
                        { id: 'all' as const, label: `Semua (${list.length})` }
                    ].map(f => {
                        const active = filterMode === f.id;
                        return (
                            <button
                                key={f.id}
                                type="button"
                                onClick={() => setFilterMode(f.id)}
                                style={{
                                    padding: '8px 14px',
                                    minHeight: 44,
                                    borderRadius: 10,
                                    fontSize: 13,
                                    fontWeight: active ? 700 : 600,
                                    background: active ? 'var(--primary)' : 'var(--surface-hover)',
                                    color: active ? 'var(--ivory)' : 'var(--text-secondary)',
                                    border: `1px solid ${active ? 'var(--primary)' : 'var(--border)'}`,
                                    cursor: 'pointer',
                                    flex: '1 1 auto',
                                    textAlign: 'center',
                                }}
                            >
                                {f.label}
                            </button>
                        );
                    })}
                </div>

                <div className="jadwal-search-row">
                    {periodes.length > 0 && (
                        <select
                            className="form-input jadwal-periode-select"
                            aria-label="Filter Periode"
                            style={{ minHeight: 44, padding: '8px 12px', fontSize: 13, fontWeight: 600 }}
                            value={selectedPeriodeId}
                            onChange={(e) => {
                                const val = e.target.value;
                                setSelectedPeriodeId(val);
                                loadData(val);
                            }}
                        >
                            {periodes.map((p: PeriodeItem) => {
                                const yr = p.tahun || (p.start_date ? p.start_date.slice(0, 4) : '');
                                const shortTitle = p.keterangan || (p.nama_kitab || '').replace(/\s*\(.*?\)/g, '').trim();
                                return (
                                    <option key={p.id} value={String(p.id)}>
                                        {yr ? `${yr} · ` : ''}{shortTitle}{p.status === 'arsip' ? ' (Arsip)' : ''}
                                    </option>
                                );
                            })}
                            <option value="all">Semua Periode</option>
                        </select>
                    )}
                    <div className="jadwal-search-box" style={{ position: 'relative', minWidth: 0 }}>
                        <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                        <input
                            type="search"
                            className="form-input"
                            placeholder="Cari guru, sesi, tanggal..."
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            style={{ paddingLeft: 36, minHeight: 44, width: '100%' }}
                        />
                    </div>
                </div>
            </div>

            {loading ? (
                <LoadingSpinner message="Memuat jadwal mengajar..." />
            ) : dateKeys.length === 0 ? (
                <div className="card" style={{ padding: 24 }}>
                    <EmptyState message="Belum ada jadwal mengajar untuk filter ini." />
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {dateKeys.slice(0, 60).map((tgl) => {
                        const isToday = tgl === todayIso;
                        return (
                            <div key={tgl} className="card" style={{
                                padding: 14,
                                background: isToday ? 'var(--primary-glow)' : 'var(--surface)',
                                border: isToday ? '1.5px solid var(--primary)' : '1px solid var(--border)'
                            }}>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10, gap: 8 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, fontWeight: 800, color: 'var(--text-primary)' }}>
                                        <Clock size={15} style={{ color: 'var(--primary)', flexShrink: 0 }} />
                                        <span>{formatDateId(tgl)}</span>
                                    </div>
                                    {isToday && <Badge variant="success">Hari Ini</Badge>}
                                </div>
                                <div className="jadwal-session-grid">
                                    {grouped[tgl].map((item: JadwalItem) => (
                                        <div key={item.id} style={{
                                            padding: '10px 11px',
                                            borderRadius: 12,
                                            background: isToday ? 'var(--surface)' : 'var(--surface-hover)',
                                            border: '1px solid var(--border-light)',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            gap: 3,
                                            minWidth: 0
                                        }}>
                                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
                                                <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--primary)' }}>{item.nama_sesi}</span>
                                                {isAdmin && (
                                                    <button
                                                        type="button"
                                                        className="btn btn-ghost btn-sm"
                                                        onClick={() => handleDelete(item.id)}
                                                        aria-label="Hapus jadwal"
                                                        style={{ width: 28, height: 28, minWidth: 28, padding: 0, color: 'var(--danger)', borderRadius: 6 }}
                                                    >
                                                        <Trash2 size={13} />
                                                    </button>
                                                )}
                                            </div>
                                            <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)', wordBreak: 'break-word', lineHeight: 1.25 }}>
                                                {item.nama_guru}
                                            </div>
                                            <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontVariantNumeric: 'tabular-nums' }}>
                                                Target: {item.target_halaman} hal
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            <style>{`
                .jadwal-header-actions {
                    display: flex;
                    gap: 10px;
                    flex-wrap: wrap;
                }
                .jadwal-tabs {
                    display: flex;
                    gap: 8px;
                    flex-wrap: wrap;
                }
                .jadwal-search-row {
                    display: flex;
                    gap: 10px;
                    flex-wrap: wrap;
                }
                .jadwal-periode-select {
                    flex: 1 1 220px;
                    min-width: 0;
                    width: 100%;
                }
                .jadwal-search-box {
                    flex: 1 1 220px;
                    width: 100%;
                }
                .jadwal-session-grid {
                    display: grid;
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    gap: 8px;
                }
                @media (min-width: 768px) {
                    .jadwal-tabs {
                        width: fit-content;
                    }
                    .jadwal-session-grid {
                        grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
                        gap: 10px;
                    }
                }
                @media (max-width: 768px) {
                    .jadwal-header-actions {
                        width: 100%;
                    }
                }
            `}</style>

            <Modal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                title="Tambah Jadwal Mengajar"
                footer={
                    <>
                        <button className="btn btn-ghost btn-md" onClick={() => setIsModalOpen(false)}>Batal</button>
                        <button className="btn btn-primary btn-md" onClick={() => handleSave()} disabled={submitting}>
                            <Save size={16} /> Simpan Jadwal
                        </button>
                    </>
                }
            >
                <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div className="grid-2-cols">
                        <div className="form-group">
                            <label className="form-label">Tanggal</label>
                            <input type="date" className="form-input" value={form.tanggal} onChange={e => setForm(f => ({ ...f, tanggal: e.target.value }))} required />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Sesi</label>
                            <select className="form-input" value={form.sesi_id} onChange={e => setForm(f => ({ ...f, sesi_id: parseInt(e.target.value) }))}>
                                {sesiList.map(s => <option key={s.id} value={s.id}>{s.nama_sesi}</option>)}
                            </select>
                        </div>
                    </div>
                    <div className="grid-2-cols">
                        <div className="form-group">
                            <label className="form-label">Dewan Guru</label>
                            <select className="form-input" value={form.guru_id} onChange={e => setForm(f => ({ ...f, guru_id: parseInt(e.target.value) }))}>
                                {guruList.map(g => <option key={g.id} value={g.id}>{g.nama}</option>)}
                            </select>
                        </div>
                        <div className="form-group">
                            <label className="form-label">Target Halaman</label>
                            <input type="number" step="0.01" className="form-input" value={form.target_halaman} onChange={e => setForm(f => ({ ...f, target_halaman: e.target.value }))} required />
                        </div>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Catatan (Opsional)</label>
                        <input className="form-input" value={form.catatan} onChange={e => setForm(f => ({ ...f, catatan: e.target.value }))} placeholder="Catatan sesi" />
                    </div>
                </form>
            </Modal>

            <GenerateJadwalModal
                isOpen={isGenerateModalOpen}
                onClose={() => setIsGenerateModalOpen(false)}
                kelasId={DEFAULT_KELAS_ID}
                periodeId={selectedPeriodeId && selectedPeriodeId !== 'all' ? Number(selectedPeriodeId) : undefined}
                activePeriode={activePeriodeData}
                guruList={guruList}
                sesiList={sesiList}
                onSuccess={async (msg) => {
                    addToast('success', msg);
                    await loadData();
                }}
                onError={(msg) => addToast('error', msg)}
            />
        </div>
    );
}
