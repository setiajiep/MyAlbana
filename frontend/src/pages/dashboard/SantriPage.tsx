import React, { useEffect, useState } from 'react';
import { santriService } from '../../services/services';
import { useAuth } from '../../contexts/AuthContext';
import { Badge, statusBadge, statusLabel } from '../../components/ui/Badge';
import { Pagination } from '../../components/ui/Pagination';
import { Modal, ConfirmDialog } from '../../components/ui/Modal';
import { EmptyState } from '../../components/ui/LoadingSpinner';
import { useToast } from '../../hooks/useToast';
import { useDebounce } from '../../hooks/useDebounce';
import { ToastContainer } from '../../components/ui/Toast';
import { Search, Edit, Trash2, Users, MapPin, XCircle, Phone, UserCheck } from 'lucide-react';
import type { Santri } from '../../types/models';

const formatWaUrl = (raw?: string) => {
    if (!raw) return null;
    const digits = raw.replace(/\D/g, '');
    if (!digits) return null;
    const normalized = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
    return `https://wa.me/${normalized}`;
};

export function SantriPage() {
    const { user } = useAuth();
    const isAdmin = user?.role === 'admin';
    const [santriList, setSantriList] = useState<Santri[]>([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [total, setTotal] = useState(0);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [editModal, setEditModal] = useState<Santri | null>(null);
    const [detailModal, setDetailModal] = useState<Santri | null>(null);
    const [deleteConfirm, setDeleteConfirm] = useState<Santri | null>(null);
    const [permanentDelete, setPermanentDelete] = useState<Santri | null>(null);
    const [deleteLoading, setDeleteLoading] = useState(false);
    const [editForm, setEditForm] = useState<Partial<Santri>>({});
    const [editLoading, setEditLoading] = useState(false);
    const { toasts, addToast, removeToast } = useToast();

    const debouncedSearch = useDebounce(search, 400);
    const LIMIT = 10;

    const fetchData = async () => {
        setLoading(true);
        try {
            const params: Record<string, string | number> = { page, limit: LIMIT };
            if (debouncedSearch) params.search = debouncedSearch;
            if (statusFilter) params.status = statusFilter;

            const res = await santriService.getAll(params);
            setSantriList(res.data || []);
            setTotal(res.meta?.total || 0);
            setTotalPages(res.meta?.totalPages || 1);
        } catch {
            addToast('error', 'Gagal memuat data santri');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { setPage(1); }, [debouncedSearch, statusFilter]);
    useEffect(() => { fetchData(); }, [page, debouncedSearch, statusFilter]);

    const handleDelete = async () => {
        if (!deleteConfirm) return;
        setDeleteLoading(true);
        try {
            await santriService.delete(deleteConfirm.id);
            addToast('success', 'Santri berhasil dinonaktifkan');
            setDeleteConfirm(null);
            fetchData();
        } catch {
            addToast('error', 'Gagal menghapus santri');
        } finally {
            setDeleteLoading(false);
        }
    };

    const handlePermanentDelete = async () => {
        if (!permanentDelete) return;
        setDeleteLoading(true);
        try {
            await santriService.deletePermanent(permanentDelete.id);
            addToast('success', 'Santri dan akun berhasil dihapus permanen');
            setPermanentDelete(null);
            fetchData();
        } catch {
            addToast('error', 'Gagal menghapus santri secara permanen');
        } finally {
            setDeleteLoading(false);
        }
    };

    const handleEdit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editModal) return;
        setEditLoading(true);
        try {
            await santriService.update(editModal.id, editForm);
            addToast('success', 'Data santri berhasil diperbarui');
            setEditModal(null);
            fetchData();
        } catch {
            addToast('error', 'Gagal memperbarui data');
        } finally {
            setEditLoading(false);
        }
    };

    const openEdit = (s: Santri) => {
        setEditModal(s);
        setEditForm({
            nama: s.nama, tanggal_lahir: s.tanggal_lahir, alamat: s.alamat,
            daerah: s.daerah, desa: s.desa, kelompok: s.kelompok || '',
            wali: s.wali, nomor_whatsapp: s.nomor_whatsapp,
        });
    };

    return (
        <div className="page-content">
            <ToastContainer toasts={toasts} removeToast={removeToast} />

            <div className="premium-header">
                <div className="premium-header-content">
                    <div className="premium-header-icon-box">
                        <Users size={28} />
                    </div>
                    <div className="premium-header-text">
                        <h1 className="premium-header-title">Direktori Santri</h1>
                        <p className="premium-header-subtitle">Kelola data santri, profil, dan informasi kelompok.</p>
                    </div>
                </div>
                {total > 0 && !loading && (
                    <div className="premium-header-badge">
                        <div className="premium-header-dot" />
                        Total {total} Santri
                    </div>
                )}
            </div>

            {/* Filters */}
            <div className="card" style={{ padding: '14px 16px', marginBottom: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ position: 'relative', width: '100%', maxWidth: 440 }}>
                    <Search size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                    <input
                        type="search"
                        className="form-input"
                        placeholder="Cari nama, email, desa, atau daerah..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        style={{ paddingLeft: 40, border: '1px solid var(--border-light)', background: 'var(--surface-hover)', width: '100%' }}
                    />
                </div>
                <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 2, WebkitOverflowScrolling: 'touch' }}>
                    {[
                        { value: '', label: 'Semua' },
                        { value: 'aktif', label: 'Aktif' },
                        { value: 'pending', label: 'Pending' },
                        { value: 'ditolak', label: 'Ditolak' },
                    ].map(opt => {
                        const active = statusFilter === opt.value;
                        return (
                            <button
                                key={opt.label}
                                type="button"
                                onClick={() => setStatusFilter(opt.value)}
                                style={{
                                    padding: '7px 14px',
                                    minHeight: 38,
                                    borderRadius: 999,
                                    fontSize: 13,
                                    fontWeight: active ? 700 : 600,
                                    whiteSpace: 'nowrap',
                                    flexShrink: 0,
                                    background: active ? 'var(--primary)' : 'var(--surface-hover)',
                                    color: active ? 'var(--ivory)' : 'var(--text-secondary)',
                                    border: `1px solid ${active ? 'var(--primary)' : 'var(--border)'}`,
                                    transition: 'var(--transition)'
                                }}
                            >
                                {opt.label}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Santri Cards Grid */}
            {loading ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))', gap: 14 }}>
                    {Array.from({ length: 6 }).map((_, i) => (
                        <div key={i} className="card" style={{ height: 152, animation: 'pulse 1.5s ease-in-out infinite' }} />
                    ))}
                </div>
            ) : santriList.length === 0 ? (
                <div className="card" style={{ padding: '48px 16px' }}>
                    <EmptyState message={search || statusFilter ? 'Tidak ada santri yang cocok dengan filter.' : 'Belum ada data santri terdaftar.'} />
                </div>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))', gap: 14 }}>
                    {santriList.map((s) => {
                        const waUrl = formatWaUrl(s.nomor_whatsapp);
                        const initials = (s.nama || 'S').split(' ').filter(Boolean).map(n => n[0]).slice(0, 2).join('').toUpperCase() || 'S';
                        return (
                            <div
                                key={s.id}
                                className="card"
                                onClick={() => setDetailModal(s)}
                                style={{
                                    padding: 18,
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: 14,
                                    height: '100%',
                                    cursor: 'pointer'
                                }}
                            >
                                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, minWidth: 0, flex: 1 }}>
                                        <div style={{
                                            width: 42, height: 42, borderRadius: 12,
                                            background: 'var(--primary-glow)',
                                            color: 'var(--primary)', fontWeight: 700, fontSize: 14,
                                            display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                                            border: '1px solid var(--border)'
                                        }}>
                                            {initials}
                                        </div>
                                        <div style={{ minWidth: 0, flex: 1 }}>
                                            <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--text-primary)', lineHeight: 1.35, wordBreak: 'break-word' }}>
                                                {s.nama}
                                            </div>
                                            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', display: 'flex', alignItems: 'flex-start', gap: 4, marginTop: 3, lineHeight: 1.35, wordBreak: 'break-word' }}>
                                                <MapPin size={12} style={{ flexShrink: 0, marginTop: 2, color: 'var(--primary)' }} />
                                                <span>{[s.desa, s.daerah].filter(Boolean).join(', ') || '-'}</span>
                                            </div>
                                        </div>
                                    </div>
                                    <div style={{ flexShrink: 0 }}>
                                        <Badge variant={statusBadge(s.status)}>{statusLabel(s.status)}</Badge>
                                    </div>
                                </div>

                                <div style={{
                                    padding: '10px 12px',
                                    borderRadius: 12,
                                    background: 'var(--surface-hover)',
                                    border: '1px solid var(--border-light)',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: 6,
                                    fontSize: 12.5
                                }}>
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                                        <span style={{ color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                                            <UserCheck size={13} /> Wali: <strong style={{ color: 'var(--text-primary)' }}>{s.wali || '-'}</strong>
                                        </span>
                                        {s.kelompok && (
                                            <span style={{
                                                padding: '2px 8px', background: 'var(--surface)', color: 'var(--text-secondary)',
                                                borderRadius: 6, fontSize: 11.5, fontWeight: 700, border: '1px solid var(--border)'
                                            }}>
                                                {s.kelompok}
                                            </span>
                                        )}
                                    </div>
                                    {s.nomor_whatsapp && (
                                        waUrl ? (
                                            <a
                                                href={waUrl}
                                                target="_blank"
                                                rel="noreferrer"
                                                onClick={(e) => e.stopPropagation()}
                                                style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--primary)', fontWeight: 600, width: 'fit-content' }}
                                            >
                                                <Phone size={12} /> {s.nomor_whatsapp}
                                            </a>
                                        ) : (
                                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--text-secondary)' }}>
                                                <Phone size={12} /> {s.nomor_whatsapp}
                                            </span>
                                        )
                                    )}
                                </div>

                                {isAdmin && (
                                    <div
                                        onClick={(e) => e.stopPropagation()}
                                        style={{
                                            display: 'flex',
                                            gap: 8,
                                            justifyContent: 'flex-end',
                                            marginTop: 'auto',
                                            paddingTop: 10,
                                            borderTop: '1px solid var(--border-light)'
                                        }}
                                    >
                                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => openEdit(s)} title="Edit Profil" aria-label={`Edit ${s.nama}`} style={{ width: 44, height: 44, padding: 0, background: 'var(--surface-hover)', border: '1px solid var(--border)' }}>
                                            <Edit size={16} />
                                        </button>
                                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDeleteConfirm(s)} title="Nonaktifkan Santri" aria-label={`Nonaktifkan ${s.nama}`} style={{ width: 44, height: 44, padding: 0, color: 'var(--text-muted)', background: 'var(--surface-hover)', border: '1px solid var(--border)' }}>
                                            <Trash2 size={16} />
                                        </button>
                                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setPermanentDelete(s)} title="Hapus Permanen" aria-label={`Hapus permanen ${s.nama}`} style={{ width: 44, height: 44, padding: 0, color: '#dc2626', background: '#fef2f2', border: '1px solid #fecaca' }}>
                                            <XCircle size={16} />
                                        </button>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}

            {totalPages > 1 && (
                <div className="card" style={{ padding: '14px 18px', marginTop: 16 }}>
                    <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} total={total} limit={LIMIT} />
                </div>
            )}

            {/* Detail Santri Modal */}
            <Modal
                isOpen={!!detailModal}
                onClose={() => setDetailModal(null)}
                title="Detail Santri"
                size="sm"
                footer={
                    <>
                        {isAdmin && detailModal && (
                            <button
                                className="btn btn-secondary btn-md"
                                onClick={() => {
                                    const target = detailModal;
                                    setDetailModal(null);
                                    openEdit(target);
                                }}
                            >
                                <Edit size={15} /> Edit Profil
                            </button>
                        )}
                        <button className="btn btn-primary btn-md" onClick={() => setDetailModal(null)}>Tutup</button>
                    </>
                }
            >
                {detailModal && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            <div style={{
                                width: 48, height: 48, borderRadius: 14,
                                background: 'var(--primary-glow)', color: 'var(--primary)',
                                fontWeight: 800, fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center',
                                flexShrink: 0, border: '1px solid var(--border)'
                            }}>
                                {(detailModal.nama || 'S').split(' ').filter(Boolean).map(n => n[0]).slice(0, 2).join('').toUpperCase() || 'S'}
                            </div>
                            <div style={{ minWidth: 0, flex: 1 }}>
                                <div style={{ fontWeight: 700, fontSize: 17, color: 'var(--text-primary)', lineHeight: 1.3 }}>
                                    {detailModal.nama}
                                </div>
                                <div style={{ marginTop: 4 }}>
                                    <Badge variant={statusBadge(detailModal.status)}>{statusLabel(detailModal.status)}</Badge>
                                </div>
                            </div>
                        </div>

                        <div style={{
                            padding: '14px',
                            borderRadius: 14,
                            background: 'var(--surface-hover)',
                            border: '1px solid var(--border-light)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 10,
                            fontSize: 13.5
                        }}>
                            <div>
                                <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 700 }}>Asal Daerah &amp; Desa</div>
                                <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                                    {[detailModal.desa, detailModal.daerah].filter(Boolean).join(', ') || '-'}
                                </div>
                            </div>
                            <div>
                                <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 700 }}>Alamat Lengkap</div>
                                <div style={{ fontWeight: 500, color: 'var(--text-secondary)' }}>{detailModal.alamat || '-'}</div>
                            </div>
                            <div className="grid-2-cols" style={{ gap: 10 }}>
                                <div>
                                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 700 }}>Kelompok</div>
                                    <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{detailModal.kelompok || '-'}</div>
                                </div>
                                <div>
                                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 700 }}>Tanggal Lahir</div>
                                    <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                                        {detailModal.tanggal_lahir ? String(detailModal.tanggal_lahir).split('T')[0] : '-'}
                                    </div>
                                </div>
                            </div>
                            <div>
                                <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 700 }}>Wali Santri</div>
                                <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{detailModal.wali || '-'}</div>
                            </div>
                            {detailModal.nomor_whatsapp && (
                                <div>
                                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 700 }}>WhatsApp Wali</div>
                                    {formatWaUrl(detailModal.nomor_whatsapp) ? (
                                        <a
                                            href={formatWaUrl(detailModal.nomor_whatsapp) || undefined}
                                            target="_blank"
                                            rel="noreferrer"
                                            style={{ fontWeight: 700, color: 'var(--primary)' }}
                                        >
                                            {detailModal.nomor_whatsapp}
                                        </a>
                                    ) : (
                                        <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{detailModal.nomor_whatsapp}</span>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </Modal>

            {/* Edit Modal */}
            <Modal
                isOpen={!!editModal}
                onClose={() => setEditModal(null)}
                title="Edit Profil Santri"
                size="md"
                footer={
                    <>
                        <button className="btn btn-ghost btn-md" onClick={() => setEditModal(null)}>Batal</button>
                        <button className="btn btn-primary btn-md" onClick={handleEdit as unknown as React.MouseEventHandler<HTMLButtonElement>} disabled={editLoading}>
                            {editLoading ? <span className="spinner" /> : 'Simpan Perubahan'}
                        </button>
                    </>
                }
            >
                <form onSubmit={handleEdit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label" style={{ fontWeight: 600 }}>Nama Lengkap</label>
                        <input
                            required type="text" className="form-input" style={{ background: '#f8fafc' }}
                            value={editForm.nama || ''}
                            onChange={e => setEditForm(prev => ({ ...prev, nama: e.target.value }))}
                        />
                    </div>

                    <div className="grid-2-cols">
                        <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label" style={{ fontWeight: 600 }}>Kelompok</label>
                            <input
                                type="text" className="form-input" placeholder="A, B, Ula..." style={{ background: '#f8fafc' }}
                                value={editForm.kelompok || ''}
                                onChange={e => setEditForm(prev => ({ ...prev, kelompok: e.target.value }))}
                            />
                        </div>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label" style={{ fontWeight: 600 }}>Tanggal Lahir</label>
                            <input
                                required type="date" className="form-input" style={{ background: '#f8fafc' }}
                                value={editForm.tanggal_lahir?.toString().split('T')[0] || ''}
                                onChange={e => setEditForm(prev => ({ ...prev, tanggal_lahir: e.target.value as any }))}
                            />
                        </div>
                    </div>

                    <div style={{ height: 1, background: 'var(--border-light)', margin: '4px 0' }} />

                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Informasi Alamat & Wali</div>

                    <div className="grid-2-cols">
                        <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label" style={{ fontWeight: 600 }}>Daerah Asal</label>
                            <input
                                required type="text" className="form-input" style={{ background: '#f8fafc' }}
                                value={editForm.daerah || ''}
                                onChange={e => setEditForm(prev => ({ ...prev, daerah: e.target.value }))}
                            />
                        </div>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label" style={{ fontWeight: 600 }}>Desa</label>
                            <input
                                required type="text" className="form-input" style={{ background: '#f8fafc' }}
                                value={editForm.desa || ''}
                                onChange={e => setEditForm(prev => ({ ...prev, desa: e.target.value }))}
                            />
                        </div>
                    </div>

                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label" style={{ fontWeight: 600 }}>Alamat Lengkap</label>
                        <input
                            required type="text" className="form-input" style={{ background: '#f8fafc' }}
                            value={editForm.alamat || ''}
                            onChange={e => setEditForm(prev => ({ ...prev, alamat: e.target.value }))}
                        />
                    </div>

                    <div className="grid-2-cols">
                        <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label" style={{ fontWeight: 600 }}>Nama Wali</label>
                            <input
                                required type="text" className="form-input" style={{ background: '#f8fafc' }}
                                value={editForm.wali || ''}
                                onChange={e => setEditForm(prev => ({ ...prev, wali: e.target.value }))}
                            />
                        </div>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label" style={{ fontWeight: 600 }}>Nomor WhatsApp</label>
                            <input
                                required type="text" className="form-input" style={{ background: '#f8fafc' }}
                                value={editForm.nomor_whatsapp || ''}
                                onChange={e => setEditForm(prev => ({ ...prev, nomor_whatsapp: e.target.value }))}
                            />
                        </div>
                    </div>
                </form>
            </Modal>

            {/* Delete Confirm */}
            <ConfirmDialog
                isOpen={!!deleteConfirm}
                title="Nonaktifkan Santri"
                message={`Anda yakin ingin menonaktifkan akun santri ${deleteConfirm?.nama}? Status santri ini akan diubah dan aksesnya ditangguhkan.`}
                onConfirm={handleDelete}
                onCancel={() => setDeleteConfirm(null)}
                confirmText="Ya, Nonaktifkan"
                loading={deleteLoading}
            />

            <ConfirmDialog
                isOpen={!!permanentDelete}
                title="HAPUS PERMANEN SANTRI"
                message={`PERINGATAN: Anda akan menghapus data santri ${permanentDelete?.nama} dan AKUN-nya secara permanen. Tindakan ini tidak dapat dibatalkan.`}
                onConfirm={handlePermanentDelete}
                onCancel={() => setPermanentDelete(null)}
                confirmText="HAPUS PERMANEN"
                loading={deleteLoading}
            />
        </div>
    );
}
