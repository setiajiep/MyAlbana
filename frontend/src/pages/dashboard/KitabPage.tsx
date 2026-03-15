import React, { useEffect, useState } from 'react';
import { kitabService } from '../../services/services';
import { useToast } from '../../hooks/useToast';
import { ToastContainer } from '../../components/ui/Toast';
import { Modal, ConfirmDialog } from '../../components/ui/Modal';
import { EmptyState } from '../../components/ui/LoadingSpinner';
import { Pagination } from '../../components/ui/Pagination';
import { Plus, Edit, Trash2, BookOpen, ChevronDown, ChevronRight, Search, Layers, Network } from 'lucide-react';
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
            <div className="page-header" style={{ marginBottom: 40, display: 'flex', alignItems: 'center', gap: 20 }}>
                <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 8 }}>
                        <div style={{ background: 'var(--primary-glow)', padding: 12, borderRadius: 14, color: 'var(--primary)', display: 'flex', boxShadow: '0 4px 12px var(--primary-shadow)' }}>
                            <BookOpen size={24} />
                        </div>
                        <h1 className="page-title" style={{ fontSize: 28, fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
                            Manajemen Kitab
                        </h1>
                    </div>
                    <p style={{ color: 'var(--text-secondary)', fontSize: 16, maxWidth: 600, lineHeight: 1.5 }}>
                        Kelola data kitab, struktur jilid, dan referensi halaman.
                    </p>
                </div>
                <button className="btn btn-primary" onClick={openCreate} style={{ padding: '12px 24px', boxShadow: '0 4px 12px rgba(59, 130, 246, 0.25)', height: 'fit-content' }}>
                    <Plus size={20} /> Tambah Kitab Baru
                </button>
            </div>

            <div className="card" style={{ padding: '16px 20px', marginBottom: 24, display: 'flex' }}>
                <div style={{ position: 'relative', flex: 1, maxWidth: 400 }}>
                    <Search size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                    <input
                        className="form-input"
                        placeholder="Cari referensi atau nama kitab..."
                        value={search}
                        onChange={e => { setSearch(e.target.value); setPage(1); }}
                        style={{ paddingLeft: 40, border: '1px solid var(--border-light)', background: '#f8fafc', width: '100%' }}
                    />
                </div>
            </div>

            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <div className="table-wrapper">
                    <table className="data-table mobile-cards">
                        <thead>
                            <tr style={{ background: '#f8fafc' }}>
                                <th style={{ width: 40, textAlign: 'center' }}></th>
                                <th>Nama Kitab</th>
                                <th>Struktur Jilid</th>
                                <th style={{ textAlign: 'right', paddingRight: 24 }}>Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                Array.from({ length: 5 }).map((_, i) => (
                                    <tr key={i} style={{ animation: 'pulse 1.5s ease-in-out infinite' }}>
                                        <td data-label="Expand"></td>
                                        <td data-label="Nama Kitab"><div style={{ height: 16, background: '#f1f5f9', borderRadius: 4 }} /></td>
                                        <td data-label="Struktur Jilid"><div style={{ height: 16, background: '#f1f5f9', borderRadius: 4 }} /></td>
                                        <td data-label="Aksi"><div style={{ height: 16, background: '#f1f5f9', borderRadius: 4 }} /></td>
                                    </tr>
                                ))
                            ) : list.length === 0 ? (
                                <tr>
                                    <td colSpan={4} style={{ padding: '60px 0' }}>
                                        <EmptyState message="Tidak ada kitab yang ditemukan dalam referensi." />
                                    </td>
                                </tr>
                            ) : list.map(k => (
                                <React.Fragment key={k.id}>
                                    <tr 
                                        className={expanded.includes(k.id) ? 'is-expanded' : ''} 
                                        style={{ transition: 'background 0.15s ease' }}
                                    >
                                        <td data-label="" style={{ textAlign: 'center' }}>
                                            <button
                                                onClick={() => toggleExpand(k.id)}
                                                style={{ 
                                                    background: 'none', border: 'none', cursor: 'pointer', 
                                                    color: 'var(--text-muted)', display: 'flex', alignItems: 'center', 
                                                    justifyContent: 'center', width: '100%', height: 32, 
                                                    borderRadius: 8, transition: 'all 0.2s',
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
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                                                <div style={{
                                                    width: 42, height: 42, borderRadius: 12,
                                                    background: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)',
                                                    color: '#b45309', fontWeight: 700, fontSize: 18,
                                                    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                                                    border: '1px solid #fde68a', boxShadow: '0 2px 4px rgba(180, 83, 9, 0.1)'
                                                }}>
                                                    📚
                                                </div>
                                                <span style={{ fontWeight: 700, fontSize: 16, color: 'var(--text-primary)', textAlign: 'left' }}>{k.nama_kitab}</span>
                                            </div>
                                        </td>
                                        <td data-label="Struktur Jilid">
                                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 12px', background: '#f8fafc', color: '#475569', borderRadius: 8, fontSize: 13, fontWeight: 700, border: '1px solid #e2e8f0' }}>
                                                <Layers size={14} style={{ color: '#94a3b8' }} /> {k.jumlah_jilid} Jilid
                                            </div>
                                        </td>
                                        <td data-label="Aksi">
                                            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', paddingRight: 8 }}>
                                                <button className="btn btn-ghost" onClick={() => openEdit(k)} title="Edit Kitab" style={{ width: 36, height: 36, padding: 0, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                                                    <Edit size={16} />
                                                </button>
                                                <button className="btn btn-ghost" onClick={() => setDeleteTarget(k)} title="Hapus Kitab" style={{ width: 36, height: 36, padding: 0, color: 'var(--error)', background: '#fff1f2', border: '1px solid #fecaca' }}>
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                    {expanded.includes(k.id) && k.jilid && k.jilid.length > 0 && (
                                        <tr className="expanded-row">
                                            <td colSpan={4} className="expanded-td full-width-td">
                                                <div style={{ padding: '0 4px 16px 4px' }}>
                                                    <div style={{ 
                                                        display: 'flex', alignItems: 'center', gap: 10, 
                                                        fontSize: 11, fontWeight: 800, color: 'var(--text-muted)', 
                                                        marginBottom: 16, textTransform: 'uppercase', letterSpacing: '1px',
                                                        padding: '0 8px 8px 8px', borderBottom: '1px solid var(--border-light)'
                                                    }}>
                                                        <Network size={14} /> Struktur Halaman Kitab
                                                    </div>
                                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                                                        {k.jilid.map(j => (
                                                            <div key={j.id} className="card" style={{
                                                                padding: '16px', background: 'white', borderRadius: 16,
                                                                border: '1px solid var(--border)', fontSize: 13, boxShadow: 'var(--shadow-sm)',
                                                                display: 'flex', alignItems: 'center', gap: 16, margin: 0
                                                            }}>
                                                                <div style={{ 
                                                                    width: 40, height: 40, borderRadius: 12, 
                                                                    background: 'linear-gradient(135deg, var(--primary) 0%, #1d4ed8 100%)', 
                                                                    color: 'white',
                                                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                                    fontSize: 14, fontWeight: 800, flexShrink: 0,
                                                                    boxShadow: '0 4px 10px rgba(37, 99, 235, 0.2)'
                                                                }}>
                                                                    {j.nomor_jilid}
                                                                </div>
                                                                <div style={{ flex: 1 }}>
                                                                    <div style={{ fontWeight: 800, color: 'var(--text-primary)', fontSize: 15, marginBottom: 4 }}>Jilid Ke-{j.nomor_jilid}</div>
                                                                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                                                        <div style={{ color: 'var(--text-secondary)', fontSize: 12, display: 'flex', alignItems: 'center', gap: 6, background: '#f8fafc', padding: '2px 8px', borderRadius: 6, border: '1px solid #e2e8f0' }}>
                                                                            <BookOpen size={12} /> Halaman {j.halaman_awal} – {j.halaman_akhir}
                                                                        </div>
                                                                        <div style={{ 
                                                                            color: 'var(--primary)', fontSize: 11, fontWeight: 800
                                                                        }}>
                                                                            {j.halaman_akhir - j.halaman_awal + 1} HLR
                                                                        </div>
                                                                    </div>
                                                                </div>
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

                {totalPages > 1 && (
                    <div style={{ padding: '16px 20px', borderTop: '1px solid var(--border-light)', background: '#fefefe' }}>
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
