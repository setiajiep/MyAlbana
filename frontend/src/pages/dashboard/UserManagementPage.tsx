import { useCallback, useEffect, useState, type FormEvent, type MouseEvent } from 'react';
import { getErrorMessage } from '../../utils/error';
import { useNavigate } from 'react-router-dom';
import { userService } from '../../services/services';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../hooks/useToast';
import { ToastContainer } from '../../components/ui/Toast';
import { Modal, ConfirmDialog } from '../../components/ui/Modal';
import { Pagination } from '../../components/ui/Pagination';
import { EmptyState } from '../../components/ui/LoadingSpinner';
import { Badge } from '../../components/ui/Badge';
import { statusBadge, statusLabel } from '../../utils/badge';
import { 
    Edit, Trash2, Settings, UserPlus, XCircle, Search, 
    AtSign, Shield, Filter, Users, UserCheck, ShieldAlert, Eye 
} from 'lucide-react';
import type { UserModel } from '../../types/models';

export function UserManagementPage() {
    const navigate = useNavigate();
    const { startPreview } = useAuth();
    type UserWithPermissions = UserModel & { permissions?: string[] | null };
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
        status: 'active', 
        password: '',
        permissions: [] as string[],
    });
    const [isCreate, setIsCreate] = useState(false);
    const [showModal, setShowModal] = useState(false);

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
            addToast('error', 'Gagal memuat list user'); 
        } finally { 
            setLoading(false); 
        }
    }, [page, search, roleFilter, addToast]);

    useEffect(() => { setPage(1); }, [search, roleFilter]);
    useEffect(() => { fetchData(); }, [fetchData]);

    const openEdit = (u: UserModel) => {
        setEditTarget(u);
        setEditForm({ 
            name: u.name, 
            email: u.email, 
            role: u.role, 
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
            status: 'active', 
            password: '',
            permissions: [],
        });
        setIsCreate(true);
        setShowModal(true);
    };

    const PERMISSION_OPTIONS = [
        { key: 'keuangan', label: 'Keuangan (Kelola Penuh)', desc: 'Baca, input, edit, dan hapus transaksi, dompet, RAB, & dapur' },
        { key: 'keuangan_view', label: 'Keuangan (Baca Saja)', desc: 'Hanya lihat ringkasan, laporan, grafik, dan riwayat transaksi' },
        { key: 'absensi', label: 'Absensi, Perizinan & Penitipan', desc: 'Akses modul absensi, izin keluar, sambang, & penitipan barang' },
        { key: 'terobosan', label: 'Lembar Terobosan', desc: 'Kelola catatan dan kirim laporan terobosan' },
        { key: 'pengajuan', label: 'Pengajuan Kembali', desc: 'Verifikasi pengajuan re-santri' },
    ];

    const togglePermission = (key: string) => {
        setEditForm(prev => {
            const exists = prev.permissions.includes(key);
            let next = exists ? prev.permissions.filter(p => p !== key) : [...prev.permissions, key];
            if (!exists && key === 'keuangan') {
                next = next.filter(p => p !== 'keuangan_view');
            } else if (!exists && key === 'keuangan_view') {
                next = next.filter(p => p !== 'keuangan');
            }
            return { ...prev, permissions: next };
        });
    };

    const handleSave = async (e: FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            const payload = {
                ...editForm,
                permissions: editForm.role === 'admin'
                    ? (editForm.permissions.length > 0 ? editForm.permissions : null)
                    : null,
            };
            if (isCreate) {
                await userService.create(payload);
                addToast('success', 'User ' + editForm.name + ' berhasil ditambahkan');
            } else if (editTarget) {
                await userService.update(editTarget.id, payload);
                addToast('success', 'Update user ' + editForm.name + ' berhasil');
            }
            setShowModal(false);
            fetchData();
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
            addToast('success', 'User ' + deleteTarget.name + ' telah dinonaktifkan');
            setDeleteTarget(null);
            fetchData();
        } catch { 
            addToast('error', 'Gagal memproses nonaktivasi user'); 
        } finally { 
            setDeleteLoading(false); 
        }
    };

    const handlePermanentDelete = async () => {
        if (!permanentTarget) return;
        setDeleteLoading(true);
        try {
            await userService.deletePermanent(permanentTarget.id);
            addToast('success', 'User ' + permanentTarget.name + ' telah dihapus permanen');
            setPermanentTarget(null);
            fetchData();
        } catch (err: unknown) {
            addToast('error', getErrorMessage(err, 'Gagal menghapus user secara permanen'));
        } finally { 
            setDeleteLoading(false); 
        }
    };

    const roleLabel: Record<string, string> = { 
        admin: 'Admin Utama', 
        guru: 'Guru / Asatidz', 
        santri: 'Santri / Siswa' 
    };
    
    const roleBadge: Record<string, 'info' | 'success' | 'neutral'> = { 
        admin: 'info', 
        guru: 'success', 
        santri: 'neutral' 
    };

    return (
        <div className="page-content" style={{ perspective: '1000px' }}>
            <ToastContainer toasts={toasts} removeToast={removeToast} />
            
            <div className="premium-header">
                <div className="premium-header-content">
                    <div className="premium-header-icon-box">
                        <Settings size={28} />
                    </div>
                    <div className="premium-header-text">
                        <h1 className="premium-header-title">Manajemen User</h1>
                        <p className="premium-header-subtitle">Pengaturan hak akses sistem, pengelolaan akun, dan status pengguna.</p>
                    </div>
                </div>
                <button className="btn btn-primary" onClick={openCreate} style={{ borderRadius: '14px', padding: '12px 24px', fontWeight: 700 }}>
                    <UserPlus size={20} /> Tambah User Baru
                </button>
            </div>

            {/* Quick Stats */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 30 }}>
                <div className="card" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 16 }}>
                    <div style={{ padding: 10, background: '#f1f5f9', borderRadius: 12, color: '#475569' }}><Users size={20}/></div>
                    <div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600 }}>Total User</div>
                        <div style={{ fontSize: 20, fontWeight: 800 }}>{total}</div>
                    </div>
                </div>
                <div className="card" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 16 }}>
                    <div style={{ padding: 10, background: 'var(--primary-glow)', borderRadius: 12, color: 'var(--primary)' }}><UserCheck size={20}/></div>
                    <div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600 }}>Status Aktif</div>
                        <div style={{ fontSize: 20, fontWeight: 800 }}>{list.filter(u => u.status === 'active').length} <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 400 }}>halaman ini</span></div>
                    </div>
                </div>
                <div className="card" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 16 }}>
                    <div style={{ padding: 10, background: '#fef2f2', borderRadius: 12, color: '#ef4444' }}><ShieldAlert size={20}/></div>
                    <div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600 }}>Role Admin</div>
                        <div style={{ fontSize: 20, fontWeight: 800 }}>{list.filter(u => u.role === 'admin').length} <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 400 }}>halaman ini</span></div>
                    </div>
                </div>
            </div>

            {/* Filters */}
            <div className="card" style={{ padding: 20, marginBottom: 24, border: '1px solid var(--border-light)', boxShadow: 'var(--shadow-xs)' }}>
                <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
                    <div style={{ position: 'relative', flex: 1, minWidth: 280 }}>
                        <Search size={18} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                        <input
                            className="form-input"
                            style={{ paddingLeft: 44, borderRadius: 12, background: '#f8fafc', border: '1px solid #e2e8f0' }}
                            placeholder="Cari berdasarkan nama atau alamat email..."
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                        />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{ color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                             <Filter size={16}/> <span style={{ fontSize: 13, fontWeight: 600 }}>Filter:</span>
                        </div>
                        <select
                            className="form-input"
                            style={{ width: 180, borderRadius: 12, background: '#f8fafc' }}
                            value={roleFilter}
                            onChange={e => setRoleFilter(e.target.value)}
                        >
                            <option value="">Semua Peranan</option>
                            <option value="admin">Administrator</option>
                            <option value="guru">Guru / Asatidz</option>
                            <option value="santri">Santri</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* Data Table */}
            <div className="card" style={{ padding: 0, overflow: 'hidden', borderRadius: 16 }}>
                <div className="table-wrapper" style={{ border: 'none' }}>
                    <table className="data-table mobile-cards">
                        <thead>
                            <tr style={{ background: '#f8fafc' }}>
                                <th style={{ width: 60, textAlign: 'center' }}>No</th>
                                <th>Informasi Pengguna</th>
                                <th>Kontak / Email</th>
                                <th style={{ width: 140 }}>Peranan</th>
                                <th style={{ width: 120 }}>Status Aktif</th>
                                <th style={{ width: 120 }}>Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                Array.from({ length: 6 }).map((_, i) => (
                                    <tr key={i}>
                                        <td data-label="No"><div style={{ height: 16, background: '#f1f5f9', borderRadius: 4 }} /></td>
                                        <td data-label="Informasi Pengguna"><div style={{ height: 16, background: '#f1f5f9', borderRadius: 4 }} /></td>
                                        <td data-label="Kontak / Email"><div style={{ height: 16, background: '#f1f5f9', borderRadius: 4 }} /></td>
                                        <td data-label="Peranan"><div style={{ height: 16, background: '#f1f5f9', borderRadius: 4 }} /></td>
                                        <td data-label="Status Aktif"><div style={{ height: 16, background: '#f1f5f9', borderRadius: 4 }} /></td>
                                        <td data-label="Aksi"><div style={{ height: 16, background: '#f1f5f9', borderRadius: 4 }} /></td>
                                    </tr>
                                ))
                            ) : list.length === 0 ? (
                                <tr><td colSpan={6} style={{ padding: '60px 0' }}><EmptyState message="Daftar user kosong atau tidak ditemukan" /></td></tr>
                            ) : list.map((u, i) => (
                                <tr key={u.id} style={{ transition: 'background 0.2s' }}>
                                    <td data-label="No" style={{ fontSize: 13, color: 'var(--text-muted)', textAlign: 'center' }}>{(page - 1) * LIMIT + i + 1}</td>
                                    <td data-label="Informasi Pengguna">
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                            <div className="avatar" style={{ 
                                                width: 40, height: 40, 
                                                fontSize: 14, fontWeight: 700,
                                                background: u.role === 'admin' ? '#fee2e2' : 'var(--primary-glow)',
                                                color: u.role === 'admin' ? '#ef4444' : 'var(--primary)',
                                                borderRadius: 12,
                                                border: '1px solid rgba(0,0,0,0.05)'
                                            }}>
                                                {u.name.split(' ').map(n => n[0]).slice(0, 2).join('')}
                                            </div>
                                            <div style={{ textAlign: 'left' }}>
                                                <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text-primary)' }}>{u.name}</div>
                                                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>ID: {u.id.toString().slice(0, 8)}...</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td data-label="Kontak / Email">
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--text-secondary)' }}>
                                            <AtSign size={13} style={{ color: 'var(--text-muted)' }} />
                                            {u.email}
                                        </div>
                                    </td>
                                    <td data-label="Peranan">
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'flex-start' }}>
                                            <Badge variant={(roleBadge[u.role] as 'success' | 'warning' | 'error' | 'info' | 'neutral') || 'neutral'}>
                                                <Shield size={11} style={{ marginRight: 4 }}/>
                                                {u.role === 'admin' && Array.isArray(u.permissions) && u.permissions.length > 0
                                                    ? 'Admin Terbatas'
                                                    : (roleLabel[u.role] || u.role)}
                                            </Badge>
                                            {u.role === 'admin' && Array.isArray(u.permissions) && u.permissions.length > 0 && (
                                                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                                                    {u.permissions.join(', ')}
                                                </span>
                                            )}
                                        </div>
                                    </td>
                                    <td data-label="Status Aktif">
                                        <Badge variant={statusBadge(u.status)}>
                                            {statusLabel(u.status)}
                                        </Badge>
                                    </td>
                                    <td data-label="Aksi">
                                        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                                            {u.role !== 'admin' && u.status === 'active' && (
                                                <button
                                                    type="button"
                                                    className="btn btn-ghost btn-sm"
                                                    onClick={async () => {
                                                        try {
                                                            await startPreview({ user_id: u.id });
                                                            navigate('/dashboard');
                                                        } catch (err: unknown) {
                                                            addToast('error', getErrorMessage(err, 'Gagal membuka mode preview'));
                                                        }
                                                    }}
                                                    title={`Preview tampilan ${u.role}`}
                                                    aria-label={`Preview ${u.name}`}
                                                    style={{ width: 34, height: 34, padding: 0, borderRadius: 10, background: 'var(--primary-glow)', color: 'var(--primary)' }}
                                                >
                                                    <Eye size={16} />
                                                </button>
                                            )}
                                            <button 
                                                className="btn btn-ghost btn-sm" 
                                                onClick={() => openEdit(u)} 
                                                title="Edit Detail User"
                                                style={{ width: 34, height: 34, padding: 0, borderRadius: 10, background: '#f8fafc' }}
                                            >
                                                <Edit size={16} />
                                            </button>
                                            <button 
                                                className="btn btn-ghost btn-sm" 
                                                onClick={() => setDeleteTarget(u)} 
                                                title="Nonaktifkan" 
                                                style={{ width: 34, height: 34, padding: 0, borderRadius: 10, background: '#f8fafc', color: 'var(--text-muted)' }}
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                            <button 
                                                className="btn btn-ghost btn-sm" 
                                                onClick={() => setPermanentTarget(u)} 
                                                title="HAPUS PERMANEN" 
                                                style={{ width: 34, height: 34, padding: 0, borderRadius: 10, background: '#fef2f2', color: 'var(--error)' }}
                                            >
                                                <XCircle size={16} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div style={{ padding: '0 20px', borderTop: '1px solid var(--border-light)' }}>
                    <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} total={total} limit={LIMIT} />
                </div>
            </div>

            {/* Integrated Modal with robust layout */}
            <Modal
                isOpen={showModal}
                onClose={() => setShowModal(false)}
                title={isCreate ? 'Konfigurasi User Baru' : 'Perbarui Profil User'}
                size="md"
                footer={
                    <div style={{ display: 'flex', width: '100%', gap: 12, justifyContent: 'flex-end' }}>
                        <button className="btn btn-ghost btn-md" style={{ borderRadius: 10, padding: '10px 20px' }} onClick={() => setShowModal(false)}>Batalkan</button>
                        <button 
                            className="btn btn-primary btn-md" 
                            style={{ borderRadius: 10, padding: '10px 24px', minWidth: 120, boxShadow: '0 4px 12px var(--primary-shadow)' }}
                            onClick={handleSave as unknown as (e: MouseEvent<HTMLButtonElement>) => void} 
                            disabled={saving}
                        >
                            {saving ? <span className="spinner" /> : (isCreate ? 'Simpan User' : 'Perbarui Data')}
                        </button>
                    </div>
                }
            >
                <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 20, padding: '4px 2px' }}>
                    <div className="form-group">
                        <label className="form-label" style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Nama Lengkap</label>
                        <input 
                            className="form-input" 
                            style={{ padding: '12px 14px', borderRadius: 10, background: '#f8fafc' }}
                            placeholder="Contoh: Ahmad Fauzi"
                            value={editForm.name} 
                            onChange={e => setEditForm(p => ({ ...p, name: e.target.value }))} 
                            required 
                        />
                    </div>
                    
                    <div className="grid-2-cols" style={{ gap: 16 }}>
                        <div className="form-group">
                            <label className="form-label" style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Alamat Email</label>
                            <input 
                                type="email" 
                                className="form-input" 
                                style={{ padding: '12px 14px', borderRadius: 10, background: '#f8fafc' }}
                                placeholder="nama@email.com"
                                value={editForm.email} 
                                onChange={e => setEditForm(p => ({ ...p, email: e.target.value }))} 
                                required 
                            />
                        </div>
                        {isCreate ? (
                            <div className="form-group">
                                <label className="form-label" style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Password Awal</label>
                                <input 
                                    type="password" 
                                    className="form-input" 
                                    style={{ padding: '12px 14px', borderRadius: 10, background: '#f8fafc' }}
                                    value={editForm.password} 
                                    onChange={e => setEditForm(p => ({ ...p, password: e.target.value }))} 
                                    required 
                                    placeholder="Minimal 6 karakter" 
                                />
                            </div>
                        ) : (
                            <div className="form-group">
                                <label className="form-label" style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Ganti Password (Opsional)</label>
                                <input 
                                    type="password" 
                                    className="form-input" 
                                    style={{ padding: '12px 14px', borderRadius: 10, background: '#f8fafc' }}
                                    value={editForm.password} 
                                    onChange={e => setEditForm(p => ({ ...p, password: e.target.value }))} 
                                    placeholder="Kosongkan jika tidak diganti" 
                                />
                            </div>
                        )}
                    </div>

                    <div style={{ height: 1, background: 'var(--border-light)', margin: '4px 0' }} />

                    <div className="grid-2-cols" style={{ gap: 16 }}>
                        <div className="form-group">
                            <label className="form-label" style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Peranan / Role</label>
                            <select 
                                className="form-input" 
                                style={{ padding: '12px 14px', borderRadius: 10, background: '#f8fafc' }}
                                value={editForm.role} 
                                onChange={e => setEditForm(p => ({ ...p, role: e.target.value }))}
                            >
                                <option value="admin">Administrator (Menu Lengkap)</option>
                                <option value="guru">Guru / Pengajar</option>
                                <option value="santri">Santri (Akses Terbatas)</option>
                            </select>
                        </div>
                        <div className="form-group">
                            <label className="form-label" style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Status Akun</label>
                            <select 
                                className="form-input" 
                                style={{ padding: '12px 14px', borderRadius: 10, background: '#f8fafc' }}
                                value={editForm.status} 
                                onChange={e => setEditForm(p => ({ ...p, status: e.target.value }))}
                            >
                                <option value="active">🟢 Aktif & Bisa Login</option>
                                <option value="inactive">🔴 Nonaktif</option>
                                <option value="pending">🟡 Menunggu Validasi</option>
                            </select>
                        </div>
                    </div>

                    {editForm.role === 'admin' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: '14px 16px', borderRadius: 12, border: '1px solid var(--border)', background: 'var(--background)' }}>
                            <div>
                                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>Izin Modul Admin Terbatas (Opsional)</div>
                                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                                    Kosongkan semua untuk <strong>Admin Penuh</strong>. Centang modul tertentu bila ingin membatasi akses.
                                </div>
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                {PERMISSION_OPTIONS.map((opt) => {
                                    const checked = editForm.permissions.includes(opt.key);
                                    return (
                                        <label
                                            key={opt.key}
                                            style={{
                                                display: 'flex',
                                                alignItems: 'flex-start',
                                                gap: 10,
                                                padding: '8px 10px',
                                                borderRadius: 8,
                                                border: `1px solid ${checked ? 'var(--primary)' : 'var(--border-light)'}`,
                                                background: checked ? 'var(--primary-glow)' : 'var(--surface)',
                                                cursor: 'pointer',
                                            }}
                                        >
                                            <input
                                                type="checkbox"
                                                checked={checked}
                                                onChange={() => togglePermission(opt.key)}
                                                style={{ marginTop: 2, accentColor: 'var(--primary)', width: 16, height: 16 }}
                                            />
                                            <div style={{ lineHeight: 1.35 }}>
                                                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{opt.label}</div>
                                                <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>{opt.desc}</div>
                                            </div>
                                        </label>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </form>
            </Modal>

            {/* Confirmations are already premium in Modal.tsx */}
            <ConfirmDialog
                isOpen={!!deleteTarget}
                title="Nonaktifkan User"
                message={`Anda akan menonaktifkan akun ${deleteTarget?.name}. User ini tidak akan bisa login sampai diaktifkan kembali. Lanjutkan?`}
                onConfirm={handleDelete}
                onCancel={() => setDeleteTarget(null)}
                confirmText="Ya, Nonaktifkan"
                loading={deleteLoading}
            />

            <ConfirmDialog
                isOpen={!!permanentTarget}
                title="Peringatan: Hapus Permanen"
                message={`PERINGATAN: Anda akan menghapus user ${permanentTarget?.name} secara PERMANEN. Seluruh data terkait user ini akan hilang dan tidak dapat dikembalikan. Ketik 'KONFIRMASI' untuk melanjutkan? (Saat ini langsung hapus)`}
                onConfirm={handlePermanentDelete}
                onCancel={() => setPermanentTarget(null)}
                confirmText="HAPUS PERMANEN"
                loading={deleteLoading}
            />
        </div>
    );
}

