import { useEffect, useState, type FormEvent, type MouseEvent } from 'react';
import { userService } from '../../services/services';
import { useToast } from '../../hooks/useToast';
import { ToastContainer } from '../../components/ui/Toast';
import { Modal, ConfirmDialog } from '../../components/ui/Modal';
import { Pagination } from '../../components/ui/Pagination';
import { EmptyState } from '../../components/ui/LoadingSpinner';
import { Badge, statusBadge, statusLabel } from '../../components/ui/Badge';
import { Edit, Trash2, Settings, UserPlus, XCircle } from 'lucide-react';
import type { UserModel } from '../../types/models';

export function UserManagementPage() {
    const [list, setList] = useState<UserModel[]>([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [total, setTotal] = useState(0);
    const [totalPages, setTotalPages] = useState(1);
    const [search, setSearch] = useState('');
    const [roleFilter, setRoleFilter] = useState('');
    const [editTarget, setEditTarget] = useState<UserModel | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<UserModel | null>(null);
    const [permanentTarget, setPermanentTarget] = useState<UserModel | null>(null);
    const [deleteLoading, setDeleteLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const { toasts, addToast, removeToast } = useToast();
    const LIMIT = 15;
    const [editForm, setEditForm] = useState({ name: '', email: '', role: 'santri', status: 'active', password: '' });
    const [isCreate, setIsCreate] = useState(false);
    const [showModal, setShowModal] = useState(false);

    const fetchData = async () => {
        setLoading(true);
        try {
            const params: Record<string, string | number> = { page, limit: LIMIT };
            if (search) params.search = search;
            if (roleFilter) params.role = roleFilter;
            const res = await userService.getAll(params);
            setList(res.data || []);
            setTotal(res.meta?.total || 0);
            setTotalPages(res.meta?.totalPages || 1);
        } catch { addToast('error', 'Gagal memuat users'); }
        finally { setLoading(false); }
    };

    useEffect(() => { setPage(1); }, [search, roleFilter]);
    useEffect(() => { fetchData(); }, [page, search, roleFilter]);

    const openEdit = (u: UserModel) => {
        setEditTarget(u);
        setEditForm({ name: u.name, email: u.email, role: u.role, status: u.status, password: '' });
        setIsCreate(false);
        setShowModal(true);
    };

    const openCreate = () => {
        setEditTarget(null);
        setEditForm({ name: '', email: '', role: 'santri', status: 'active', password: '' });
        setIsCreate(true);
        setShowModal(true);
    };

    const handleSave = async (e: FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            if (isCreate) {
                await userService.create(editForm);
                addToast('success', 'User baru berhasil ditambahkan');
            } else if (editTarget) {
                await userService.update(editTarget.id, editForm);
                addToast('success', 'User berhasil diperbarui');
            }
            setShowModal(false);
            fetchData();
        } catch (err: any) {
            const msg = err.response?.data?.message || 'Gagal menyimpan user';
            addToast('error', msg);
        }
        finally { setSaving(false); }
    };

    const handleDelete = async () => {
        if (!deleteTarget) return;
        setDeleteLoading(true);
        try {
            await userService.delete(deleteTarget.id);
            addToast('success', 'User berhasil dinonaktifkan');
            setDeleteTarget(null);
            fetchData();
        } catch { addToast('error', 'Gagal menghapus user'); }
        finally { setDeleteLoading(false); }
    };

    const handlePermanentDelete = async () => {
        if (!permanentTarget) return;
        setDeleteLoading(true);
        try {
            await userService.deletePermanent(permanentTarget.id);
            addToast('success', 'User berhasil dihapus permanen');
            setPermanentTarget(null);
            fetchData();
        } catch (err: any) {
            const msg = err.response?.data?.message || 'Gagal menghapus user secara permanen';
            addToast('error', msg);
        }
        finally { setDeleteLoading(false); }
    };

    const roleLabel: Record<string, string> = { admin: 'Admin', guru: 'Guru', santri: 'Santri' };
    const roleBadge: Record<string, 'info' | 'success' | 'neutral'> = { admin: 'info', guru: 'success', santri: 'neutral' };

    return (
        <div className="page-content">
            <ToastContainer toasts={toasts} removeToast={removeToast} />
            <div className="page-header" style={{ marginBottom: 40, display: 'flex', alignItems: 'center', gap: 20 }}>
                <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 8 }}>
                        <div style={{ background: 'var(--primary-glow)', padding: 12, borderRadius: 14, color: 'var(--primary)', display: 'flex', boxShadow: '0 4px 12px var(--primary-shadow)' }}>
                            <Settings size={24} />
                        </div>
                        <h1 className="page-title" style={{ fontSize: 28, fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
                            Manajemen User
                        </h1>
                    </div>
                    <p style={{ color: 'var(--text-secondary)', fontSize: 16, maxWidth: 600, lineHeight: 1.5 }}>
                        Kelola hak akses, peranan, dan status akun pengguna sistem.
                    </p>
                </div>
                <button className="btn btn-primary" onClick={openCreate} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 24px', borderRadius: 12, boxShadow: '0 4px 12px var(--primary-shadow)' }}>
                    <UserPlus size={18} />
                    <span>Tambah User</span>
                </button>
            </div>

            <div className="card" style={{ padding: 20, marginBottom: 20 }}>
                <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                    <input
                        className="form-input"
                        style={{ flex: 1, minWidth: 200 }}
                        placeholder="Cari nama atau email..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                    />
                    <select
                        className="form-input"
                        style={{ width: 160 }}
                        value={roleFilter}
                        onChange={e => setRoleFilter(e.target.value)}
                    >
                        <option value="">Semua Role</option>
                        <option value="admin">Admin</option>
                        <option value="guru">Guru</option>
                        <option value="santri">Santri</option>
                    </select>
                </div>
            </div>

            <div className="card">
                <div className="table-wrapper">
                    <table className="data-table mobile-cards">
                        <thead>
                            <tr>
                                <th>No</th>
                                <th>Nama</th>
                                <th>Email</th>
                                <th>Role</th>
                                <th>Status</th>
                                <th>Terdaftar</th>
                                <th>Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                Array.from({ length: 6 }).map((_, i) => (
                                    <tr key={i}>
                                        <td data-label="No"><div style={{ height: 16, background: '#E2E8F0', borderRadius: 4 }} /></td>
                                        <td data-label="Nama"><div style={{ height: 16, background: '#E2E8F0', borderRadius: 4 }} /></td>
                                        <td data-label="Email"><div style={{ height: 16, background: '#E2E8F0', borderRadius: 4 }} /></td>
                                        <td data-label="Role"><div style={{ height: 16, background: '#E2E8F0', borderRadius: 4 }} /></td>
                                        <td data-label="Status"><div style={{ height: 16, background: '#E2E8F0', borderRadius: 4 }} /></td>
                                        <td data-label="Terdaftar"><div style={{ height: 16, background: '#E2E8F0', borderRadius: 4 }} /></td>
                                        <td data-label="Aksi"><div style={{ height: 16, background: '#E2E8F0', borderRadius: 4 }} /></td>
                                    </tr>
                                ))
                            ) : list.length === 0 ? (
                                <tr><td colSpan={7}><EmptyState message="Tidak ada user" /></td></tr>
                            ) : list.map((u, i) => (
                                <tr key={u.id}>
                                    <td data-label="No" style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{(page - 1) * LIMIT + i + 1}</td>
                                    <td data-label="Nama">
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                            <div className="avatar" style={{ width: 32, height: 32, fontSize: 11 }}>
                                                {u.name.split(' ').map(n => n[0]).slice(0, 2).join('')}
                                            </div>
                                            <span style={{ fontWeight: 600 }}>{u.name}</span>
                                        </div>
                                    </td>
                                    <td data-label="Email" style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{u.email}</td>
                                    <td data-label="Role"><Badge variant={roleBadge[u.role] as any || 'neutral'}>{roleLabel[u.role] || u.role}</Badge></td>
                                    <td data-label="Status"><Badge variant={statusBadge(u.status)}>{statusLabel(u.status)}</Badge></td>
                                    <td data-label="Terdaftar" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                                        {new Date(u.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                                    </td>
                                    <td data-label="Aksi">
                                        <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                                            <button className="btn btn-ghost btn-sm" onClick={() => openEdit(u)} title="Edit User"><Edit size={14} /></button>
                                            <button className="btn btn-ghost btn-sm" onClick={() => setDeleteTarget(u)} title="Nonaktifkan" style={{ color: 'var(--text-muted)' }}><Trash2 size={14} /></button>
                                            <button className="btn btn-ghost btn-sm" onClick={() => setPermanentTarget(u)} title="HAPUS PERMANEN" style={{ color: 'var(--error)' }}><XCircle size={14} /></button>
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

            <Modal
                isOpen={showModal}
                onClose={() => setShowModal(false)}
                title={isCreate ? 'Tambah User Baru' : 'Edit User'}
                size="sm"
                footer={
                    <>
                        <button className="btn btn-ghost btn-md" onClick={() => setShowModal(false)}>Batal</button>
                        <button className="btn btn-primary btn-md" onClick={handleSave as unknown as (e: MouseEvent<HTMLButtonElement>) => void} disabled={saving}>
                            {saving ? <span className="spinner" /> : isCreate ? 'Tambah User' : 'Simpan'}
                        </button>
                    </>
                }
            >
                <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div className="form-group">
                        <label className="form-label">Nama</label>
                        <input className="form-input" value={editForm.name} onChange={e => setEditForm(p => ({ ...p, name: e.target.value }))} required />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Email</label>
                        <input type="email" className="form-input" value={editForm.email} onChange={e => setEditForm(p => ({ ...p, email: e.target.value }))} required />
                    </div>
                    {isCreate && (
                        <div className="form-group">
                            <label className="form-label">Password</label>
                            <input type="password" className="form-input" value={editForm.password} onChange={e => setEditForm(p => ({ ...p, password: e.target.value }))} required placeholder="Minimal 6 karakter" />
                        </div>
                    )}
                    <div className="form-group">
                        <label className="form-label">Role</label>
                        <select className="form-input" value={editForm.role} onChange={e => setEditForm(p => ({ ...p, role: e.target.value }))}>
                            <option value="admin">Admin</option>
                            <option value="guru">Guru</option>
                            <option value="santri">Santri</option>
                        </select>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Status</label>
                        <select className="form-input" value={editForm.status} onChange={e => setEditForm(p => ({ ...p, status: e.target.value }))}>
                            <option value="active">Aktif</option>
                            <option value="inactive">Nonaktif</option>
                            <option value="pending">Pending</option>
                        </select>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                isOpen={!!deleteTarget}
                title="Nonaktifkan User"
                message={`Yakin ingin menonaktifkan akun ${deleteTarget?.name}?`}
                onConfirm={handleDelete}
                onCancel={() => setDeleteTarget(null)}
                confirmText="Nonaktifkan"
                loading={deleteLoading}
            />

            <ConfirmDialog
                isOpen={!!permanentTarget}
                title="HAPUS PERMANEN USER"
                message={`PERINGATAN: Anda akan menghapus user ${permanentTarget?.name} secara PERMANEN. Tindakan ini tidak dapat dibatalkan.`}
                onConfirm={handlePermanentDelete}
                onCancel={() => setPermanentTarget(null)}
                confirmText="HAPUS PERMANEN"
                loading={deleteLoading}
            />
        </div>
    );
}
