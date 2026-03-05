import { useEffect, useState, type FormEvent, type MouseEvent } from 'react';
import { jurnalService, kitabService } from '../../services/services';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../hooks/useToast';
import { ToastContainer } from '../../components/ui/Toast';
import { Modal, ConfirmDialog } from '../../components/ui/Modal';
import { Pagination } from '../../components/ui/Pagination';
import { EmptyState } from '../../components/ui/LoadingSpinner';
import { Plus, Edit, Trash2, BookMarked } from 'lucide-react';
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
            <div className="page-header">
                <h1 className="page-title"><BookMarked size={24} />Jurnal Pengajian</h1>
                {canInput && (
                    <button className="btn btn-primary btn-md" onClick={openCreate}><Plus size={16} />Tambah Jurnal</button>
                )}
            </div>

            {/* Filters */}
            <div className="card" style={{ padding: 20, marginBottom: 20 }}>
                <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                    <div className="form-group" style={{ flex: 1, minWidth: 160 }}>
                        <label className="form-label">Tanggal</label>
                        <input type="date" className="form-input" value={filterTanggal} onChange={e => { setFilterTanggal(e.target.value); setPage(1); }} />
                    </div>
                    <div className="form-group" style={{ minWidth: 160 }}>
                        <label className="form-label">Sesi</label>
                        <select className="form-input" value={filterSesi} onChange={e => { setFilterSesi(e.target.value); setPage(1); }}>
                            <option value="">Semua Sesi</option>
                            <option value="fajar">Fajar</option>
                            <option value="pagi">Pagi</option>
                            <option value="siang">Siang</option>
                            <option value="malam">Malam</option>
                        </select>
                    </div>
                    {(filterTanggal || filterSesi) && (
                        <div style={{ alignSelf: 'flex-end', paddingBottom: 0 }}>
                            <button className="btn btn-ghost btn-sm" onClick={() => { setFilterTanggal(''); setFilterSesi(''); }}>
                                Reset Filter
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Table */}
            <div className="card">
                <div className="table-wrapper">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>No</th>
                                <th>Tanggal</th>
                                <th>Sesi</th>
                                <th>Guru</th>
                                <th>Kitab</th>
                                <th>Jilid</th>
                                <th>Hal. Terakhir</th>
                                <th>Catatan</th>
                                {canInput && <th>Aksi</th>}
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                Array.from({ length: 5 }).map((_, i) => (
                                    <tr key={i}>
                                        {Array.from({ length: 9 }).map((_, j) => (
                                            <td key={j}><div style={{ height: 16, background: '#E2E8F0', borderRadius: 4 }} /></td>
                                        ))}
                                    </tr>
                                ))
                            ) : list.length === 0 ? (
                                <tr><td colSpan={9}><EmptyState message="Tidak ada jurnal" /></td></tr>
                            ) : list.map((j, i) => (
                                <tr key={j.id}>
                                    <td style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{(page - 1) * LIMIT + i + 1}</td>
                                    <td style={{ fontSize: 13, fontWeight: 500 }}>{j.tanggal}</td>
                                    <td>
                                        <span style={{
                                            fontSize: 12, padding: '2px 8px', borderRadius: 10,
                                            background: '#EDE9FE', color: '#5B21B6', fontWeight: 600, textTransform: 'capitalize',
                                        }}>{j.sesi}</span>
                                    </td>
                                    <td style={{ fontSize: 13 }}>{j.guru_nama || '-'}</td>
                                    <td style={{ fontWeight: 600 }}>{j.nama_kitab || '-'}</td>
                                    <td style={{ fontSize: 13 }}>{j.nomor_jilid ? `Jilid ${j.nomor_jilid}` : '-'}</td>
                                    <td>
                                        <span style={{
                                            padding: '3px 10px', borderRadius: 10,
                                            background: 'var(--primary-light)', color: 'var(--primary)',
                                            fontSize: 13, fontWeight: 700,
                                        }}>Hal. {j.batas_halaman}</span>
                                    </td>
                                    <td style={{ fontSize: 13, color: 'var(--text-secondary)', maxWidth: 160 }}>
                                        {j.catatan ? (
                                            <span title={j.catatan}>
                                                {j.catatan.length > 40 ? j.catatan.substring(0, 40) + '...' : j.catatan}
                                            </span>
                                        ) : '-'}
                                    </td>
                                    {canInput && (
                                        <td>
                                            <div style={{ display: 'flex', gap: 6 }}>
                                                <button className="btn btn-ghost btn-sm" onClick={() => openEdit(j)}><Edit size={14} /></button>
                                                {canDelete && (
                                                    <button className="btn btn-danger btn-sm" onClick={() => setDeleteTarget(j)}><Trash2 size={14} /></button>
                                                )}
                                            </div>
                                        </td>
                                    )}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <div style={{ padding: '0 20px' }}>
                    <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} total={total} limit={LIMIT} />
                </div>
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
                <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                        <div className="form-group">
                            <label className="form-label form-required">Tanggal</label>
                            <input type="date" className="form-input" value={form.tanggal} onChange={e => setForm(p => ({ ...p, tanggal: e.target.value }))} required />
                        </div>
                        <div className="form-group">
                            <label className="form-label form-required">Sesi</label>
                            <select className="form-input" value={form.sesi} onChange={e => setForm(p => ({ ...p, sesi: e.target.value as typeof form.sesi }))}>
                                <option value="fajar">Fajar/Subuh</option>
                                <option value="pagi">Pagi</option>
                                <option value="siang">Siang</option>
                                <option value="malam">Malam</option>
                            </select>
                        </div>
                    </div>
                    <div className="form-group">
                        <label className="form-label form-required">Kitab</label>
                        <select className="form-input" value={form.kitab_id} onChange={e => updateKitab(parseInt(e.target.value))}>
                            {kitabList.map(k => <option key={k.id} value={k.id}>{k.nama_kitab}</option>)}
                        </select>
                    </div>
                    {jilidOptions.length > 0 && (
                        <div className="form-group">
                            <label className="form-label">Jilid</label>
                            <select className="form-input" value={form.jilid_id || ''} onChange={e => setForm(p => ({ ...p, jilid_id: parseInt(e.target.value) || null }))}>
                                <option value="">Pilih Jilid</option>
                                {jilidOptions.map(j => <option key={j.id} value={j.id}>Jilid {j.nomor_jilid} (Hal. {j.halaman_awal}–{j.halaman_akhir})</option>)}
                            </select>
                        </div>
                    )}
                    <div className="form-group">
                        <label className="form-label form-required">Batas Halaman</label>
                        <input
                            type="number" min={1} className="form-input" value={form.batas_halaman}
                            onChange={e => setForm(p => ({ ...p, batas_halaman: parseInt(e.target.value) || 1 }))}
                            required
                        />
                        <span className="form-helper">Halaman terakhir yang berhasil dicapai dalam sesi ini</span>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Catatan</label>
                        <textarea
                            className="form-input" rows={3} value={form.catatan}
                            onChange={e => setForm(p => ({ ...p, catatan: e.target.value }))}
                            placeholder="Catatan tambahan (opsional)"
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
