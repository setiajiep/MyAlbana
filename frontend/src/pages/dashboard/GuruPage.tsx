import { useEffect, useState } from 'react';
import { guruService, kitabService } from '../../services/services';
import { Badge } from '../../components/ui/Badge';
import { useToast } from '../../hooks/useToast';
import { ToastContainer } from '../../components/ui/Toast';
import { Modal, ConfirmDialog } from '../../components/ui/Modal';
import { EmptyState } from '../../components/ui/LoadingSpinner';
import { Pagination } from '../../components/ui/Pagination';
import { Plus, Edit, Trash2, GraduationCap } from 'lucide-react';
import type { Guru, Kitab } from '../../types/models';

export function GuruPage() {
    const [list, setList] = useState<Guru[]>([]);
    const [kitabList, setKitabList] = useState<Kitab[]>([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [total, setTotal] = useState(0);
    const [totalPages, setTotalPages] = useState(1);
    const [search, setSearch] = useState('');
    const [modalOpen, setModalOpen] = useState(false);
    const [editTarget, setEditTarget] = useState<Guru | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<Guru | null>(null);
    const [deleteLoading, setDeleteLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const { toasts, addToast, removeToast } = useToast();
    const LIMIT = 10;

    const [form, setForm] = useState({
        nama: '', email: '', password: '', nomor_whatsapp: '',
        kitab_assignments: [] as Array<{ kitab_id: number; jilid_id?: number | null; halaman_awal?: number; halaman_akhir?: number }>,
    });

    const fetchData = async () => {
        setLoading(true);
        try {
            const [guruRes, kitabRes] = await Promise.all([
                guruService.getAll({ page, limit: LIMIT, search }),
                kitabService.getAll({ limit: 100 }),
            ]);
            setList(guruRes.data || []);
            setTotal(guruRes.meta?.total || 0);
            setTotalPages(guruRes.meta?.totalPages || 1);
            setKitabList(kitabRes.data || []);
        } catch { addToast('error', 'Gagal memuat data'); }
        finally { setLoading(false); }
    };

    useEffect(() => { fetchData(); }, [page, search]);

    const openCreate = () => {
        setEditTarget(null);
        setForm({ nama: '', email: '', password: '', nomor_whatsapp: '', kitab_assignments: [] });
        setModalOpen(true);
    };

    const openEdit = (g: Guru) => {
        setEditTarget(g);
        setForm({
            nama: g.nama, email: g.email || '', password: '', nomor_whatsapp: g.nomor_whatsapp || '',
            kitab_assignments: (g.kitab_assignments || []).map(ka => ({
                kitab_id: ka.kitab_id, jilid_id: ka.jilid_id,
                halaman_awal: ka.halaman_awal || undefined, halaman_akhir: ka.halaman_akhir || undefined,
            })),
        });
        setModalOpen(true);
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            const payload = { ...form, kitab_assignments: form.kitab_assignments };
            if (editTarget) {
                await guruService.update(editTarget.id, payload);
                addToast('success', 'Data guru berhasil diperbarui');
            } else {
                await guruService.create(payload);
                addToast('success', 'Guru berhasil ditambahkan');
            }
            setModalOpen(false);
            fetchData();
        } catch (err: unknown) {
            const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
            addToast('error', msg || 'Gagal menyimpan data');
        } finally { setSaving(false); }
    };

    const handleDelete = async () => {
        if (!deleteTarget) return;
        setDeleteLoading(true);
        try {
            await guruService.delete(deleteTarget.id);
            addToast('success', 'Guru berhasil dihapus');
            setDeleteTarget(null);
            fetchData();
        } catch { addToast('error', 'Gagal menghapus'); }
        finally { setDeleteLoading(false); }
    };

    const addKitabAssignment = () => {
        setForm(prev => ({
            ...prev,
            kitab_assignments: [...prev.kitab_assignments, { kitab_id: kitabList[0]?.id || 0 }],
        }));
    };

    const removeKitabAssignment = (i: number) => {
        setForm(prev => ({
            ...prev,
            kitab_assignments: prev.kitab_assignments.filter((_, idx) => idx !== i),
        }));
    };

    return (
        <div className="page-content">
            <ToastContainer toasts={toasts} removeToast={removeToast} />
            <div className="page-header">
                <h1 className="page-title"><GraduationCap size={24} />Daftar Guru</h1>
                <button className="btn btn-primary btn-md" onClick={openCreate}><Plus size={16} />Tambah Guru</button>
            </div>

            <div className="card" style={{ padding: 20, marginBottom: 20 }}>
                <input
                    className="form-input"
                    placeholder="Cari nama guru..."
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
                                <th>No</th>
                                <th>Nama Guru</th>
                                <th>Email</th>
                                <th>WhatsApp</th>
                                <th>Kitab Diajarkan</th>
                                <th>Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                Array.from({ length: 5 }).map((_, i) => (
                                    <tr key={i}>
                                        {Array.from({ length: 6 }).map((_, j) => (
                                            <td key={j}><div style={{ height: 16, background: '#E2E8F0', borderRadius: 4 }} /></td>
                                        ))}
                                    </tr>
                                ))
                            ) : list.length === 0 ? (
                                <tr><td colSpan={6}><EmptyState message="Tidak ada guru" /></td></tr>
                            ) : list.map((g, i) => (
                                <tr key={g.id}>
                                    <td style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{(page - 1) * LIMIT + i + 1}</td>
                                    <td>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                            <div className="avatar" style={{ width: 32, height: 32, fontSize: 11 }}>
                                                {g.nama.split(' ').map(n => n[0]).slice(0, 2).join('')}
                                            </div>
                                            <div style={{ fontWeight: 600 }}>{g.nama}</div>
                                        </div>
                                    </td>
                                    <td style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{g.email || '-'}</td>
                                    <td style={{ fontSize: 13 }}>{g.nomor_whatsapp || '-'}</td>
                                    <td>
                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                                            {(g.kitab_assignments || []).slice(0, 3).map((ka, j) => (
                                                <Badge key={j} variant="info">{ka.nama_kitab}</Badge>
                                            ))}
                                            {(g.kitab_assignments || []).length > 3 && (
                                                <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>+{(g.kitab_assignments || []).length - 3}</span>
                                            )}
                                            {(g.kitab_assignments || []).length === 0 && <span style={{ color: '#CBD5E1', fontSize: 12 }}>-</span>}
                                        </div>
                                    </td>
                                    <td>
                                        <div style={{ display: 'flex', gap: 6 }}>
                                            <button className="btn btn-ghost btn-sm" onClick={() => openEdit(g)}><Edit size={14} /></button>
                                            <button className="btn btn-danger btn-sm" onClick={() => setDeleteTarget(g)}><Trash2 size={14} /></button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <div style={{ padding: '0 20px' }}>
                    <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} total={total} limit={LIMIT} />
                </div>
            </div>

            {/* Save Modal */}
            <Modal
                isOpen={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editTarget ? 'Edit Guru' : 'Tambah Guru'}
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
                <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div className="form-group">
                        <label className="form-label form-required">Nama</label>
                        <input className="form-input" value={form.nama} onChange={e => setForm(p => ({ ...p, nama: e.target.value }))} required />
                    </div>
                    {!editTarget && (
                        <>
                            <div className="form-group">
                                <label className="form-label form-required">Email</label>
                                <input type="email" className="form-input" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} required />
                            </div>
                            <div className="form-group">
                                <label className="form-label form-required">Password</label>
                                <input type="password" className="form-input" minLength={8} value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} required />
                            </div>
                        </>
                    )}
                    <div className="form-group">
                        <label className="form-label">Nomor WhatsApp</label>
                        <input className="form-input" value={form.nomor_whatsapp} onChange={e => setForm(p => ({ ...p, nomor_whatsapp: e.target.value }))} />
                    </div>

                    {/* Kitab assignments */}
                    <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                            <label className="form-label">Kitab Diajarkan</label>
                            <button type="button" className="btn btn-ghost btn-sm" onClick={addKitabAssignment}>
                                <Plus size={12} /> Tambah
                            </button>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            {form.kitab_assignments.map((ka, i) => (
                                <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'center', background: '#F8FAFC', padding: 10, borderRadius: 8 }}>
                                    <select
                                        className="form-input"
                                        value={ka.kitab_id}
                                        onChange={e => {
                                            const newKa = [...form.kitab_assignments];
                                            newKa[i] = { ...newKa[i], kitab_id: parseInt(e.target.value), jilid_id: null };
                                            setForm(p => ({ ...p, kitab_assignments: newKa }));
                                        }}
                                    >
                                        {kitabList.map(k => <option key={k.id} value={k.id}>{k.nama_kitab}</option>)}
                                    </select>
                                    <button type="button" className="btn btn-danger btn-sm" onClick={() => removeKitabAssignment(i)}>
                                        <Trash2 size={12} />
                                    </button>
                                </div>
                            ))}
                            {form.kitab_assignments.length === 0 && (
                                <div style={{ fontSize: 13, color: 'var(--text-secondary)', textAlign: 'center', padding: '10px 0' }}>
                                    Belum ada kitab yang ditetapkan
                                </div>
                            )}
                        </div>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                isOpen={!!deleteTarget}
                title="Hapus Guru"
                message={`Yakin ingin menonaktifkan ${deleteTarget?.nama}?`}
                onConfirm={handleDelete}
                onCancel={() => setDeleteTarget(null)}
                confirmText="Hapus"
                loading={deleteLoading}
            />
        </div>
    );
}
