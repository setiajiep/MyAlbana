import { useState, type FormEvent } from 'react';
import { Plus, Edit, Trash2, Lock, Check, Minus, Users } from 'lucide-react';
import { roleService } from '../../services/services';
import { getErrorMessage } from '../../utils/error';
import { Modal, ConfirmDialog } from '../ui/Modal';
import { Badge } from '../ui/Badge';
import type { RoleModel } from '../../types/models';

export const ROLE_MODULES: Array<{ key: string; shortLabel: string; label: string; desc: string }> = [
    { key: 'keuangan', shortLabel: 'Keuangan Penuh', label: 'Keuangan (Kelola Penuh)', desc: 'Baca, input, edit, hapus transaksi, dompet, RAB, dan dapur' },
    { key: 'keuangan_view', shortLabel: 'Keuangan Baca', label: 'Keuangan (Baca Saja)', desc: 'Lihat ringkasan, laporan, grafik, dan riwayat tanpa mengubah data' },
    { key: 'absensi', shortLabel: 'Absensi & Izin', label: 'Absensi, Izin Keluar & Penitipan', desc: 'Kelola absensi, perizinan keluar/sambang, dan penitipan barang' },
    { key: 'terobosan', shortLabel: 'Terobosan', label: 'Lembar Terobosan', desc: 'Kelola catatan dan kirim laporan terobosan' },
    { key: 'pengajuan', shortLabel: 'Pengajuan', label: 'Pengajuan Kembali', desc: 'Lihat dan setujui/tolak pengajuan kembali santri (alumni)' },
];

function slugifyKey(value: string): string {
    return value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 40);
}

function getSystemDefaultAccess(roleKey: string, modKey: string): boolean {
    if (roleKey === 'admin') return true;
    if (roleKey === 'guru') return modKey === 'absensi' || modKey === 'terobosan';
    if (roleKey === 'santri') return modKey === 'pengajuan';
    return false;
}

interface RoleAccessPanelProps {
    roles: RoleModel[];
    loading: boolean;
    onRefresh: () => Promise<void>;
    onFilterUsersByRole: (roleKey: string) => void;
    addToast: (type: 'success' | 'error' | 'warning' | 'info', message: string) => void;
}

