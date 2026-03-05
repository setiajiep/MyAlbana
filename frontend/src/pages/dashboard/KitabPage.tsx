import React, { useEffect, useState } from 'react';
import { kitabService } from '../../services/services';
import { useToast } from '../../hooks/useToast';
import { ToastContainer } from '../../components/ui/Toast';
import { Modal, ConfirmDialog } from '../../components/ui/Modal';
import { EmptyState } from '../../components/ui/LoadingSpinner';
import { Pagination } from '../../components/ui/Pagination';
import { Plus, Edit, Trash2, BookOpen, ChevronDown, ChevronRight } from 'lucide-react';
import type { Kitab } from '../../types/models';

const emptyForm = { nama_kitab: '', jumlah_jilid: 1, jilid: [] as { nomor_jilid: number; halaman_awal: number; halaman_akhir: number }[] };

export function KitabPage() {
    const [list, setList] = useState<Kitab[]>([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [total, setTotal] = useState(0);
    const [totalPages, setTotalPages] = useState(1);
    const [search, setSearch] = useState('');
    const [expanded, setExpanded] = useState<number[]>([]);
    const [modalOpen, setModalOpen] = useState(false);
    const [editTarget, setEditTarget] = useState<Kitab | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<Kitab | null>(null);
    const [deleteLoading, setDeleteLoading] = useState(false);
    const [form, setForm] = useState(emptyForm);
    const [saving, setSaving] = useState(false);
    const { toasts, addToast, removeToast } = useToast();
    const LIMIT = 10;

    const fetchData = async () => {
        setLoading(true);
        try {
            const res = await kitabService.getAll({ page, limit: LIMIT, search });
            setList(res.data || []);
            setTotal(res.meta?.total || 0);
            setTotalPages(res.meta?.totalPages || 1);
        } catch { addToast('error', 'Gagal memuat kitab'); }
        finally { setLoading(false); }
    };

    useEffect(() => { fetchData(); }, [page, search]);

    const updateJilidCount = (count: number) => {
        const newJilid = Array.from({ length: count }, (_, i) => {
            const existing = form.jilid[i];
            return existing || { nomor_jilid: i + 1, halaman_awal: 1, halaman_akhir: 100 };
        });
        setForm(prev => ({ ...prev, jumlah_jilid: count, jilid: newJilid }));
    };

    const openCreate = () => {
        setEditTarget(null);
        setForm(emptyForm);
        setModalOpen(true);
    };

    const openEdit = (k: Kitab) => {
        setEditTarget(k);
        setForm({
            nama_kitab: k.nama_kitab,
            jumlah_jilid: k.jumlah_jilid,
            jilid: (k.jilid || []).map(j => ({ nomor_jilid: j.nomor_jilid, halaman_awal: j.halaman_awal, halaman_akhir: j.halaman_akhir })),
        });
        setModalOpen(true);
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.nama_kitab) { addToast('error', 'Nama kitab wajib diisi'); return; }
        setSaving(true);
        try {
            if (editTarget) {
                await kitabService.update(editTarget.id, form);
                addToast('success', 'Kitab berhasil diperbarui');
            } else {
                await kitabService.create(form);
                addToast('success', 'Kitab berhasil ditambahkan');
            }
            setModalOpen(false);
            fetchData();
        } catch { addToast('error', 'Gagal menyimpan kitab'); }
        finally { setSaving(false); }
    };

    const handleDelete = async () => {
        if (!deleteTarget) return;
        setDeleteLoading(true);
        try {
            await kitabService.delete(deleteTarget.id);
            addToast('success', 'Kitab berhasil dihapus');
            setDeleteTarget(null);
            fetchData();
        } catch { addToast('error', 'Gagal menghapus kitab'); }
        finally { setDeleteLoading(false); }
    };

    const toggleExpand = (id: number) =>
        setExpanded(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);

    return (
        <div className="page-content">
            <ToastContainer toasts={toasts} removeToast={removeToast} />
            <div className="page-header">
                <h1 className="page-title"><BookOpen size={24} />Manajemen Kitab</h1>
                <button className="btn btn-primary btn-md" onClick={openCreate}><Plus size={16} />Tambah Kitab</button>
            </div>

            <div className="card" style={{ padding: 20, marginBottom: 20 }}>
                <input
                    className="form-input"
                    placeholder="Cari nama kitab..."
                    value={search}
                    onChange={e => { setSearch(e.target.value); setPage(1); }}
                    style={{ maxWidth: 360 }}
                />
            </div>

            <div className="card">
                <div className="table-wrapper">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th style={{ width: 40 }}></th>
                                <th>Nama Kitab</th>
                                <th>Jumlah Jilid</th>
                                <th>Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                Array.from({ length: 5 }).map((_, i) => (
                                    <tr key={i}>
                                        {Array.from({ length: 4 }).map((_, j) => (
                                            <td key={j}><div style={{ height: 16, background: '#E2E8F0', borderRadius: 4 }} /></td>
                                        ))}
                                    </tr>
                                ))
                            ) : list.length === 0 ? (
                                <tr><td colSpan={4}><EmptyState message="Tidak ada kitab" /></td></tr>
                            ) : list.map(k => (
                                <React.Fragment key={k.id}>
                                    <tr>
                                        <td>
                                            <button
                                                onClick={() => toggleExpand(k.id)}
                                                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center' }}
                                            >
                                                {expanded.includes(k.id) ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                                            </button>
                                        </td>
                                        <td>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                                <div style={{
                                                    width: 32, height: 32, borderRadius: 6,
                                                    background: 'var(--primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                }}>📗</div>
                                                <span style={{ fontWeight: 600 }}>{k.nama_kitab}</span>
                                            </div>
                                        </td>
                                        <td>{k.jumlah_jilid} Jilid</td>
                                        <td>
                                            <div style={{ display: 'flex', gap: 6 }}>
                                                <button className="btn btn-ghost btn-sm" onClick={() => openEdit(k)}><Edit size={14} /></button>
                                                <button className="btn btn-danger btn-sm" onClick={() => setDeleteTarget(k)}><Trash2 size={14} /></button>
                                            </div>
                                        </td>
                                    </tr>
                                    {expanded.includes(k.id) && k.jilid && k.jilid.length > 0 && (
                                        <tr>
                                            <td colSpan={4} style={{ background: '#F8FAFC', padding: '0 16px 16px 48px' }}>
                                                <div style={{ paddingTop: 12 }}>
                                                    <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 8, textTransform: 'uppercase' }}>Detail Jilid</div>
                                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 8 }}>
                                                        {k.jilid.map(j => (
                                                            <div key={j.id} style={{
                                                                padding: '10px 12px', background: 'white', borderRadius: 8,
                                                                border: '1px solid var(--border)', fontSize: 13,
                                                            }}>
                                                                <div style={{ fontWeight: 600 }}>Jilid {j.nomor_jilid}</div>
                                                                <div style={{ color: 'var(--text-secondary)', fontSize: 12 }}>Hal. {j.halaman_awal}–{j.halaman_akhir}</div>
                                                                <div style={{ color: 'var(--primary)', fontSize: 12, fontWeight: 600 }}>{j.halaman_akhir - j.halaman_awal + 1} halaman</div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            </td>
                                        </tr>
                                    )}
                                </React.Fragment>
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
                title={editTarget ? 'Edit Kitab' : 'Tambah Kitab'}
                size="md"
                footer={
                    <>
                        <button className="btn btn-ghost btn-md" onClick={() => setModalOpen(false)}>Batal</button>
                        <button className="btn btn-primary btn-md" onClick={handleSave as unknown as React.MouseEventHandler<HTMLButtonElement>} disabled={saving}>
                            {saving ? <span className="spinner" /> : 'Simpan'}
                        </button>
                    </>
                }
            >
                <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div className="form-group">
                        <label className="form-label form-required">Nama Kitab</label>
                        <input className="form-input" value={form.nama_kitab} onChange={e => setForm(p => ({ ...p, nama_kitab: e.target.value }))} required />
                    </div>
                    <div className="form-group">
                        <label className="form-label form-required">Jumlah Jilid</label>
                        <input
                            type="number" min={1} max={20} className="form-input"
                            value={form.jumlah_jilid}
                            onChange={e => updateJilidCount(parseInt(e.target.value) || 1)}
                        />
                    </div>
                    {form.jumlah_jilid > 0 && (
                        <div>
                            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 10 }}>Detail Jilid</div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                                {form.jilid.map((j, i) => (
                                    <div key={i} style={{ background: '#F8FAFC', borderRadius: 8, padding: 14 }}>
                                        <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 8 }}>Jilid {j.nomor_jilid}</div>
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                                            <div className="form-group">
                                                <label className="form-label" style={{ fontSize: 12 }}>Hal. Awal</label>
                                                <input
                                                    type="number" className="form-input" value={j.halaman_awal}
                                                    onChange={e => {
                                                        const newJilid = [...form.jilid];
                                                        newJilid[i] = { ...newJilid[i], halaman_awal: parseInt(e.target.value) || 1 };
                                                        setForm(p => ({ ...p, jilid: newJilid }));
                                                    }}
                                                />
                                            </div>
                                            <div className="form-group">
                                                <label className="form-label" style={{ fontSize: 12 }}>Hal. Akhir</label>
                                                <input
                                                    type="number" className="form-input" value={j.halaman_akhir}
                                                    onChange={e => {
                                                        const newJilid = [...form.jilid];
                                                        newJilid[i] = { ...newJilid[i], halaman_akhir: parseInt(e.target.value) || 1 };
                                                        setForm(p => ({ ...p, jilid: newJilid }));
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </form>
            </Modal>

            <ConfirmDialog
                isOpen={!!deleteTarget}
                title="Hapus Kitab"
                message={`Yakin ingin menghapus "${deleteTarget?.nama_kitab}"? Semua data jilid dan referensi akan ikut terhapus.`}
                onConfirm={handleDelete}
                onCancel={() => setDeleteTarget(null)}
                confirmText="Hapus"
                loading={deleteLoading}
            />
        </div>
    );
}
