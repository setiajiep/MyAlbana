import { useEffect, useState, type FormEvent, type MouseEvent } from 'react';
import { jurnalService, kitabService } from '../../services/services';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../hooks/useToast';
import { ToastContainer } from '../../components/ui/Toast';
import { Modal, ConfirmDialog } from '../../components/ui/Modal';
import { Pagination } from '../../components/ui/Pagination';
import { EmptyState } from '../../components/ui/LoadingSpinner';
import { Plus, Edit, Trash2, BookMarked, Calendar, Clock, BookOpen, Hash, X } from 'lucide-react';
import type { JurnalPengajian, Kitab, KitabJilid } from '../../types/models';

export function JurnalPengajianPage() {
    const { user } = useAuth();
    const [list, setList] = useState<JurnalPengajian[]>([]);
    const [kitabList, setKitabList] = useState<Kitab[]>([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [total, setTotal] = useState(0);
    const [totalPages, setTotalPages] = useState(1);
    const [modalOpen, setModalOpen] = useState(false);
    const [editTarget, setEditTarget] = useState<JurnalPengajian | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<JurnalPengajian | null>(null);
    const [deleteLoading, setDeleteLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const { toasts, addToast, removeToast } = useToast();
    const LIMIT = 10;

    // Filter state
    const [filterTanggal, setFilterTanggal] = useState('');
    const [filterSesi, setFilterSesi] = useState('');

    // Form state
    const [form, setForm] = useState({
        tanggal: new Date().toISOString().split('T')[0],
        sesi: 'pagi' as 'fajar' | 'pagi' | 'siang' | 'malam',
        kitab_id: 0,
        jilid_id: null as number | null,
        batas_halaman: 1,
        catatan: '',
    });

    const [jilidOptions, setJilidOptions] = useState<KitabJilid[]>([]);

    const canInput = user?.role === 'admin' || user?.role === 'guru';
    const canDelete = user?.role === 'admin';

    const fetchData = async () => {
        setLoading(true);
        try {
            const params: Record<string, string | number> = { page, limit: LIMIT };
            if (filterTanggal) params.tanggal = filterTanggal;
            if (filterSesi) params.sesi = filterSesi;
            const res = await jurnalService.getAll(params);
            setList(res.data || []);
            setTotal(res.meta?.total || 0);
            setTotalPages(res.meta?.totalPages || 1);
        } catch { addToast('error', 'Gagal memuat jurnal'); }
        finally { setLoading(false); }
    };

    const fetchKitab = async () => {
        const res = await kitabService.getAll({ limit: 100 });
        setKitabList(res.data || []);
        if (res.data?.length > 0 && form.kitab_id === 0) {
            setForm(p => ({ ...p, kitab_id: res.data[0].id }));
            setJilidOptions(res.data[0].jilid || []);
        }
    };

    useEffect(() => { fetchData(); }, [page, filterTanggal, filterSesi]);
    useEffect(() => { fetchKitab(); }, []);

    const updateKitab = (kitab_id: number) => {
        const k = kitabList.find(k => k.id === kitab_id);
        setJilidOptions(k?.jilid || []);
        setForm(p => ({ ...p, kitab_id, jilid_id: k?.jilid?.[0]?.id || null }));
    };

    const openCreate = () => {
        setEditTarget(null);
        setForm({
            tanggal: new Date().toISOString().split('T')[0],
            sesi: 'pagi', kitab_id: kitabList[0]?.id || 0, jilid_id: kitabList[0]?.jilid?.[0]?.id || null,
            batas_halaman: 1, catatan: '',
        });
        setJilidOptions(kitabList[0]?.jilid || []);
        setModalOpen(true);
    };

    const openEdit = (j: JurnalPengajian) => {
        setEditTarget(j);
        const k = kitabList.find(k => k.id === j.kitab_id);
        setJilidOptions(k?.jilid || []);
        setForm({
            tanggal: j.tanggal, sesi: j.sesi,
            kitab_id: j.kitab_id || 0, jilid_id: j.jilid_id,
            batas_halaman: j.batas_halaman, catatan: j.catatan || '',
        });
        setModalOpen(true);
    };

    const handleSave = async (e: FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            if (editTarget) {
                await jurnalService.update(editTarget.id, form);
                addToast('success', 'Jurnal berhasil diperbarui');
            } else {
                await jurnalService.create(form);
                addToast('success', 'Jurnal berhasil ditambahkan');
            }
            setModalOpen(false);
            fetchData();
        } catch { addToast('error', 'Gagal menyimpan jurnal'); }
        finally { setSaving(false); }
    };

    const handleDelete = async () => {
        if (!deleteTarget) return;
        setDeleteLoading(true);
        try {
            await jurnalService.delete(deleteTarget.id);
            addToast('success', 'Jurnal berhasil dihapus');
            setDeleteTarget(null);
            fetchData();
        } catch { addToast('error', 'Gagal menghapus'); }
        finally { setDeleteLoading(false); }
    };

    return (
        <div className="page-content">
            <ToastContainer toasts={toasts} removeToast={removeToast} />
            <div className="page-header" style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                    <h1 className="page-title" style={{ fontSize: 24, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{ background: 'var(--primary-glow)', padding: 8, borderRadius: 10, color: 'var(--primary)', display: 'flex' }}>
                            <BookMarked size={20} />
                        </div>
                        Jurnal Pengajian
                    </h1>
                    <p style={{ color: 'var(--text-secondary)', marginTop: 6, fontSize: 14 }}>
                        Kelola catatan progres pengajian kitab dan jurnal harian guru.
                    </p>
                </div>
                {canInput && (
                    <button className="btn btn-primary" onClick={openCreate} style={{ boxShadow: '0 4px 12px rgba(59, 130, 246, 0.25)' }}>
                        <Plus size={16} /> <span style={{ fontWeight: 600 }}>Tambah Jurnal</span>
                    </button>
                )}
            </div>

            {/* Filters */}
            <div className="card" style={{ padding: '16px 20px', marginBottom: 24, display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'flex-end', background: '#f8fafc', border: '1px solid var(--border-light)' }}>
                <div className="form-group" style={{ marginBottom: 0, flex: 1, minWidth: 200 }}>
                    <label className="form-label" style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Calendar size={14} style={{ color: 'var(--primary)' }} /> Tanggal Pengajian
                    </label>
                    <input type="date" className="form-input" style={{ background: 'white' }} value={filterTanggal} onChange={e => { setFilterTanggal(e.target.value); setPage(1); }} />
                </div>
                <div className="form-group" style={{ marginBottom: 0, flex: 1, minWidth: 200 }}>
                    <label className="form-label" style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Clock size={14} style={{ color: 'var(--primary)' }} /> Filter Sesi Waktu
                    </label>
                    <select className="form-input" style={{ background: 'white' }} value={filterSesi} onChange={e => { setFilterSesi(e.target.value); setPage(1); }}>
                        <option value="">Semua Sesi Waktu</option>
                        <option value="fajar">🌅 Fajar / Subuh</option>
                        <option value="pagi">☀️ Pagi</option>
                        <option value="siang">🌞 Siang</option>
                        <option value="malam">🌙 Malam</option>
                    </select>
                </div>
                {(filterTanggal || filterSesi) && (
                    <button className="btn btn-ghost" onClick={() => { setFilterTanggal(''); setFilterSesi(''); }} style={{ color: 'var(--error)', background: '#fee2e2' }}>
                        <X size={16} /> Clear Filters
                    </button>
                )}
            </div>

            {/* Table */}
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <div className="table-wrapper">
                    <table className="data-table">
                        <thead>
                            <tr style={{ background: '#f8fafc' }}>
                                <th style={{ width: 60, textAlign: 'center' }}>No</th>
                                <th>Informasi Sesi</th>
                                <th>Guru Pengajar</th>
                                <th>Kitab & Jilid</th>
                                <th style={{ width: 120 }}>Progres</th>
                                <th>Catatan Jurnal</th>
                                {canInput && <th style={{ width: 100, textAlign: 'right' }}>Aksi</th>}
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                Array.from({ length: 5 }).map((_, i) => (
                                    <tr key={i} style={{ animation: 'pulse 1.5s ease-in-out infinite' }}>
                                        {Array.from({ length: (canInput ? 7 : 6) }).map((_, j) => (
                                            <td key={j}><div style={{ height: 16, background: '#f1f5f9', borderRadius: 4 }} /></td>
                                        ))}
                                    </tr>
                                ))
                            ) : list.length === 0 ? (
                                <tr>
                                    <td colSpan={canInput ? 7 : 6} style={{ padding: '60px 0' }}>
                                        <EmptyState message="Tidak ada jurnal pengajian ditemukan." />
                                    </td>
                                </tr>
                            ) : list.map((j, i) => (
                                <tr key={j.id} style={{ transition: 'background 0.15s ease' }}>
                                    <td style={{ fontSize: 13, color: 'var(--text-muted)', textAlign: 'center', fontWeight: 500 }}>{(page - 1) * LIMIT + i + 1}</td>
                                    <td>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                                            <span style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: 14 }}>{j.tanggal}</span>
                                            <span style={{
                                                fontSize: 12, padding: '2px 8px', borderRadius: 6, display: 'inline-block', alignSelf: 'flex-start',
                                                background: '#f1f5f9', color: '#64748b', fontWeight: 600, textTransform: 'capitalize',
                                                border: '1px solid #e2e8f0'
                                            }}>{j.sesi}</span>
                                        </div>
                                    </td>
                                    <td>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                            {j.guru_nama ? (
                                                <>
                                                    <div style={{
                                                        width: 32, height: 32, borderRadius: 10,
                                                        background: 'linear-gradient(135deg, #e0e7ff 0%, #c7d2fe 100%)',
                                                        color: '#4338ca', fontWeight: 700, fontSize: 12,
                                                        display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
                                                    }}>
                                                        {j.guru_nama.split(' ').map(n => n[0]).slice(0, 2).join('')}
                                                    </div>
                                                    <span style={{ fontWeight: 600, fontSize: 14 }}>{j.guru_nama}</span>
                                                </>
                                            ) : <span style={{ color: 'var(--text-muted)' }}>-</span>}
                                        </div>
                                    </td>
                                    <td>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                                            <span style={{ fontWeight: 600, color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: 6, fontSize: 14 }}>
                                                <BookOpen size={14} style={{ color: '#94a3b8' }} /> {j.nama_kitab || '-'}
                                            </span>
                                            <span style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 4 }}>
                                                <span style={{ padding: '2px 6px', background: '#f8fafc', border: '1px solid var(--border-light)', borderRadius: 4, fontWeight: 500 }}>
                                                    {j.nomor_jilid ? `Jilid ${j.nomor_jilid}` : 'Tanpa Jilid'}
                                                </span>
                                            </span>
                                        </div>
                                    </td>
                                    <td>
                                        <div style={{
                                            padding: '4px 10px', borderRadius: 6, display: 'inline-flex', alignItems: 'center', gap: 6,
                                            background: '#f0fdf4', color: '#166534', border: '1px solid #bbf7d0',
                                            fontSize: 13, fontWeight: 700,
                                        }}>
                                            <Hash size={12} /> Hal. {j.batas_halaman}
                                        </div>
                                    </td>
                                    <td>
                                        {j.catatan ? (
                                            <div style={{
                                                fontSize: 13, color: 'var(--text-secondary)', maxWidth: 220, position: 'relative',
                                                padding: '6px 10px', background: '#f8fafc', borderRadius: 6, border: '1px dashed #cbd5e1'
                                            }} title={j.catatan}>
                                                {j.catatan.length > 50 ? j.catatan.substring(0, 50) + '...' : j.catatan}
                                            </div>
                                        ) : <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>-</span>}
                                    </td>
                                    {canInput && (
                                        <td style={{ textAlign: 'right' }}>
                                            <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                                                <button className="btn btn-ghost btn-sm" onClick={() => openEdit(j)} title="Edit Jurnal" style={{ padding: 6 }}>
                                                    <Edit size={16} />
                                                </button>
                                                {canDelete && (
                                                    <button className="btn btn-ghost btn-sm" onClick={() => setDeleteTarget(j)} title="Hapus Jurnal" style={{ color: 'var(--error)', padding: 6 }}>
                                                        <Trash2 size={16} />
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    )}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                {totalPages > 1 && (
                    <div style={{ padding: '16px 20px', borderTop: '1px solid var(--border-light)', background: '#fefefe' }}>
                        <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} total={total} limit={LIMIT} />
                    </div>
                )}
            </div>

            {/* Modal */}
            <Modal
                isOpen={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editTarget ? 'Edit Jurnal' : 'Tambah Jurnal Pengajian'}
                size="md"
                footer={
                    <>
                        <button className="btn btn-ghost btn-md" onClick={() => setModalOpen(false)}>Batal</button>
                        <button className="btn btn-primary btn-md" onClick={handleSave as unknown as (e: MouseEvent<HTMLButtonElement>) => void} disabled={saving}>
                            {saving ? <span className="spinner" /> : 'Simpan'}
                        </button>
                    </>
                }
            >
                <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 16 }}>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label form-required" style={{ fontWeight: 600 }}>Tanggal</label>
                            <input type="date" className="form-input" style={{ background: '#f8fafc' }} value={form.tanggal} onChange={e => setForm(p => ({ ...p, tanggal: e.target.value }))} required />
                        </div>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label form-required" style={{ fontWeight: 600 }}>Sesi</label>
                            <select className="form-input" style={{ background: '#f8fafc' }} value={form.sesi} onChange={e => setForm(p => ({ ...p, sesi: e.target.value as typeof form.sesi }))}>
                                <option value="fajar">🌅 Fajar / Subuh</option>
                                <option value="pagi">☀️ Pagi</option>
                                <option value="siang">🌞 Siang</option>
                                <option value="malam">🌙 Malam</option>
                            </select>
                        </div>
                    </div>

                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label form-required" style={{ fontWeight: 600 }}>Kitab yang diajarkan</label>
                        <select className="form-input" style={{ background: '#f8fafc', fontWeight: 500 }} value={form.kitab_id} onChange={e => updateKitab(parseInt(e.target.value))}>
                            {kitabList.map(k => <option key={k.id} value={k.id}>{k.nama_kitab}</option>)}
                        </select>
                    </div>

                    {jilidOptions.length > 0 && (
                        <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label" style={{ fontWeight: 600 }}>Jilid (Opsional)</label>
                            <select className="form-input" style={{ background: '#f8fafc' }} value={form.jilid_id || ''} onChange={e => setForm(p => ({ ...p, jilid_id: parseInt(e.target.value) || null }))}>
                                <option value="">Pilih Jilid (Jika ada)</option>
                                {jilidOptions.map(j => <option key={j.id} value={j.id}>Jilid {j.nomor_jilid} • Hal. {j.halaman_awal} – {j.halaman_akhir}</option>)}
                            </select>
                        </div>
                    )}

                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label form-required" style={{ fontWeight: 600 }}>Terakhir s.d Halaman</label>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <input
                                type="number" min={1} className="form-input" style={{ background: '#f8fafc', maxWidth: 120, fontSize: 16, fontWeight: 700 }} value={form.batas_halaman}
                                onChange={e => setForm(p => ({ ...p, batas_halaman: parseInt(e.target.value) || 1 }))}
                                required
                            />
                            <span className="form-helper" style={{ margin: 0, marginTop: 4, color: 'var(--text-secondary)' }}>
                                Masukkan halaman maksimal yang dicapai santri
                            </span>
                        </div>
                    </div>

                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label" style={{ fontWeight: 600 }}>Catatan Tambahan</label>
                        <textarea
                            className="form-input" rows={3} style={{ background: '#f8fafc', resize: 'vertical' }} value={form.catatan}
                            onChange={e => setForm(p => ({ ...p, catatan: e.target.value }))}
                            placeholder="Tuliskan catatan kemajuan atau kendala (opsional)..."
                        />
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                isOpen={!!deleteTarget}
                title="Hapus Jurnal"
                message={`Yakin ingin menghapus jurnal tanggal ${deleteTarget?.tanggal}?`}
                onConfirm={handleDelete}
                onCancel={() => setDeleteTarget(null)}
                confirmText="Hapus"
                loading={deleteLoading}
            />
        </div>
    );
}