export function RoleAccessPanel({ roles, loading, onRefresh, onFilterUsersByRole, addToast }: RoleAccessPanelProps) {
    const [savingKey, setSavingKey] = useState<string | null>(null);
    const [modalOpen, setModalOpen] = useState(false);
    const [editingRole, setEditingRole] = useState<RoleModel | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<RoleModel | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [form, setForm] = useState({
        label: '',
        key: '',
        description: '',
        permissions: [] as string[],
    });

    const openCreate = () => {
        setEditingRole(null);
        setForm({ label: '', key: '', description: '', permissions: ['absensi'] });
        setModalOpen(true);
    };

    const openEdit = (role: RoleModel) => {
        setEditingRole(role);
        setForm({
            label: role.label,
            key: role.key,
            description: role.description || '',
            permissions: Array.isArray(role.permissions) ? role.permissions : [],
        });
        setModalOpen(true);
    };

    const toggleFormPermission = (modKey: string) => {
        setForm((prev) => {
            const exists = prev.permissions.includes(modKey);
            let next = exists ? prev.permissions.filter((p) => p !== modKey) : [...prev.permissions, modKey];
            if (!exists && modKey === 'keuangan') next = next.filter((p) => p !== 'keuangan_view');
            if (!exists && modKey === 'keuangan_view') next = next.filter((p) => p !== 'keuangan');
            return { ...prev, permissions: next };
        });
    };

    const handleMatrixToggle = async (role: RoleModel, modKey: string) => {
        if (role.is_system || role.base_role !== 'admin') return;
        const current = Array.isArray(role.permissions) ? role.permissions : [];
        const has = current.includes(modKey);
        let next = has ? current.filter((p) => p !== modKey) : [...current, modKey];
        if (!has && modKey === 'keuangan') next = next.filter((p) => p !== 'keuangan_view');
        if (!has && modKey === 'keuangan_view') next = next.filter((p) => p !== 'keuangan');

        if (next.length === 0) {
            addToast('warning', 'Minimal 1 modul harus aktif agar role tidak berubah menjadi Admin Utama penuh.');
            return;
        }

        setSavingKey(`${role.key}:${modKey}`);
        try {
            const res = await roleService.update(role.key, { permissions: next });
            addToast('success', res.message || `Akses ${role.label} diperbarui`);
            await onRefresh();
        } catch (err: unknown) {
            addToast('error', getErrorMessage(err, 'Gagal memperbarui hak akses role'));
        } finally {
            setSavingKey(null);
        }
    };

    const handleSave = async (e: FormEvent) => {
        e.preventDefault();
        if (!form.label.trim()) return;
        setSubmitting(true);
        try {
            if (editingRole) {
                const payload: { label: string; description: string; permissions?: string[] } = {
                    label: form.label.trim(),
                    description: form.description.trim(),
                };
                if (!editingRole.is_system && editingRole.base_role === 'admin') {
                    payload.permissions = form.permissions;
                }
                const res = await roleService.update(editingRole.key, payload);
                addToast('success', res.message || 'Role berhasil diperbarui');
            } else {
                const res = await roleService.create({
                    label: form.label.trim(),
                    key: form.key.trim() || slugifyKey(form.label),
                    description: form.description.trim(),
                    base_role: 'admin',
                    permissions: form.permissions,
                });
                addToast('success', res.message || 'Role baru berhasil ditambahkan');
            }
            setModalOpen(false);
            await onRefresh();
        } catch (err: unknown) {
            addToast('error', getErrorMessage(err, 'Gagal menyimpan role'));
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async () => {
        if (!deleteTarget) return;
        setSubmitting(true);
        try {
            const res = await roleService.delete(deleteTarget.key);
            addToast('success', res.message || 'Role berhasil dihapus');
            setDeleteTarget(null);
            await onRefresh();
        } catch (err: unknown) {
            addToast('error', getErrorMessage(err, 'Gagal menghapus role'));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="card" style={{ padding: '18px 20px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <div>
                    <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>Matriks Role &amp; Hak Akses</h2>
                    <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '4px 0 0' }}>
                        Klik tombol modul pada role khusus untuk langsung mengubah akses. Perubahan otomatis berlaku ke semua user di role tersebut saat muat ulang.
                    </p>
                </div>
                <button
                    type="button"
                    className="btn btn-primary"
                    onClick={openCreate}
                    style={{ minHeight: 44, padding: '10px 18px', borderRadius: 12, fontWeight: 600 }}
                >
                    <Plus size={18} /> Tambah role
                </button>
            </div>

            <div className="card" style={{ padding: 0, overflow: 'hidden', borderRadius: 16 }}>
                <div className="table-wrapper" style={{ border: 'none' }}>
                    <table className="data-table">
                        <thead>
                            <tr style={{ background: 'var(--surface-hover)' }}>
                                <th style={{ minWidth: 220 }}>Role</th>
                                {ROLE_MODULES.map((m) => (
                                    <th key={m.key} style={{ textAlign: 'center', minWidth: 112 }} title={m.desc}>
                                        {m.shortLabel}
                                    </th>
                                ))}
                                <th style={{ textAlign: 'right', minWidth: 120 }}>Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan={ROLE_MODULES.length + 2} style={{ textAlign: 'center', padding: 36, color: 'var(--text-muted)' }}>
                                        Memuat daftar role...
                                    </td>
                                </tr>
                            ) : roles.map((r) => {
                                const editableMatrix = !r.is_system && r.base_role === 'admin';
                                return (
                                    <tr key={r.key}>
                                        <td>
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                                    <span style={{ fontWeight: 700, fontSize: 14, color: 'var(--text-primary)' }}>{r.label}</span>
                                                    <Badge variant={r.is_system ? 'neutral' : 'info'}>
                                                        {r.is_system ? 'Bawaan' : 'Khusus'}
                                                    </Badge>
                                                </div>
                                                {r.description && (
                                                    <span style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.35 }}>{r.description}</span>
                                                )}
                                                <button
                                                    type="button"
                                                    onClick={() => onFilterUsersByRole(r.key)}
                                                    style={{
                                                        alignSelf: 'flex-start',
                                                        display: 'inline-flex',
                                                        alignItems: 'center',
                                                        gap: 5,
                                                        fontSize: 12,
                                                        fontWeight: 600,
                                                        color: 'var(--primary)',
                                                        background: 'none',
                                                        border: 'none',
                                                        padding: 0,
                                                        cursor: 'pointer',
                                                    }}
                                                >
                                                    <Users size={12} /> {r.user_count} user
                                                </button>
                                            </div>
                                        </td>

                                        {ROLE_MODULES.map((m) => {
                                            const active = editableMatrix
                                                ? (r.permissions || []).includes(m.key)
                                                : getSystemDefaultAccess(r.key, m.key);
                                            const busy = savingKey === `${r.key}:${m.key}`;

                                            if (!editableMatrix) {
                                                return (
                                                    <td key={m.key} style={{ textAlign: 'center' }}>
                                                        <span
                                                            title={active ? `Akses bawaan ${r.label}` : `Tidak tersedia untuk ${r.label}`}
                                                            style={{
                                                                display: 'inline-flex',
                                                                alignItems: 'center',
                                                                justifyContent: 'center',
                                                                width: 34,
                                                                height: 34,
                                                                borderRadius: 10,
                                                                background: active ? 'var(--primary-glow)' : 'var(--surface-hover)',
                                                                color: active ? 'var(--primary)' : 'var(--text-muted)',
                                                            }}
                                                        >
                                                            {active ? <Check size={16} /> : <Minus size={14} />}
                                                        </span>
                                                    </td>
                                                );
                                            }

                                            return (
                                                <td key={m.key} style={{ textAlign: 'center' }}>
                                                    <button
                                                        type="button"
                                                        disabled={busy}
                                                        aria-pressed={active}
                                                        aria-label={`${active ? 'Nonaktifkan' : 'Aktifkan'} ${m.label} untuk ${r.label}`}
                                                        onClick={() => handleMatrixToggle(r, m.key)}
                                                        style={{
                                                            display: 'inline-flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'center',
                                                            width: 44,
                                                            height: 44,
                                                            borderRadius: 12,
                                                            border: `1px solid ${active ? 'var(--primary)' : 'var(--border)'}`,
                                                            background: active ? 'var(--primary)' : 'var(--surface)',
                                                            color: active ? '#ffffff' : 'var(--text-muted)',
                                                            cursor: busy ? 'wait' : 'pointer',
                                                            opacity: busy ? 0.6 : 1,
                                                            transition: 'background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease',
                                                        }}
                                                    >
                                                        {active ? <Check size={18} /> : <Minus size={16} />}
                                                    </button>
                                                </td>
                                            );
                                        })}

                                        <td style={{ textAlign: 'right' }}>
                                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                                                <button
                                                    type="button"
                                                    className="btn btn-ghost btn-sm"
                                                    onClick={() => openEdit(r)}
                                                    aria-label={`Edit role ${r.label}`}
                                                    style={{ width: 38, height: 38, padding: 0, borderRadius: 10 }}
                                                >
                                                    <Edit size={16} />
                                                </button>
                                                {r.is_system ? (
                                                    <span
                                                        title="Role bawaan tidak dapat dihapus"
                                                        style={{
                                                            display: 'inline-flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'center',
                                                            width: 38,
                                                            height: 38,
                                                            color: 'var(--text-muted)',
                                                        }}
                                                    >
                                                        <Lock size={15} />
                                                    </span>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        className="btn btn-ghost btn-sm"
                                                        disabled={r.user_count > 0}
                                                        title={r.user_count > 0 ? `Pindahkan ${r.user_count} user dulu sebelum menghapus` : `Hapus role ${r.label}`}
                                                        aria-label={`Hapus role ${r.label}`}
                                                        onClick={() => setDeleteTarget(r)}
                                                        style={{
                                                            width: 38,
                                                            height: 38,
                                                            padding: 0,
                                                            borderRadius: 10,
                                                            color: r.user_count > 0 ? 'var(--text-muted)' : 'var(--error)',
                                                            opacity: r.user_count > 0 ? 0.45 : 1,
                                                        }}
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>

            <Modal
                isOpen={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editingRole ? `Edit role: ${editingRole.label}` : 'Tambah role baru'}
                size="md"
                footer={
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, width: '100%' }}>
                        <button type="button" className="btn btn-ghost btn-md" onClick={() => setModalOpen(false)}>Batal</button>
                        <button type="submit" form="role-form" className="btn btn-primary btn-md" disabled={submitting}>
                            {submitting ? 'Menyimpan...' : editingRole ? 'Simpan perubahan' : 'Simpan role'}
                        </button>
                    </div>
                }
            >
                <form id="role-form" onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div className="form-group">
                        <label className="form-label" htmlFor="role-label">Nama role</label>
                        <input
                            id="role-label"
                            className="form-input"
                            placeholder="Contoh: Bendahara Dapur"
                            value={form.label}
                            onChange={(e) => setForm((p) => ({
                                ...p,
                                label: e.target.value,
                                key: editingRole ? p.key : slugifyKey(e.target.value),
                            }))}
                            required
                        />
                    </div>

                    {!editingRole && (
                        <div className="form-group">
                            <label className="form-label" htmlFor="role-key">Kode role</label>
                            <input
                                id="role-key"
                                className="form-input"
                                placeholder="bendahara_dapur"
                                value={form.key}
                                onChange={(e) => setForm((p) => ({ ...p, key: slugifyKey(e.target.value) }))}
                                required
                            />
                        </div>
                    )}

                    <div className="form-group">
                        <label className="form-label" htmlFor="role-desc">Deskripsi singkat</label>
                        <input
                            id="role-desc"
                            className="form-input"
                            placeholder="Tugas utama atau cakupan akses role ini"
                            value={form.description}
                            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                        />
                    </div>

                    {(!editingRole || (!editingRole.is_system && editingRole.base_role === 'admin')) && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            <span className="form-label" style={{ marginBottom: 0 }}>Modul yang dapat diakses</span>
                            {ROLE_MODULES.map((m) => {
                                const checked = form.permissions.includes(m.key);
                                return (
                                    <label
                                        key={m.key}
                                        style={{
                                            display: 'flex',
                                            alignItems: 'flex-start',
                                            gap: 10,
                                            padding: '10px 12px',
                                            borderRadius: 10,
                                            border: `1px solid ${checked ? 'var(--primary)' : 'var(--border)'}`,
                                            background: checked ? 'var(--primary-glow)' : 'var(--surface)',
                                            cursor: 'pointer',
                                        }}
                                    >
                                        <input
                                            type="checkbox"
                                            checked={checked}
                                            onChange={() => toggleFormPermission(m.key)}
                                            style={{ marginTop: 2, accentColor: 'var(--primary)', width: 16, height: 16 }}
                                        />
                                        <div style={{ lineHeight: 1.35 }}>
                                            <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)' }}>{m.label}</div>
                                            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{m.desc}</div>
                                        </div>
                                    </label>
                                );
                            })}
                        </div>
                    )}
                </form>
            </Modal>

            <ConfirmDialog
                isOpen={!!deleteTarget}
                title="Hapus role"
                message={`Hapus role "${deleteTarget?.label}"? Tindakan ini tidak bisa dibatalkan.`}
                confirmText="Hapus role"
                onConfirm={handleDelete}
                onCancel={() => setDeleteTarget(null)}
                loading={submitting}
            />
        </div>
    );
}
