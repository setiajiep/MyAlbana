import React, { useEffect, useState } from 'react';
import { santriService } from '../../services/services';
import { Badge, statusBadge, statusLabel } from '../../components/ui/Badge';
import { Pagination } from '../../components/ui/Pagination';
import { Modal, ConfirmDialog } from '../../components/ui/Modal';
import { EmptyState } from '../../components/ui/LoadingSpinner';
import { useToast } from '../../hooks/useToast';
import { useDebounce } from '../../hooks/useDebounce';
import { ToastContainer } from '../../components/ui/Toast';
import { Search, Edit, Trash2, Users, MapPin, XCircle } from 'lucide-react';
import type { Santri } from '../../types/models';

export function SantriPage() {
    const [santriList, setSantriList] = useState<Santri[]>([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [total, setTotal] = useState(0);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [editModal, setEditModal] = useState<Santri | null>(null);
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

            <div className="page-header" style={{ marginBottom: 40, display: 'flex', alignItems: 'center', gap: 20 }}>
                <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 8 }}>
                        <div style={{ background: 'var(--primary-glow)', padding: 12, borderRadius: 14, color: 'var(--primary)', display: 'flex', boxShadow: '0 4px 12px var(--primary-shadow)' }}>
                            <Users size={24} />
                        </div>
                        <h1 className="page-title" style={{ fontSize: 28, fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
                            Direktori Santri
                        </h1>
                    </div>
                    <p style={{ color: 'var(--text-secondary)', fontSize: 16, maxWidth: 600, lineHeight: 1.5 }}>
                        Kelola data santri, profil, dan informasi kelompok.
                    </p>
                </div>
                {total > 0 && !loading && (
                    <div style={{ padding: '8px 20px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 24, fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', boxShadow: 'var(--shadow-sm)', display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{ width: 8, height: 8, background: 'var(--primary)', borderRadius: '50%', boxShadow: '0 0 0 4px var(--primary-glow)' }} />
                        Total {total} Santri
                    </div>
                )}
            </div>

            {/* Filters */}
            <div className="card" style={{ padding: '16px 20px', marginBottom: 24, display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
                <div style={{ position: 'relative', flex: 1, minWidth: 280, maxWidth: 400 }}>
                    <Search size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                    <input
                        className="form-input"
                        placeholder="Cari berdasarkan nama, email, atau asal..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        style={{ paddingLeft: 40, border: '1px solid var(--border-light)', background: '#f8fafc', width: '100%' }}
                    />
                </div>
                <div style={{ width: '1px', height: 24, background: 'var(--border-light)', margin: '0 8px' }} />
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>Status:</span>
                    <select
                        className="form-input"
                        style={{ width: 140, border: '1px solid var(--border-light)', background: '#f8fafc', padding: '8px 12px' }}
                        value={statusFilter}
                        onChange={e => setStatusFilter(e.target.value)}
                    >
                        <option value="">Semua</option>
                        <option value="aktif">Aktif</option>
                        <option value="pending">Pending</option>
                        <option value="ditolak">Ditolak</option>
                    </select>
                </div>
            </div>

            {/* Table */}
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <div className="table-wrapper">
                    <table className="data-table mobile-cards">
                        <thead>
                            <tr style={{ background: '#f8fafc' }}>
                                <th style={{ width: 60, textAlign: 'center' }}>No</th>
                                <th>Profil Santri</th>
                                <th>Kelompok</th>
                                <th>Informasi Wali</th>
                                <th>Status</th>
                                <th style={{ textAlign: 'right', paddingRight: 24 }}>Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                Array.from({ length: 5 }).map((_, i) => (
                                    <tr key={i} style={{ animation: 'pulse 1.5s ease-in-out infinite' }}>
                                        <td data-label="No"><div style={{ height: 16, background: '#f1f5f9', borderRadius: 4 }} /></td>
                                        <td data-label="Profil Santri"><div style={{ height: 16, background: '#f1f5f9', borderRadius: 4 }} /></td>
                                        <td data-label="Kelompok"><div style={{ height: 16, background: '#f1f5f9', borderRadius: 4 }} /></td>
                                        <td data-label="Informasi Wali"><div style={{ height: 16, background: '#f1f5f9', borderRadius: 4 }} /></td>
                                        <td data-label="Status"><div style={{ height: 16, background: '#f1f5f9', borderRadius: 4 }} /></td>
                                        <td data-label="Aksi"><div style={{ height: 16, background: '#f1f5f9', borderRadius: 4 }} /></td>
                                    </tr>
                                ))
                            ) : santriList.length === 0 ? (
                                <tr>
                                    <td colSpan={6} style={{ padding: '60px 0' }}>
                                        <EmptyState message={search || statusFilter ? "Tidak ada santri yang cocok dengan filter." : "Belum ada data santri terdaftar."} />
                                    </td>
                                </tr>
                            ) : (
                                santriList.map((s, i) => (
                                    <tr key={s.id} style={{ transition: 'background 0.15s ease' }}>
                                        <td data-label="No" style={{ color: 'var(--text-muted)', fontSize: 13, textAlign: 'center', fontWeight: 500 }}>
                                            {(page - 1) * LIMIT + i + 1}
                                        </td>
                                        <td data-label="Profil Santri">
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                                <div style={{
                                                    width: 38, height: 38, borderRadius: 10,
                                                    background: 'linear-gradient(135deg, #e0e7ff 0%, #c7d2fe 100%)',
                                                    color: '#3730a3', fontWeight: 700, fontSize: 13,
                                                    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                                                    border: '1px solid #c7d2fe'
                                                }}>
                                                    {s.nama.split(' ').map(n => n[0]).slice(0, 2).join('')}
                                                </div>
                                                <div style={{ textAlign: 'left' }}>
                                                    <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-primary)', marginBottom: 2 }}>{s.nama}</div>
                                                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 4 }}>
                                                        <MapPin size={10} /> {s.desa}, {s.daerah}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td data-label="Kelompok">
                                            {s.kelompok ? (
                                                <span style={{
                                                    padding: '4px 10px', background: '#f1f5f9', color: '#475569',
                                                    borderRadius: 6, fontSize: 12, fontWeight: 600, border: '1px solid #e2e8f0'
                                                }}>{s.kelompok}</span>
                                            ) : <span style={{ color: 'var(--text-muted)' }}>-</span>}
                                        </td>
                                        <td data-label="Informasi Wali">
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                                <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)' }}>{s.wali}</span>
                                                <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{s.nomor_whatsapp}</span>
                                            </div>
                                        </td>
                                        <td data-label="Status">
                                            <Badge variant={statusBadge(s.status)}>{statusLabel(s.status)}</Badge>
                                        </td>
                                        <td data-label="Aksi">
                                            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', paddingRight: 8 }}>
                                                <button className="btn btn-ghost btn-sm" onClick={() => openEdit(s)} title="Edit Profil" style={{ width: 32, height: 32, padding: 0 }}>
                                                    <Edit size={14} />
                                                </button>
                                                <button className="btn btn-ghost btn-sm" onClick={() => setDeleteConfirm(s)} title="Nonaktifkan Santri" style={{ width: 32, height: 32, padding: 0, color: 'var(--text-muted)' }}>
                                                    <Trash2 size={14} />
                                                </button>
                                                <button className="btn btn-ghost btn-sm" onClick={() => setPermanentDelete(s)} title="HAPUS PERMANEN" style={{ width: 32, height: 32, padding: 0, color: 'var(--error)' }}>
                                                    <XCircle size={14} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {totalPages > 1 && (
                    <div style={{ padding: '16px 20px', borderTop: '1px solid var(--border-light)', background: '#fefefe' }}>
                        <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} total={total} limit={LIMIT} />
                    </div>
                )}
            </div>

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
