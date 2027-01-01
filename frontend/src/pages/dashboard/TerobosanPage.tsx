import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { getErrorMessage } from '../../utils/error';
import { BookMarked, Plus, Trash2, Save, Search, MessageCircle, Edit } from 'lucide-react';
import { kelasService } from '../../services/kelasService';
import { guruService } from '../../services/services';
import { sesiService } from '../../services/sesiService';
import { useAuth } from '../../contexts/AuthContext';
import { canManageTerobosan } from '../../utils/permissions';
import { useToast } from '../../hooks/useToast';
import { ToastContainer } from '../../components/ui/Toast';
import { Modal } from '../../components/ui/Modal';
import { Badge } from '../../components/ui/Badge';
import { LoadingSpinner, EmptyState } from '../../components/ui/LoadingSpinner';

const DEFAULT_KELAS_ID = 1;

export function TerobosanPage() {
    const { user } = useAuth();
    const { toasts, addToast, removeToast } = useToast();
    const canEdit = canManageTerobosan(user);

    interface PeriodeItem {
        id: number;
        nama?: string;
        nama_periode?: string;
        tahun?: string | number;
        start_date?: string;
        keterangan?: string;
        nama_kitab?: string;
        status?: string;
        is_active?: number;
    }
    interface SesiItem {
        id: number;
        nama_sesi: string;
        aktif?: number;
    }
    interface GuruItem {
        id: number;
        nama: string;
    }
    interface TerobosanItem {
        id: number;
        tanggal: string;
        sesi_id: number;
        nama_sesi?: string;
        guru_id: number;
        guru_nama?: string;
        nama_guru?: string;
        guru_whatsapp?: string;
        jilid?: string | number;
        hadits_dari?: string;
        hadits_sampai?: string;
        keterangan?: string;
        [key: string]: unknown;
    }

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [list, setList] = useState<TerobosanItem[]>([]);
    const [periodes, setPeriodes] = useState<PeriodeItem[]>([]);
    const [selectedPeriodeId, setSelectedPeriodeId] = useState<string>('');
    const [sesiList, setSesiList] = useState<SesiItem[]>([]);
    const [guruList, setGuruList] = useState<GuruItem[]>([]);
    const [guruJilidList, setGuruJilidList] = useState<Array<{ jilid?: number | string | null }>>([]);
    const [customJilidOpen, setCustomJilidOpen] = useState(false);
    const [search, setSearch] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingItem, setEditingItem] = useState<TerobosanItem | null>(null);
    const [form, setForm] = useState({
        tanggal: new Date().toISOString().split('T')[0],
        sesi_id: 0,
        guru_id: 0,
        jilid: '1',
        hadits_dari: '',
        hadits_sampai: '',
        keterangan: ''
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
            const resolvedPid = paramPeriode || (pRes?.data?.active_periode?.id ? String(pRes.data.active_periode.id) : '');
            if (!paramPeriode && resolvedPid) {
                setSelectedPeriodeId(resolvedPid);
            }

            const activeSesi = (sRes?.data || []).filter((s: SesiItem) => s.aktif);
            setSesiList(activeSesi);
            setGuruList(gRes?.data || []);
            setGuruJilidList(Array.isArray(pRes?.data?.guru) ? pRes.data.guru : []);

            const tbRes = await kelasService.getTerobosan(
                DEFAULT_KELAS_ID,
                resolvedPid ? { periode_id: resolvedPid } : undefined
            ).catch(() => ({ data: [] }));
            setList(tbRes?.data || []);

            setForm(f => ({
                ...f,
                sesi_id: f.sesi_id || activeSesi[0]?.id || 0,
                guru_id: f.guru_id || gRes?.data?.[0]?.id || 0
            }));
        } catch {
            addToast('error', 'Gagal memuat lembar terobosan');
        } finally {
            setLoading(false);
        }
    }, [selectedPeriodeId, addToast]);

    useEffect(() => { loadData(); }, [loadData]);

    const [sendingWaId, setSendingWaId] = useState<number | null>(null);

    const openAddModal = () => {
        setEditingItem(null);
        setCustomJilidOpen(false);
        setForm({
            tanggal: new Date().toISOString().split('T')[0],
            sesi_id: sesiList[0]?.id || 0,
            guru_id: guruList[0]?.id || 0,
            jilid: '1',
            hadits_dari: '',
            hadits_sampai: '',
            keterangan: ''
        });
        setIsModalOpen(true);
    };

    const openEditModal = (item: TerobosanItem) => {
        setEditingItem(item);
        setCustomJilidOpen(false);
        setForm({
            tanggal: item.tanggal || new Date().toISOString().split('T')[0],
            sesi_id: item.sesi_id || sesiList[0]?.id || 0,
            guru_id: item.guru_id || guruList[0]?.id || 0,
            jilid: String(item.jilid ?? 1),
            hadits_dari: String(item.hadits_dari ?? ''),
            hadits_sampai: String(item.hadits_sampai ?? ''),
            keterangan: item.keterangan || ''
        });
        setIsModalOpen(true);
    };

    const jilidOptions = useMemo(() => {
        let maxJ = 4;
        for (const g of guruJilidList) {
            const j = Number(g?.jilid);
            if (Number.isFinite(j) && j > maxJ) maxJ = j;
        }
        for (const item of list) {
            const j = Number(item?.jilid);
            if (Number.isFinite(j) && j > maxJ) maxJ = j;
        }
        const cur = Number(form.jilid);
        if (Number.isFinite(cur) && cur > maxJ) maxJ = cur;
        return Array.from({ length: Math.min(maxJ, 20) }, (_, i) => i + 1);
    }, [guruJilidList, list, form.jilid]);

    const handleSave = async (e?: FormEvent) => {
        e?.preventDefault();
        setSubmitting(true);
        try {
            const pid = selectedPeriodeId && selectedPeriodeId !== 'all' ? Number(selectedPeriodeId) : undefined;
            const payload = {
                periode_id: pid,
                tanggal: form.tanggal,
                sesi_id: Number(form.sesi_id),
                guru_id: Number(form.guru_id) || undefined,
                jilid: Number(form.jilid) || 1,
                hadits_dari: Number(form.hadits_dari),
                hadits_sampai: Number(form.hadits_sampai),
                keterangan: form.keterangan || undefined
            };
            if (editingItem) {
                await kelasService.updateTerobosan(DEFAULT_KELAS_ID, editingItem.id, payload);
                addToast('success', 'Lembar terobosan berhasil diperbarui');
            } else {
                await kelasService.addTerobosan(DEFAULT_KELAS_ID, payload);
                addToast('success', 'Lembar terobosan berhasil disimpan');
            }

            setIsModalOpen(false);
            setEditingItem(null);
            setForm(f => ({ ...f, hadits_dari: '', hadits_sampai: '', keterangan: '' }));
            await loadData();
        } catch {
            addToast('error', 'Gagal menyimpan lembar terobosan');
        } finally {
            setSubmitting(false);
        }
    };

    const handleSendWa = async (itemId: number) => {
        setSendingWaId(itemId);
        try {
            const res = await kelasService.sendTerobosanWa(DEFAULT_KELAS_ID, itemId);
            addToast('success', res?.message || 'Laporan WA terkirim ke guru');
        } catch (err: unknown) {
            addToast('error', getErrorMessage(err, 'Gagal mengirim WA ke guru'));
        } finally {
            setSendingWaId(null);
        }
    };

    const handleDelete = async (itemId: number) => {
        if (!confirm('Hapus catatan terobosan ini?')) return;
        try {
            await kelasService.deleteTerobosan(DEFAULT_KELAS_ID, itemId);
            addToast('success', 'Catatan terobosan dihapus');
            await loadData();
        } catch {
            addToast('error', 'Gagal menghapus terobosan');
        }
    };

    const formatDateId = (iso?: string) => {
        if (!iso) return '-';
        const d = new Date(iso + 'T00:00:00');
        if (isNaN(d.getTime())) return iso;
        return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
    };

    const q = search.trim().toLowerCase();
    const filtered = list.filter((t: TerobosanItem) =>
        !q ||
        t.nama_guru?.toLowerCase().includes(q) ||
        t.keterangan?.toLowerCase().includes(q) ||
        String(t.hadits_dari).includes(q) ||
        String(t.hadits_sampai).includes(q)
    );

    return (
        <div className="page-content animate-fade-in">
            <ToastContainer toasts={toasts} removeToast={removeToast} />

            <div className="premium-header">
                <div className="premium-header-content">
                    <div className="premium-header-icon-box">
                        <BookMarked size={28} />
                    </div>
                    <div className="premium-header-text">
                        <h1 className="premium-header-title">Lembar Terobosan</h1>
                        <p className="premium-header-subtitle">Catatan capaian nomor hadits per jilid dan sesi pengajian.</p>
                    </div>
                </div>
                {canEdit && (
                    <button className="btn btn-primary" onClick={openAddModal} style={{ borderRadius: 14, padding: '12px 20px', fontWeight: 700, minHeight: 44 }}>
                        <Plus size={18} /> Catat Terobosan
                    </button>
                )}
            </div>

            <div className="card" style={{ padding: '14px 16px', marginBottom: 18, display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
                <div style={{ position: 'relative', flex: '1 1 220px', minWidth: 0 }}>
                    <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                    <input
                        type="search"
                        className="form-input"
                        placeholder="Cari guru, nomor hadits, atau keterangan bab..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        style={{ paddingLeft: 36, minHeight: 40 }}
                    />
                </div>
                {periodes.length > 0 && (
                    <select
                        className="form-input"
                        style={{ width: 'auto', minWidth: 0, maxWidth: '100%', minHeight: 40, padding: '6px 12px', fontSize: 13, fontWeight: 600 }}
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
            </div>

            {loading ? (
                <LoadingSpinner message="Memuat lembar terobosan..." />
            ) : filtered.length === 0 ? (
                <div className="card" style={{ padding: 24 }}>
                    <EmptyState message="Belum ada catatan lembar terobosan pada periode ini." />
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {filtered.map((t: TerobosanItem) => (
                        <div key={t.id} className="card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                    <Badge variant="success">Jilid {t.jilid}</Badge>
                                    <span style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-primary)' }}>{t.nama_guru}</span>
                                    <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                                        {formatDateId(t.tanggal)} · {t.nama_sesi}
                                    </span>
                                </div>
                                <Badge variant="info" style={{ whiteSpace: 'nowrap', flexShrink: 0 }}>
                                    Hadits {t.hadits_dari} – {t.hadits_sampai}
                                </Badge>
                            </div>
                            {t.keterangan && (
                                <div style={{
                                    fontSize: 13,
                                    color: 'var(--text-secondary)',
                                    padding: '10px 12px',
                                    borderRadius: 10,
                                    background: 'var(--surface-hover)',
                                    border: '1px solid var(--border-light)'
                                }}>
                                    {t.keterangan}
                                </div>
                            )}
                            {(t.guru_whatsapp || canEdit) && (
                                <div style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    gap: 8,
                                    paddingTop: 8,
                                    borderTop: '1px solid var(--border-light)'
                                }}>
                                    <div>
                                        {t.guru_whatsapp && (
                                            <button
                                                type="button"
                                                className="btn btn-ghost btn-sm"
                                                disabled={sendingWaId === t.id}
                                                onClick={() => handleSendWa(t.id)}
                                                title="Kirim WA via Gateway OTP"
                                                style={{
                                                    height: 36, padding: '0 12px', gap: 6,
                                                    color: 'var(--primary)', border: '1px solid var(--border)',
                                                    borderRadius: 10, fontSize: 12, fontWeight: 700,
                                                    display: 'inline-flex', alignItems: 'center',
                                                    whiteSpace: 'nowrap'
                                                }}
                                            >
                                                <MessageCircle size={14} /> {sendingWaId === t.id ? 'Mengirim...' : 'Kirim Terobosan'}
                                            </button>
                                        )}
                                    </div>
                                    {canEdit && (
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0, marginLeft: 'auto' }}>
                                            <button
                                                type="button"
                                                className="btn btn-ghost btn-sm"
                                                onClick={() => openEditModal(t)}
                                                aria-label="Edit terobosan"
                                                style={{ width: 36, height: 36, padding: 0, color: 'var(--primary)' }}
                                            >
                                                <Edit size={15} />
                                            </button>
                                            <button
                                                type="button"
                                                className="btn btn-ghost btn-sm"
                                                onClick={() => handleDelete(t.id)}
                                                aria-label="Hapus terobosan"
                                                style={{ width: 36, height: 36, padding: 0, color: 'var(--danger)' }}
                                            >
                                                <Trash2 size={15} />
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}

            <Modal
                isOpen={isModalOpen}
                onClose={() => { setIsModalOpen(false); setEditingItem(null); }}
                title={editingItem ? 'Edit Lembar Terobosan' : 'Catat Lembar Terobosan'}
                footer={
                    <>
                        <button className="btn btn-ghost btn-md" onClick={() => { setIsModalOpen(false); setEditingItem(null); }}>Batal</button>
                        <button className="btn btn-primary btn-md" onClick={() => handleSave()} disabled={submitting}>
                            <Save size={16} /> {editingItem ? 'Simpan Perubahan' : 'Simpan Terobosan'}
                        </button>
                    </>
                }
            >
                <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div className="grid-2-cols">
                        <div className="form-group">
                            <label className="form-label">Tanggal</label>
                            <input type="date" className="form-input" value={form.tanggal} onChange={e => setForm(f => ({ ...f, tanggal: e.target.value }))} required style={{ minHeight: 44 }} />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Dewan Guru</label>
                            <select className="form-input" value={form.guru_id} onChange={e => setForm(f => ({ ...f, guru_id: parseInt(e.target.value) }))} style={{ minHeight: 44 }}>
                                {guruList.map(g => <option key={g.id} value={g.id}>{g.nama}</option>)}
                            </select>
                        </div>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Sesi</label>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(76px, 1fr))', gap: 8 }}>
                            {sesiList.map(s => {
                                const active = Number(form.sesi_id) === s.id;
                                return (
                                    <button
                                        key={s.id}
                                        type="button"
                                        className={`btn ${active ? 'btn-primary' : 'btn-ghost'}`}
                                        onClick={() => setForm(f => ({ ...f, sesi_id: s.id }))}
                                        style={{
                                            minHeight: 44,
                                            justifyContent: 'center',
                                            fontWeight: active ? 700 : 600,
                                            border: active ? '1px solid var(--primary)' : '1px solid var(--border)',
                                        }}
                                    >
                                        {s.nama_sesi}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Jilid</label>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                            {jilidOptions.map(num => {
                                const active = String(form.jilid) === String(num);
                                return (
                                    <button
                                        key={num}
                                        type="button"
                                        className={`btn ${active ? 'btn-primary' : 'btn-ghost'}`}
                                        onClick={() => { setCustomJilidOpen(false); setForm(f => ({ ...f, jilid: String(num) })); }}
                                        style={{
                                            minWidth: 48,
                                            minHeight: 44,
                                            padding: '0 14px',
                                            justifyContent: 'center',
                                            fontWeight: active ? 700 : 600,
                                            border: active ? '1px solid var(--primary)' : '1px solid var(--border)',
                                        }}
                                    >
                                        {num}
                                    </button>
                                );
                            })}
                            <button
                                type="button"
                                className={`btn ${customJilidOpen ? 'btn-primary' : 'btn-ghost'}`}
                                aria-label="Isi nomor jilid lain"
                                onClick={() => setCustomJilidOpen(v => !v)}
                                style={{
                                    minWidth: 44,
                                    minHeight: 44,
                                    padding: '0 12px',
                                    justifyContent: 'center',
                                    border: '1px solid var(--border)',
                                }}
                            >
                                +
                            </button>
                        </div>
                        {customJilidOpen && (
                            <input
                                type="number"
                                min="1"
                                className="form-input"
                                placeholder="Nomor jilid lain"
                                value={form.jilid}
                                onChange={e => setForm(f => ({ ...f, jilid: e.target.value }))}
                                style={{ marginTop: 8, minHeight: 44, maxWidth: 160 }}
                            />
                        )}
                    </div>
                    <div className="grid-2-cols">
                        <div className="form-group">
                            <label className="form-label">Dari Hadits No.</label>
                            <input type="number" className="form-input" value={form.hadits_dari} onChange={e => setForm(f => ({ ...f, hadits_dari: e.target.value }))} placeholder="1394" required />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Sampai Hadits No.</label>
                            <input type="number" className="form-input" value={form.hadits_sampai} onChange={e => setForm(f => ({ ...f, hadits_sampai: e.target.value }))} placeholder="1415" required />
                        </div>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Keterangan / Bab</label>
                        <textarea className="form-input" rows={2} value={form.keterangan} onChange={e => setForm(f => ({ ...f, keterangan: e.target.value }))} placeholder="Nama bab / hadits" />
                    </div>
                </form>
            </Modal>
        </div>
    );
}
