import { useCallback, useEffect, useState, type FormEvent, type MouseEvent } from 'react';
import { getErrorMessage } from '../../utils/error';
import { useNavigate } from 'react-router-dom';
import { userService, roleService } from '../../services/services';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../hooks/useToast';
import { ToastContainer } from '../../components/ui/Toast';
import { Modal, ConfirmDialog } from '../../components/ui/Modal';
import { Pagination } from '../../components/ui/Pagination';
import { EmptyState } from '../../components/ui/LoadingSpinner';
import { Badge } from '../../components/ui/Badge';
import { RoleAccessPanel, ROLE_MODULES } from '../../components/users/RoleAccessPanel';
import { statusBadge, statusLabel } from '../../utils/badge';
import {
    Edit, Trash2, Settings, UserPlus, XCircle, Search,
    Shield, Users, Eye, KeyRound, Lock, X
} from 'lucide-react';
import type { RoleModel, UserModel } from '../../types/models';

type UserWithPermissions = UserModel & { permissions?: string[] | null };

function getInitials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'U';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
}

function getAvatarTone(role: string, isLimited: boolean): { bg: string; color: string } {
    if (role === 'admin' && !isLimited) return { bg: 'var(--primary-glow)', color: 'var(--primary)' };
    if (role === 'admin' && isLimited) return { bg: '#fef3c7', color: '#92400e' };
    if (role === 'guru') return { bg: '#dbeafe', color: '#1d4ed8' };
    return { bg: 'var(--surface-hover)', color: 'var(--text-secondary)' };
}

