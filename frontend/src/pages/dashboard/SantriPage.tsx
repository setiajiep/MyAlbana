import React, { useEffect, useState } from 'react';
import { santriService } from '../../services/services';
import { Badge, statusBadge, statusLabel } from '../../components/ui/Badge';
import { Pagination } from '../../components/ui/Pagination';
import { Modal, ConfirmDialog } from '../../components/ui/Modal';
import { EmptyState } from '../../components/ui/LoadingSpinner';
import { useToast } from '../../hooks/useToast';
import { useDebounce } from '../../hooks/useDebounce';
import { ToastContainer } from '../../components/ui/Toast';
import { Search, Edit, Trash2, Users } from 'lucide-react';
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

            <div className="page-header">
                <h1 className="page-title"><Users size={24} />Daftar Santri</h1>
            </div>

            {/* Filters */}
            <div className="card" style={{ padding: 20, marginBottom: 20 }}>
                <div className="search-filter">
                    <div className="search-input-wrapper">
                        <Search size={16} />
                        <input
                            className="form-input search-input"
                            placeholder="Cari nama santri..."
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                        />
                    </div>
                    <select
                        className="form-input"
                        style={{ width: 160 }}
                        value={statusFilter}
                        onChange={e => setStatusFilter(e.target.value)}
                    >
                        <option value="">Semua Status</option>
                        <option value="aktif">Aktif</option>
                        <option value="pending">Pending</option>
                        <option value="ditolak">Ditolak</option>
                    </select>
                </div>
            </div>

            {/* Table */}
            <div className="card">
                <div className="table-wrapper">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>No</th>
                                <th>Nama</th>
                                <th>Kelompok</th>
                                <th>Wali</th>
                                <th>WhatsApp</th>
                                <th>Status</th>
                                <th>Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                Array.from({ length: 5 }).map((_, i) => (
                                    <tr key={i} style={{ animation: 'pulse 1.5s ease-in-out infinite' }}>
                                        {Array.from({ length: 7 }).map((_, j) => (
                                            <td key={j}><div style={{ height: 16, background: '#E2E8F0', borderRadius: 4 }} /></td>
                                        ))}
                                    </tr>
                                ))
                            ) : santriList.length === 0 ? (
                                <tr>
                                    <td colSpan={7}>
                                        <EmptyState message="Tidak ada data santri" />
                                    </td>
                                </tr>
                            ) : (
                                santriList.map((s, i) => (
                                    <tr key={s.id}>
                                        <td style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{(page - 1) * LIMIT + i + 1}</td>
                                        <td>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                                <div className="avatar" style={{ width: 32, height: 32, fontSize: 11 }}>
                                                    {s.nama.split(' ').map(n => n[0]).slice(0, 2).join('')}
                                                </div>
                                                <div>
                                                    <div style={{ fontWeight: 600, fontSize: 14 }}>{s.nama}</div>
                                                    {s.email && <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{s.email}</div>}
                                                </div>
                                            </div>
                                        </td>
                                        <td>{s.kelompok ? <Badge variant="info">{`Kel. ${s.kelompok}`}</Badge> : <span style={{ color: '#CBD5E1' }}>-</span>}</td>
                                        <td style={{ fontSize: 14 }}>{s.wali}</td>
                                        <td style={{ fontSize: 14 }}>{s.nomor_whatsapp}</td>
                                        <td><Badge variant={statusBadge(s.status)}>{statusLabel(s.status)}</Badge></td>
                                        <td>
                                            <div style={{ display: 'flex', gap: 6 }}>
                                                <button className="btn btn-ghost btn-sm" onClick={() => openEdit(s)} title="Edit">
                                                    <Edit size={14} />
                                                </button>
                                                <button className="btn btn-danger btn-sm" onClick={() => setDeleteConfirm(s)} title="Hapus">
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                <div style={{ padding: '0 20px' }}>
                    <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} total={total} limit={LIMIT} />
                </div>
            </div>

            {/* Edit Modal */}
            <Modal
                isOpen={!!editModal}
                onClose={() => setEditModal(null)}
                title="Edit Data Santri"
                size="md"
                footer={
                    <>
                        <button className="btn btn-ghost btn-md" onClick={() => setEditModal(null)}>Batal</button>
                        <button className="btn btn-primary btn-md" onClick={handleEdit as unknown as React.MouseEventHandler<HTMLButtonElement>} disabled={editLoading}>
                            {editLoading ? <span className="spinner" /> : 'Simpan'}
                        </button>
                    </>
                }
            >
                <form onSubmit={handleEdit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    {[
                        { label: 'Nama Lengkap', key: 'nama' as keyof Santri },
                        { label: 'Tanggal Lahir', key: 'tanggal_lahir' as keyof Santri, type: 'date' },
                        { label: 'Alamat', key: 'alamat' as keyof Santri },
                        { label: 'Daerah', key: 'daerah' as keyof Santri },
                        { label: 'Desa', key: 'desa' as keyof Santri },
                        { label: 'Kelompok', key: 'kelompok' as keyof Santri },
                        { label: 'Nama Wali', key: 'wali' as keyof Santri },
                        { label: 'Nomor WhatsApp', key: 'nomor_whatsapp' as keyof Santri },
                    ].map(({ label, key, type }) => (
                        <div key={key} className="form-group">
                            <label className="form-label">{label}</label>
                            <input
                                type={type || 'text'}
                                className="form-input"
                                value={(editForm[key] as string) || ''}
                                onChange={e => setEditForm(prev => ({ ...prev, [key]: e.target.value }))}
                            />
                        </div>
                    ))}
                </form>
            </Modal>

            {/* Delete Confirm */}
            <ConfirmDialog
                isOpen={!!deleteConfirm}
                title="Nonaktifkan Santri"
                message={`Yakin ingin menonaktifkan ${deleteConfirm?.nama}? Akun santri ini akan dinonaktifkan.`}
                onConfirm={handleDelete}
                onCancel={() => setDeleteConfirm(null)}
                confirmText="Nonaktifkan"
                loading={deleteLoading}
            />
        </div>
    );
}
