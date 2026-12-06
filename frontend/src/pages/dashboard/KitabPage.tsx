import React, { useEffect, useState } from 'react';
import { kitabService } from '../../services/services';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../hooks/useToast';
import { ToastContainer } from '../../components/ui/Toast';
import { Modal, ConfirmDialog } from '../../components/ui/Modal';
import { EmptyState } from '../../components/ui/LoadingSpinner';
import { Pagination } from '../../components/ui/Pagination';
import { Plus, Edit, Trash2, BookOpen, ChevronDown, ChevronRight, Search, Layers } from 'lucide-react';
import type { Kitab } from '../../types/models';

const emptyForm = {
    nama_kitab: '',
    jumlah_jilid: 1,
    jilid: [{ nomor_jilid: 1, halaman_awal: 1, halaman_akhir: 100 }]
};

export function KitabPage() {
    const { user } = useAuth();
    const isAdmin = user?.role === 'admin';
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
        if (!form.nama_kitab.trim()) { addToast('error', 'Nama kitab wajib diisi'); return; }
        const invalidJilid = form.jilid.find(j => j.halaman_akhir < j.halaman_awal);
        if (invalidJilid) {
            addToast('error', `Jilid ${invalidJilid.nomor_jilid}: halaman akhir tidak boleh lebih kecil dari halaman awal`);
            return;
        }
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
            <div className="premium-header">
                <div className="premium-header-content">
                    <div className="premium-header-icon-box">
                        <BookOpen size={26} />
                    </div>
                    <div className="premium-header-text">
                        <h1 className="premium-header-title">Manajemen Kitab</h1>
                        <p className="premium-header-subtitle">Kelola data kitab, struktur jilid, dan referensi halaman.</p>
                    </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                    <div className="premium-header-badge">
                        <div className="premium-header-dot" />
                        <span>{total} Kitab</span>
                    </div>
                    {isAdmin && (
                        <button className="btn btn-primary" onClick={openCreate} style={{ borderRadius: '12px', padding: '10px 20px', fontWeight: 700 }}>
                            <Plus size={18} /> Tambah Kitab
                        </button>
                    )}
                </div>
            </div>

            <div className="card" style={{ padding: '14px 16px', marginBottom: 20, display: 'flex' }}>
                <div style={{ position: 'relative', flex: 1, maxWidth: 420 }}>
                    <Search size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                    <input
                        type="search"
                        className="form-input"
                        placeholder="Cari referensi atau nama kitab..."
                        value={search}
                        onChange={e => { setSearch(e.target.value); setPage(1); }}
                        style={{ paddingLeft: 40, border: '1px solid var(--border-light)', background: 'var(--surface-hover)', width: '100%' }}
                    />
                </div>
            </div>

            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <div className="table-wrapper">
                    <table className="data-table mobile-cards">
                        <thead>
                            <tr style={{ background: 'var(--surface-hover)' }}>
                                <th style={{ width: 40, textAlign: 'center' }}></th>
                                <th>Nama Kitab</th>
                                <th>Struktur Jilid</th>
                                {isAdmin && <th style={{ textAlign: 'right', paddingRight: 24 }}>Aksi</th>}
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                Array.from({ length: 5 }).map((_, i) => (
                                    <tr key={i} style={{ animation: 'pulse 1.5s ease-in-out infinite' }}>
                                        <td data-label="Expand"></td>
                                        <td data-label="Nama Kitab"><div style={{ height: 16, background: 'var(--border-light)', borderRadius: 4 }} /></td>
                                        <td data-label="Struktur Jilid"><div style={{ height: 16, background: 'var(--border-light)', borderRadius: 4 }} /></td>
                                        {isAdmin && <td data-label="Aksi"><div style={{ height: 16, background: 'var(--border-light)', borderRadius: 4 }} /></td>}
                                    </tr>
                                ))
                            ) : list.length === 0 ? (
                                <tr>
                                    <td colSpan={isAdmin ? 4 : 3} style={{ padding: '60px 0' }}>
                                        <EmptyState message="Tidak ada kitab yang ditemukan dalam referensi." />
                                    </td>
                                </tr>
                            ) : list.map(k => {
                                const totalHalaman = (k.jilid || []).reduce((acc, j) => acc + Math.max(0, j.halaman_akhir - j.halaman_awal + 1), 0);
                                return (
                                <React.Fragment key={k.id}>
                                    <tr 
                                        className={expanded.includes(k.id) ? 'is-expanded' : ''} 
                                        style={{ transition: 'background-color 0.15s ease' }}
                                    >
                                        <td data-label="" style={{ textAlign: 'center' }}>
                                            <button
                                                type="button"
                                                onClick={() => toggleExpand(k.id)}
                                                aria-label={expanded.includes(k.id) ? 'Tutup Rincian Jilid' : 'Lihat Rincian Jilid'}
                                                style={{ 
                                                    background: 'none', border: 'none', cursor: 'pointer', 
                                                    color: 'var(--text-muted)', display: 'flex', alignItems: 'center', 
                                                    justifyContent: 'center', width: '100%', minHeight: 44, 
                                                    borderRadius: 8, transition: 'var(--transition)',
                                                    ...(expanded.includes(k.id) ? { background: 'var(--primary-glow)', color: 'var(--primary)' } : {}) 
                                                }}
                                            >
                                                {expanded.includes(k.id) ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                                                <span className="show-on-mobile" style={{ fontSize: 13, fontWeight: 700, marginLeft: 10 }}>
                                                    {expanded.includes(k.id) ? 'Tutup Rincian Jilid' : 'Lihat Rincian Jilid'}
                                                </span>
                                            </button>
                                        </td>
                                        <td data-label="Nama Kitab">
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                                <div style={{
                                                    width: 40, height: 40, borderRadius: 12,
                                                    background: 'var(--primary-glow)',
                                                    color: 'var(--primary)',
                                                    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                                                    border: '1px solid var(--border)'
                                                }}>
                                                    <BookOpen size={18} />
                                                </div>
                                                <span style={{ fontWeight: 700, fontSize: 15, color: 'var(--text-primary)', textAlign: 'left' }}>{k.nama_kitab}</span>
                                            </div>
                                        </td>
                                        <td data-label="Struktur Jilid">
                                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 12px', background: 'var(--surface-hover)', color: 'var(--text-secondary)', borderRadius: 8, fontSize: 13, fontWeight: 700, border: '1px solid var(--border-light)' }}>
                                                <Layers size={14} style={{ color: 'var(--primary)' }} /> {k.jumlah_jilid} Jilid{totalHalaman > 0 ? ` · ${totalHalaman} Hlm` : ''}
                                            </div>
                                        </td>
                                        {isAdmin && (
                                            <td data-label="Aksi">
                                                <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                                                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => openEdit(k)} title="Edit Kitab" aria-label={`Edit ${k.nama_kitab}`} style={{ width: 44, height: 44, padding: 0, background: 'var(--surface-hover)', border: '1px solid var(--border)' }}>
                                                        <Edit size={16} />
                                                    </button>
                                                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDeleteTarget(k)} title="Hapus Kitab" aria-label={`Hapus ${k.nama_kitab}`} style={{ width: 44, height: 44, padding: 0, color: '#dc2626', background: '#fef2f2', border: '1px solid #fecaca' }}>
                                                        <Trash2 size={16} />
                                                    </button>
                                                </div>
                                            </td>
                                        )}
                                    </tr>
                                    {expanded.includes(k.id) && k.jilid && k.jilid.length > 0 && (
                                        <tr className="expanded-row">
                                            <td colSpan={isAdmin ? 4 : 3} className="expanded-td full-width-td">
                                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 240px), 1fr))', gap: 12, paddingBottom: 8 }}>
                                                    {k.jilid.map(j => (
                                                        <div key={j.id} className="card" style={{
                                                            padding: '14px', background: 'var(--surface)', borderRadius: 14,
                                                            border: '1px solid var(--border)', fontSize: 13, boxShadow: 'var(--shadow-xs)',
                                                            display: 'flex', alignItems: 'center', gap: 14, margin: 0, width: '100%'
                                                        }}>
                                                            <div style={{ 
                                                                width: 38, height: 38, borderRadius: 10, 
                                                                background: 'linear-gradient(135deg, var(--primary) 0%, var(--primary-light) 100%)', 
                                                                color: 'var(--ivory)',
                                                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                                fontSize: 14, fontWeight: 800, flexShrink: 0
                                                            }}>
                                                                {j.nomor_jilid}
                                                            </div>
                                                            <div style={{ flex: 1, minWidth: 0 }}>
                                                                <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: 14, marginBottom: 4 }}>Jilid {j.nomor_jilid}</div>
                                                                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                                                    <div style={{ color: 'var(--text-secondary)', fontSize: 12, display: 'flex', alignItems: 'center', gap: 5, background: 'var(--surface-hover)', padding: '2px 8px', borderRadius: 6, border: '1px solid var(--border-light)' }}>
                                                                        <BookOpen size={12} /> Hal. {j.halaman_awal}–{j.halaman_akhir}
                                                                    </div>
                                                                    <div style={{ color: 'var(--primary)', fontSize: 11, fontWeight: 800 }}>
                                                                        {j.halaman_akhir - j.halaman_awal + 1} Hlm
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </td>
                                        </tr>
                                    )}
                                </React.Fragment>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                {totalPages > 1 && (
                    <div style={{ padding: '16px 20px', borderTop: '1px solid var(--border-light)', background: 'var(--surface)' }}>
                        <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} total={total} limit={LIMIT} />
                    </div>
                )}
            </div>

            {/* Modal */}
            <Modal
                isOpen={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editTarget ? 'Edit Buku Kitab' : 'Tambah Kitab Referensi'}
                size="md"
                footer={
                    <>
                        <button className="btn btn-ghost btn-md" onClick={() => setModalOpen(false)}>Batal</button>
                        <button className="btn btn-primary btn-md" onClick={handleSave as unknown as React.MouseEventHandler<HTMLButtonElement>} disabled={saving}>
                            {saving ? <span className="spinner" /> : 'Simpan Data'}
                        </button>
                    </>
                }
            >
                <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label form-required" style={{ fontWeight: 600 }}>Nama Kitab / Referensi</label>
                        <input className="form-input" style={{ background: '#f8fafc' }} value={form.nama_kitab} onChange={e => setForm(p => ({ ...p, nama_kitab: e.target.value }))} required />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label form-required" style={{ fontWeight: 600 }}>Jumlah Jilid / Bagian</label>
                        <input
                            type="number" min={1} max={20} className="form-input" style={{ background: '#f8fafc' }}
                            value={form.jumlah_jilid}
                            onChange={e => updateJilidCount(parseInt(e.target.value) || 1)}
                        />
                    </div>
                    {form.jumlah_jilid > 0 && (
                        <div>
                            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 12, marginTop: 8, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Konfigurasi Struktur Jilid</div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                                {form.jilid.map((j, i) => (
                                    <div key={i} style={{ background: '#f1f5f9', borderRadius: 12, padding: 16, border: '1px solid #e2e8f0' }}>
                                        <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 8, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 8 }}>
                                            <div style={{ width: 22, height: 22, borderRadius: 6, background: 'var(--primary-glow)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11 }}>
                                                {j.nomor_jilid}
                                            </div>
                                            Jilid {j.nomor_jilid}
                                        </div>
                                        <div className="grid-2-cols" style={{ gap: 12 }}>
                                            <div className="form-group" style={{ marginBottom: 0 }}>
                                                <label className="form-label" style={{ fontSize: 12, fontWeight: 600 }}>Halaman Awal</label>
                                                <input
                                                    type="number" min={1} className="form-input" value={j.halaman_awal} style={{ border: 'none', background: 'white', boxShadow: 'var(--shadow-sm)' }}
                                                    onChange={e => {
                                                        const newJilid = [...form.jilid];
                                                        newJilid[i] = { ...newJilid[i], halaman_awal: parseInt(e.target.value) || 1 };
                                                        setForm(p => ({ ...p, jilid: newJilid }));
                                                    }}
                                                />
                                            </div>
                                            <div className="form-group" style={{ marginBottom: 0 }}>
                                                <label className="form-label" style={{ fontSize: 12, fontWeight: 600 }}>Halaman Akhir</label>
                                                <input
                                                    type="number" min={1} className="form-input" value={j.halaman_akhir} style={{ border: 'none', background: 'white', boxShadow: 'var(--shadow-sm)' }}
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
                title="Hapus Data Referensi Kitab"
                message={`Anda yakin ingin menghapus "${deleteTarget?.nama_kitab}"? Seluruh data struktur halaman jilid dan referensi ke guru/jurnal yang menggunakan kitab ini dapat terpengaruh.`}
                onConfirm={handleDelete}
                onCancel={() => setDeleteTarget(null)}
                confirmText="Ya, Hapus"
                loading={deleteLoading}
            />
        </div>
    );
}