export function UserManagementPage() {
    const navigate = useNavigate();
    const { user: currentUser, startPreview } = useAuth();
    const [activeTab, setActiveTab] = useState<'users' | 'roles'>('users');
    const [rolesList, setRolesList] = useState<RoleModel[]>([]);
    const [rolesLoading, setRolesLoading] = useState(true);
    const [quickRoleUserId, setQuickRoleUserId] = useState<number | null>(null);
    const [list, setList] = useState<UserWithPermissions[]>([]);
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

    const [editForm, setEditForm] = useState({
        name: '',
        email: '',
        role: 'santri',
        role_key: 'santri',
        status: 'active',
        password: '',
        permissions: [] as string[],
    });
    const [isCreate, setIsCreate] = useState(false);
    const [showModal, setShowModal] = useState(false);

    const fetchRoles = useCallback(async () => {
        setRolesLoading(true);
        try {
            const data = await roleService.getAll();
            setRolesList(data || []);
        } catch {
            addToast('error', 'Gagal memuat daftar role');
        } finally {
            setRolesLoading(false);
        }
    }, [addToast]);

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const params: Record<string, string | number> = { page, limit: LIMIT };
            if (search) params.search = search;
            if (roleFilter) params.role = roleFilter;
            const res = await userService.getAll(params);
            setList(res.data || []);
            setTotal(res.meta?.total || 0);
            setTotalPages(res.meta?.totalPages || 1);
        } catch {
            addToast('error', 'Gagal memuat daftar user');
        } finally {
            setLoading(false);
        }
    }, [page, search, roleFilter, addToast]);

    useEffect(() => { setPage(1); }, [search, roleFilter]);
    useEffect(() => { fetchRoles(); }, [fetchRoles]);
    useEffect(() => { fetchData(); }, [fetchData]);

    const resolveUserRoleKey = (u: UserModel): string => {
        if (u.role_key) return u.role_key;
        if (u.role === 'admin' && Array.isArray(u.permissions) && u.permissions.length > 0) return '';
        return u.role;
    };

    const totalAllUsers = rolesList.reduce((sum, r) => sum + (r.user_count || 0), 0) || total;

    const openEdit = (u: UserModel) => {
        setEditTarget(u);
        setEditForm({
            name: u.name,
            email: u.email,
            role: u.role,
            role_key: resolveUserRoleKey(u),
            status: u.status,
            password: '',
            permissions: Array.isArray(u.permissions) ? u.permissions : [],
        });
        setIsCreate(false);
        setShowModal(true);
    };

    const openCreate = () => {
        setEditTarget(null);
        setEditForm({
            name: '',
            email: '',
            role: 'santri',
            role_key: 'santri',
            status: 'active',
            password: '',
            permissions: [],
        });
        setIsCreate(true);
        setShowModal(true);
    };

    const handleQuickRoleChange = async (u: UserWithPermissions, nextRoleKey: string) => {
        const chosen = rolesList.find((r) => r.key === nextRoleKey);
        if (!chosen) return;
        setQuickRoleUserId(u.id);
        try {
            await userService.update(u.id, {
                role_key: chosen.key,
                role: chosen.base_role,
                permissions: chosen.base_role === 'admin' ? chosen.permissions : null,
            });
            addToast('success', `Role ${u.name} diubah ke ${chosen.label}`);
            await Promise.all([fetchData(), fetchRoles()]);
        } catch (err: unknown) {
            addToast('error', getErrorMessage(err, 'Gagal mengubah role user'));
        } finally {
            setQuickRoleUserId(null);
        }
    };

    const handleSave = async (e: FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            const chosen = rolesList.find((r) => r.key === editForm.role_key);
            const payload = {
                name: editForm.name,
                email: editForm.email,
                status: editForm.status,
                ...(editForm.password.trim() ? { password: editForm.password.trim() } : {}),
                role_key: chosen ? chosen.key : null,
                role: chosen ? chosen.base_role : editForm.role,
                permissions: chosen
                    ? (chosen.base_role === 'admin' ? chosen.permissions : null)
                    : (editForm.role === 'admin' && editForm.permissions.length > 0 ? editForm.permissions : null),
            };
            if (isCreate) {
                await userService.create(payload);
                addToast('success', `User ${editForm.name} berhasil ditambahkan`);
            } else if (editTarget) {
                await userService.update(editTarget.id, payload);
                addToast('success', `Data ${editForm.name} berhasil diperbarui`);
            }
            setShowModal(false);
            await Promise.all([fetchData(), fetchRoles()]);
        } catch (err: unknown) {
            addToast('error', getErrorMessage(err, 'Gagal menyimpan perubahan user'));
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!deleteTarget) return;
        setDeleteLoading(true);
        try {
            await userService.delete(deleteTarget.id);
            addToast('success', `Akun ${deleteTarget.name} dinonaktifkan`);
            setDeleteTarget(null);
            await Promise.all([fetchData(), fetchRoles()]);
        } catch {
            addToast('error', 'Gagal menonaktifkan user');
        } finally {
            setDeleteLoading(false);
        }
    };

    const handlePermanentDelete = async () => {
        if (!permanentTarget) return;
        setDeleteLoading(true);
        try {
            await userService.deletePermanent(permanentTarget.id);
            addToast('success', `User ${permanentTarget.name} dihapus permanen`);
            setPermanentTarget(null);
            await Promise.all([fetchData(), fetchRoles()]);
        } catch (err: unknown) {
            addToast('error', getErrorMessage(err, 'Gagal menghapus user secara permanen'));
        } finally {
            setDeleteLoading(false);
        }
    };

    const handlePreview = async (u: UserWithPermissions) => {
        try {
            await startPreview({ user_id: u.id });
            navigate('/dashboard');
        } catch (err: unknown) {
            addToast('error', getErrorMessage(err, 'Gagal membuka mode preview'));
        }
    };

    const hasActiveFilter = Boolean(search.trim() || roleFilter);

    return (
        <div className="page-content users-page">
            <ToastContainer toasts={toasts} removeToast={removeToast} />

            <div className="premium-header">
                <div className="premium-header-content">
                    <div className="premium-header-icon-box">
                        <Settings size={26} />
                    </div>
                    <div className="premium-header-text">
                        <h1 className="premium-header-title">Manajemen user</h1>
                        <p className="premium-header-subtitle">Kelola akun, status login, dan hak akses semua role.</p>
                    </div>
                </div>
                {activeTab === 'users' && (
                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={openCreate}
                        style={{ borderRadius: 12, padding: '10px 20px', fontWeight: 600, minHeight: 44 }}
                    >
                        <UserPlus size={18} /> Tambah user
                    </button>
                )}
            </div>

            {/* Tabs */}
            <div className="users-tabs" role="tablist" aria-label="Bagian manajemen user">
                <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'users'}
                    onClick={() => setActiveTab('users')}
                    className={`users-tab ${activeTab === 'users' ? 'active' : ''}`}
                >
                    <Users size={16} />
                    <span>Daftar user</span>
                    <span className="users-tab-count">{totalAllUsers}</span>
                </button>
                <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'roles'}
                    onClick={() => setActiveTab('roles')}
                    className={`users-tab ${activeTab === 'roles' ? 'active' : ''}`}
                >
                    <KeyRound size={16} />
                    <span>Role &amp; hak akses</span>
                    <span className="users-tab-count">{rolesList.length}</span>
                </button>
            </div>

            {activeTab === 'roles' ? (
                <RoleAccessPanel
                    roles={rolesList}
                    loading={rolesLoading}
                    onRefresh={async () => {
                        await Promise.all([fetchRoles(), fetchData()]);
                    }}
                    onFilterUsersByRole={(key) => {
                        setRoleFilter(key);
                        setActiveTab('users');
                    }}
                    addToast={addToast}
                />
            ) : (
                <div className="users-panel">
                    {/* Role filter chips */}
                    <div className="users-role-chips" role="group" aria-label="Filter berdasarkan role">
                        <button
                            type="button"
                            onClick={() => setRoleFilter('')}
                            className={`users-chip ${roleFilter === '' ? 'active' : ''}`}
                        >
                            <span>Semua</span>
                            <span className="users-chip-count">{totalAllUsers}</span>
                        </button>
                        {rolesList.map((r) => (
                            <button
                                key={r.key}
                                type="button"
                                onClick={() => setRoleFilter(r.key === roleFilter ? '' : r.key)}
                                className={`users-chip ${roleFilter === r.key ? 'active' : ''}`}
                            >
                                <span>{r.label}</span>
                                <span className="users-chip-count">{r.user_count}</span>
                            </button>
                        ))}
                    </div>

                    {/* Search toolbar */}
                    <div className="card users-toolbar">
                        <div className="users-search-wrap">
                            <Search size={17} className="users-search-icon" />
                            <input
                                type="search"
                                className="form-input users-search-input"
                                placeholder="Cari nama atau email..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                aria-label="Cari user berdasarkan nama atau email"
                            />
                        </div>
                        {hasActiveFilter && (
                            <button
                                type="button"
                                className="btn btn-ghost btn-sm users-reset-btn"
                                onClick={() => { setSearch(''); setRoleFilter(''); }}
                            >
                                <X size={15} /> Reset filter
                            </button>
                        )}
                    </div>

                    {/* Desktop table */}
                    <div className="card users-table-card users-desktop-only">
                        <div className="table-wrapper" style={{ border: 'none', borderRadius: 0 }}>
                            <table className="data-table users-table">
                                <thead>
                                    <tr>
                                        <th className="col-no">No</th>
                                        <th>Pengguna</th>
                                        <th className="col-role">Role</th>
                                        <th className="col-status">Status</th>
                                        <th className="col-actions">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {loading ? (
                                        Array.from({ length: 6 }).map((_, i) => (
                                            <tr key={i}>
                                                <td className="col-no"><div className="users-skeleton" style={{ width: 20, margin: '0 auto' }} /></td>
                                                <td><div className="users-skeleton" style={{ width: '60%', height: 18 }} /></td>
                                                <td><div className="users-skeleton" style={{ width: 150, height: 32 }} /></td>
                                                <td><div className="users-skeleton" style={{ width: 68, height: 22 }} /></td>
                                                <td><div className="users-skeleton" style={{ width: 120, marginLeft: 'auto' }} /></td>
                                            </tr>
                                        ))
                                    ) : list.length === 0 ? (
                                        <tr>
                                            <td colSpan={5} style={{ padding: '48px 16px' }}>
                                                <EmptyState message={hasActiveFilter ? 'Tidak ada user yang cocok dengan filter.' : 'Daftar user masih kosong.'} />
                                            </td>
                                        </tr>
                                    ) : list.map((u, i) => {
                                        const isSelf = u.id === currentUser?.id;
                                        const isLimited = u.role === 'admin' && Array.isArray(u.permissions) && u.permissions.length > 0;
                                        const tone = getAvatarTone(u.role, isLimited);
                                        return (
                                            <tr key={u.id}>
                                                <td className="col-no">{(page - 1) * LIMIT + i + 1}</td>
                                                <td>
                                                    <div className="users-identity">
                                                        <div
                                                            className="users-avatar"
                                                            style={{ background: tone.bg, color: tone.color }}
                                                        >
                                                            {getInitials(u.name)}
                                                        </div>
                                                        <div className="users-identity-text">
                                                            <div className="users-name">
                                                                <span>{u.name}</span>
                                                                {isSelf && <span className="users-self-tag">Anda</span>}
                                                            </div>
                                                            <div className="users-email">{u.email}</div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="col-role">
                                                    {rolesList.length > 0 && !isSelf ? (
                                                        <select
                                                            aria-label={`Ubah role untuk ${u.name}`}
                                                            className="form-input users-role-select"
                                                            disabled={quickRoleUserId === u.id}
                                                            value={resolveUserRoleKey(u)}
                                                            onChange={(e) => handleQuickRoleChange(u, e.target.value)}
                                                        >
                                                            {!resolveUserRoleKey(u) && (
                                                                <option value="">Admin terbatas (kustom)</option>
                                                            )}
                                                            {rolesList.map((r) => (
                                                                <option key={r.key} value={r.key}>{r.label}</option>
                                                            ))}
                                                        </select>
                                                    ) : (
                                                        <span className="users-locked-role" title="Akun Anda sendiri tidak dapat diturunkan role-nya">
                                                            <Shield size={13} />
                                                            <span>{u.role_label || 'Admin Utama'}</span>
                                                            <Lock size={12} style={{ color: 'var(--text-muted)' }} />
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="col-status">
                                                    <Badge variant={statusBadge(u.status)}>
                                                        {statusLabel(u.status)}
                                                    </Badge>
                                                </td>
                                                <td className="col-actions">
                                                    <div className="users-action-group">
                                                        {u.role !== 'admin' && u.status === 'active' && (
                                                            <button
                                                                type="button"
                                                                className="users-icon-btn preview"
                                                                onClick={() => handlePreview(u)}
                                                                title={`Preview tampilan ${u.role}`}
                                                                aria-label={`Preview ${u.name}`}
                                                            >
                                                                <Eye size={16} />
                                                            </button>
                                                        )}
                                                        <button
                                                            type="button"
                                                            className="users-icon-btn"
                                                            onClick={() => openEdit(u)}
                                                            title="Edit detail user"
                                                            aria-label={`Edit ${u.name}`}
                                                        >
                                                            <Edit size={16} />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            className="users-icon-btn"
                                                            disabled={isSelf}
                                                            onClick={() => setDeleteTarget(u)}
                                                            title={isSelf ? 'Tidak dapat menonaktifkan akun sendiri' : 'Nonaktifkan'}
                                                            aria-label={`Nonaktifkan ${u.name}`}
                                                        >
                                                            <Trash2 size={16} />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            className="users-icon-btn danger"
                                                            disabled={isSelf}
                                                            onClick={() => setPermanentTarget(u)}
                                                            title={isSelf ? 'Tidak dapat menghapus akun sendiri' : 'Hapus permanen'}
                                                            aria-label={`Hapus permanen ${u.name}`}
                                                        >
                                                            <XCircle size={16} />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Mobile cards */}
                    <div className="users-mobile-list users-mobile-only">
                        {loading ? (
                            Array.from({ length: 4 }).map((_, i) => (
                                <div key={i} className="card users-mobile-card">
                                    <div className="users-skeleton" style={{ width: '70%', height: 18 }} />
                                    <div className="users-skeleton" style={{ width: '100%', height: 40, marginTop: 12 }} />
                                </div>
                            ))
                        ) : list.length === 0 ? (
                            <div className="card" style={{ padding: '40px 16px' }}>
                                <EmptyState message={hasActiveFilter ? 'Tidak ada user yang cocok dengan filter.' : 'Daftar user masih kosong.'} />
                            </div>
                        ) : list.map((u) => {
                            const isSelf = u.id === currentUser?.id;
                            const isLimited = u.role === 'admin' && Array.isArray(u.permissions) && u.permissions.length > 0;
                            const tone = getAvatarTone(u.role, isLimited);
                            return (
                                <article key={u.id} className="card users-mobile-card">
                                    <div className="users-mobile-top">
                                        <div className="users-identity" style={{ minWidth: 0, flex: 1 }}>
                                            <div
                                                className="users-avatar"
                                                style={{ background: tone.bg, color: tone.color }}
                                            >
                                                {getInitials(u.name)}
                                            </div>
                                            <div className="users-identity-text">
                                                <div className="users-name">
                                                    <span>{u.name}</span>
                                                    {isSelf && <span className="users-self-tag">Anda</span>}
                                                </div>
                                                <div className="users-email">{u.email}</div>
                                            </div>
                                        </div>
                                        <Badge variant={statusBadge(u.status)}>
                                            {statusLabel(u.status)}
                                        </Badge>
                                    </div>

                                    <div className="users-mobile-role">
                                        <label htmlFor={`mobile-role-${u.id}`} className="users-mobile-role-label">Role</label>
                                        {rolesList.length > 0 && !isSelf ? (
                                            <select
                                                id={`mobile-role-${u.id}`}
                                                className="form-input users-role-select"
                                                style={{ width: '100%', minHeight: 44 }}
                                                disabled={quickRoleUserId === u.id}
                                                value={resolveUserRoleKey(u)}
                                                onChange={(e) => handleQuickRoleChange(u, e.target.value)}
                                            >
                                                {!resolveUserRoleKey(u) && (
                                                    <option value="">Admin terbatas (kustom)</option>
                                                )}
                                                {rolesList.map((r) => (
                                                    <option key={r.key} value={r.key}>{r.label}</option>
                                                ))}
                                            </select>
                                        ) : (
                                            <span className="users-locked-role">
                                                <Shield size={13} />
                                                <span>{u.role_label || 'Admin Utama'}</span>
                                                <Lock size={12} style={{ color: 'var(--text-muted)' }} />
                                            </span>
                                        )}
                                    </div>

                                    <div className="users-mobile-actions">
                                        {u.role !== 'admin' && u.status === 'active' && (
                                            <button
                                                type="button"
                                                className="users-mobile-action-btn preview"
                                                onClick={() => handlePreview(u)}
                                                aria-label={`Preview ${u.name}`}
                                            >
                                                <Eye size={15} /> Preview
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            className="users-mobile-action-btn"
                                            onClick={() => openEdit(u)}
                                            aria-label={`Edit ${u.name}`}
                                        >
                                            <Edit size={15} /> Edit
                                        </button>
                                        {!isSelf && (
                                            <>
                                                <button
                                                    type="button"
                                                    className="users-mobile-action-btn"
                                                    onClick={() => setDeleteTarget(u)}
                                                    aria-label={`Nonaktifkan ${u.name}`}
                                                >
                                                    <Trash2 size={15} /> Nonaktif
                                                </button>
                                                <button
                                                    type="button"
                                                    className="users-mobile-action-btn danger"
                                                    onClick={() => setPermanentTarget(u)}
                                                    aria-label={`Hapus permanen ${u.name}`}
                                                >
                                                    <XCircle size={15} /> Hapus
                                                </button>
                                            </>
                                        )}
                                    </div>
                                </article>
                            );
                        })}
                    </div>

                    {totalPages > 0 && (
                        <div className="card users-pagination-card">
                            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} total={total} limit={LIMIT} />
                        </div>
                    )}
                </div>
            )}

            <Modal
                isOpen={showModal}
                onClose={() => setShowModal(false)}
                title={isCreate ? 'Tambah user baru' : 'Edit data user'}
                size="md"
                footer={
                    <div style={{ display: 'flex', width: '100%', gap: 10, justifyContent: 'flex-end' }}>
                        <button type="button" className="btn btn-ghost btn-md" onClick={() => setShowModal(false)}>Batal</button>
                        <button
                            type="button"
                            className="btn btn-primary btn-md"
                            style={{ minWidth: 120 }}
                            onClick={handleSave as unknown as (e: MouseEvent<HTMLButtonElement>) => void}
                            disabled={saving}
                        >
                            {saving ? <span className="spinner" /> : (isCreate ? 'Simpan user' : 'Simpan perubahan')}
                        </button>
                    </div>
                }
            >
                <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div className="form-group">
                        <label className="form-label" htmlFor="user-name">Nama lengkap</label>
                        <input
                            id="user-name"
                            className="form-input"
                            style={{ minHeight: 44 }}
                            placeholder="Contoh: Ahmad Fauzi"
                            value={editForm.name}
                            onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))}
                            required
                        />
                    </div>

                    <div className="grid-2-cols" style={{ gap: 14 }}>
                        <div className="form-group">
                            <label className="form-label" htmlFor="user-email">Alamat email</label>
                            <input
                                id="user-email"
                                type="email"
                                className="form-input"
                                style={{ minHeight: 44 }}
                                placeholder="nama@email.com"
                                value={editForm.email}
                                onChange={(e) => setEditForm((p) => ({ ...p, email: e.target.value }))}
                                required
                            />
                        </div>
                        <div className="form-group">
                            <label className="form-label" htmlFor="user-password">
                                {isCreate ? 'Password awal' : 'Ganti password (opsional)'}
                            </label>
                            <input
                                id="user-password"
                                type="password"
                                className="form-input"
                                style={{ minHeight: 44 }}
                                minLength={isCreate ? 8 : undefined}
                                value={editForm.password}
                                onChange={(e) => setEditForm((p) => ({ ...p, password: e.target.value }))}
                                required={isCreate}
                                placeholder={isCreate ? 'Minimal 8 karakter' : 'Kosongkan jika tetap'}
                            />
                        </div>
                    </div>

                    <div style={{ height: 1, background: 'var(--border-light)' }} />

                    <div className="grid-2-cols" style={{ gap: 14 }}>
                        <div className="form-group">
                            <label className="form-label" htmlFor="user-role">Role</label>
                            <select
                                id="user-role"
                                className="form-input"
                                style={{ minHeight: 44 }}
                                value={editForm.role_key}
                                disabled={editTarget?.id === currentUser?.id}
                                onChange={(e) => {
                                    const chosen = rolesList.find((r) => r.key === e.target.value);
                                    setEditForm((p) => ({
                                        ...p,
                                        role_key: e.target.value,
                                        role: chosen ? chosen.base_role : p.role,
                                        permissions: chosen && chosen.base_role === 'admin' && Array.isArray(chosen.permissions) ? chosen.permissions : [],
                                    }));
                                }}
                            >
                                {!editForm.role_key && <option value="">Admin terbatas (kustom)</option>}
                                {rolesList.map((r) => (
                                    <option key={r.key} value={r.key}>{r.label}</option>
                                ))}
                            </select>
                        </div>
                        <div className="form-group">
                            <label className="form-label" htmlFor="user-status">Status akun</label>
                            <select
                                id="user-status"
                                className="form-input"
                                style={{ minHeight: 44 }}
                                value={editForm.status}
                                onChange={(e) => setEditForm((p) => ({ ...p, status: e.target.value }))}
                            >
                                <option value="active">Aktif</option>
                                <option value="inactive">Nonaktif</option>
                                <option value="pending">Menunggu validasi</option>
                            </select>
                        </div>
                    </div>

                    {(() => {
                        const selectedRole = rolesList.find((r) => r.key === editForm.role_key);
                        if (!selectedRole) return null;
                        const activeMods = selectedRole.key === 'admin'
                            ? ['Semua menu & pengaturan sistem']
                            : selectedRole.key === 'guru'
                                ? ['Kelas, Absensi, Jurnal, Jadwal, Terobosan, Perizinan, Penitipan, lihat Santri']
                                : selectedRole.key === 'santri'
                                    ? ['Dashboard, Kelas, Kehadiran, Jurnal, Jadwal, Terobosan, Izin, Re-Santri']
                                    : (selectedRole.permissions || []).map((k) => ROLE_MODULES.find((m) => m.key === k)?.label || k);
                        return (
                            <div style={{ padding: '12px 14px', borderRadius: 12, border: '1px solid var(--border)', background: 'var(--surface-hover)' }}>
                                <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-primary)' }}>
                                    Ringkasan akses: {selectedRole.label}
                                </div>
                                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4, lineHeight: 1.4 }}>
                                    {activeMods.join(' · ')}
                                </div>
                                <button
                                    type="button"
                                    onClick={() => { setShowModal(false); setActiveTab('roles'); }}
                                    style={{ marginTop: 8, background: 'none', border: 'none', padding: 0, fontSize: 12, fontWeight: 600, color: 'var(--primary)', cursor: 'pointer' }}
                                >
                                    Ubah izin atau tambah role di tab Role &amp; hak akses
                                </button>
                            </div>
                        );
                    })()}
                </form>
            </Modal>

            <ConfirmDialog
                isOpen={!!deleteTarget}
                title="Nonaktifkan user"
                message={`Nonaktifkan akun ${deleteTarget?.name}? User tidak dapat login sampai diaktifkan kembali.`}
                onConfirm={handleDelete}
                onCancel={() => setDeleteTarget(null)}
                confirmText="Nonaktifkan"
                loading={deleteLoading}
            />

            <ConfirmDialog
                isOpen={!!permanentTarget}
                title="Hapus user permanen"
                message={`Hapus akun ${permanentTarget?.name} secara permanen? Tindakan ini tidak dapat dibatalkan.`}
                onConfirm={handlePermanentDelete}
                onCancel={() => setPermanentTarget(null)}
                confirmText="Hapus permanen"
                loading={deleteLoading}
            />

            <style>{`
                .users-page {
                    display: flex;
                    flex-direction: column;
                }
                .users-tabs {
                    display: inline-flex;
                    align-self: flex-start;
                    gap: 4px;
                    padding: 4px;
                    background: var(--surface);
                    border: 1px solid var(--border);
                    border-radius: 14px;
                    margin-bottom: 18px;
                    max-width: 100%;
                    overflow-x: auto;
                }
                .users-tab {
                    display: inline-flex;
                    align-items: center;
                    gap: 8px;
                    min-height: 40px;
                    padding: 8px 16px;
                    border-radius: 10px;
                    border: none;
                    background: transparent;
                    color: var(--text-secondary);
                    font-size: 13.5px;
                    font-weight: 600;
                    cursor: pointer;
                    white-space: nowrap;
                    transition: background-color 0.15s ease, color 0.15s ease;
                }
                .users-tab:hover {
                    color: var(--text-primary);
                    background: var(--surface-hover);
                }
                .users-tab.active {
                    background: var(--primary);
                    color: #ffffff;
                }
                .users-tab:focus-visible,
                .users-chip:focus-visible,
                .users-icon-btn:focus-visible,
                .users-mobile-action-btn:focus-visible,
                .users-role-select:focus-visible {
                    outline: 2px solid var(--primary);
                    outline-offset: 2px;
                }
                .users-tab-count {
                    font-size: 11.5px;
                    font-weight: 700;
                    padding: 2px 7px;
                    border-radius: 999px;
                    background: rgba(15, 23, 42, 0.07);
                    font-variant-numeric: tabular-nums;
                }
                .users-tab.active .users-tab-count {
                    background: rgba(255, 255, 255, 0.2);
                    color: #ffffff;
                }
                .users-panel {
                    display: flex;
                    flex-direction: column;
                    gap: 14px;
                }
                .users-role-chips {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 8px;
                }
                .users-chip {
                    display: inline-flex;
                    align-items: center;
                    gap: 7px;
                    min-height: 36px;
                    padding: 6px 12px;
                    border-radius: 999px;
                    border: 1px solid var(--border);
                    background: var(--surface);
                    color: var(--text-secondary);
                    font-size: 12.5px;
                    font-weight: 600;
                    cursor: pointer;
                    white-space: nowrap;
                    transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;
                }
                .users-chip:hover {
                    border-color: var(--primary);
                    color: var(--text-primary);
                }
                .users-chip.active {
                    background: var(--primary-glow);
                    border-color: var(--primary);
                    color: var(--primary);
                }
                .users-chip-count {
                    font-size: 11px;
                    font-weight: 700;
                    color: var(--text-muted);
                    font-variant-numeric: tabular-nums;
                }
                .users-chip.active .users-chip-count {
                    color: var(--primary);
                }
                .users-toolbar {
                    padding: 12px 14px;
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    flex-wrap: wrap;
                }
                .users-search-wrap {
                    position: relative;
                    flex: 1;
                    min-width: 220px;
                }
                .users-search-icon {
                    position: absolute;
                    left: 13px;
                    top: 50%;
                    transform: translateY(-50%);
                    color: var(--text-muted);
                    pointer-events: none;
                }
                .users-search-input {
                    padding-left: 40px;
                    min-height: 44px;
                    border-radius: 10px;
                    background: var(--bg);
                }
                .users-reset-btn {
                    min-height: 40px;
                    white-space: nowrap;
                    color: var(--text-secondary);
                }
                .users-table-card {
                    padding: 0;
                    overflow: hidden;
                    border-radius: 16px;
                }
                .users-table {
                    table-layout: fixed;
                    width: 100%;
                }
                .users-table th {
                    font-size: 12px;
                    font-weight: 600;
                    letter-spacing: 0.02em;
                    padding: 12px 16px;
                    border-bottom: 1px solid var(--border);
                }
                .users-table td {
                    padding: 12px 16px;
                    vertical-align: middle;
                }
                .users-table .col-no {
                    width: 52px;
                    text-align: center;
                    color: var(--text-muted);
                    font-size: 13px;
                    font-variant-numeric: tabular-nums;
                }
                .users-table .col-role {
                    width: 215px;
                }
                .users-table .col-status {
                    width: 112px;
                }
                .users-table .col-actions {
                    width: 176px;
                    text-align: right;
                }
                .users-identity {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    min-width: 0;
                }
                .users-avatar {
                    width: 40px;
                    height: 40px;
                    border-radius: 12px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 13px;
                    font-weight: 700;
                    flex-shrink: 0;
                }
                .users-identity-text {
                    min-width: 0;
                    flex: 1;
                }
                .users-name {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    font-weight: 600;
                    font-size: 14px;
                    color: var(--text-primary);
                    line-height: 1.3;
                }
                .users-name > span:first-child {
                    overflow: hidden;
                    text-overflow: ellipsis;
                    white-space: nowrap;
                }
                .users-self-tag {
                    flex-shrink: 0;
                    font-size: 10.5px;
                    font-weight: 700;
                    padding: 1px 6px;
                    border-radius: 999px;
                    background: var(--primary-glow);
                    color: var(--primary);
                }
                .users-email {
                    font-size: 12.5px;
                    color: var(--text-secondary);
                    overflow: hidden;
                    text-overflow: ellipsis;
                    white-space: nowrap;
                    margin-top: 2px;
                }
                .users-role-select {
                    min-height: 38px;
                    padding: 6px 10px;
                    font-size: 13px;
                    font-weight: 600;
                    border-radius: 10px;
                    background: var(--surface);
                    cursor: pointer;
                    width: 100%;
                }
                .users-locked-role {
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                    padding: 7px 10px;
                    border-radius: 10px;
                    background: var(--primary-glow);
                    color: var(--primary);
                    font-size: 12.5px;
                    font-weight: 600;
                    max-width: 100%;
                }
                .users-action-group {
                    display: inline-flex;
                    align-items: center;
                    justify-content: flex-end;
                    gap: 6px;
                }
                .users-icon-btn {
                    width: 36px;
                    height: 36px;
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    border-radius: 10px;
                    border: 1px solid var(--border-light);
                    background: var(--surface);
                    color: var(--text-secondary);
                    cursor: pointer;
                    transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;
                }
                .users-icon-btn:hover:not(:disabled) {
                    background: var(--surface-hover);
                    border-color: var(--border);
                    color: var(--text-primary);
                }
                .users-icon-btn.preview {
                    background: var(--primary-glow);
                    border-color: transparent;
                    color: var(--primary);
                }
                .users-icon-btn.preview:hover:not(:disabled) {
                    border-color: var(--primary);
                }
                .users-icon-btn.danger {
                    color: var(--error, #dc2626);
                }
                .users-icon-btn.danger:hover:not(:disabled) {
                    background: #fef2f2;
                    border-color: #fecaca;
                }
                .users-icon-btn:disabled {
                    opacity: 0.35;
                    cursor: not-allowed;
                }
                .users-mobile-list {
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                }
                .users-mobile-card {
                    padding: 14px;
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                    border-radius: 14px;
                }
                .users-mobile-top {
                    display: flex;
                    align-items: flex-start;
                    justify-content: space-between;
                    gap: 10px;
                }
                .users-mobile-role {
                    display: flex;
                    flex-direction: column;
                    gap: 6px;
                }
                .users-mobile-role-label {
                    font-size: 11.5px;
                    font-weight: 600;
                    color: var(--text-secondary);
                }
                .users-mobile-actions {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 8px;
                    padding-top: 10px;
                    border-top: 1px solid var(--border-light);
                }
                .users-mobile-action-btn {
                    flex: 1;
                    min-width: 72px;
                    min-height: 40px;
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    gap: 6px;
                    padding: 8px 10px;
                    border-radius: 10px;
                    border: 1px solid var(--border);
                    background: var(--surface);
                    color: var(--text-secondary);
                    font-size: 12.5px;
                    font-weight: 600;
                    cursor: pointer;
                }
                .users-mobile-action-btn.preview {
                    background: var(--primary-glow);
                    border-color: transparent;
                    color: var(--primary);
                }
                .users-mobile-action-btn.danger {
                    color: var(--error, #dc2626);
                    border-color: #fecaca;
                    background: #fef2f2;
                }
                .users-pagination-card {
                    padding: 4px 16px;
                    border-radius: 14px;
                }
                .users-skeleton {
                    height: 16px;
                    border-radius: 6px;
                    background: var(--surface-hover);
                }
                .users-mobile-only {
                    display: none;
                }
                @media (max-width: 900px) {
                    .users-desktop-only {
                        display: none;
                    }
                    .users-mobile-only {
                        display: flex;
                    }
                    .users-tabs {
                        width: 100%;
                    }
                    .users-tab {
                        flex: 1;
                        justify-content: center;
                    }
                }
            `}</style>
        </div>
    );
}
