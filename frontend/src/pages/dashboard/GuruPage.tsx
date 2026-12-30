import { useCallback, useEffect, useState } from 'react';
import { guruService, kitabService } from '../../services/services';
import { authService } from '../../services/authService';
import { useToast } from '../../hooks/useToast';
import { ToastContainer } from '../../components/ui/Toast';
import { Modal, ConfirmDialog } from '../../components/ui/Modal';
import { EmptyState } from '../../components/ui/LoadingSpinner';
import { Pagination } from '../../components/ui/Pagination';
import { Plus, Edit, Trash2, GraduationCap, Search, Phone, Mail, BookOpen, Link2 } from 'lucide-react';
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
    const [generatingLinkFor, setGeneratingLinkFor] = useState<number | null>(null);
    const { toasts, addToast, removeToast } = useToast();
    const LIMIT = 10;

    const [form, setForm] = useState({
        nama: '', email: '', password: '', nomor_whatsapp: '',
        kitab_assignments: [] as Array<{ kitab_id: number; jilid_id?: number | null; halaman_awal?: number; halaman_akhir?: number }>,
    });

    const fetchData = useCallback(async () => {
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
    }, [page, search, addToast]);

    useEffect(() => { fetchData(); }, [fetchData]);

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

    const handleCopyMagicLink = async (g: Guru) => {
        if (!g.user_id) {
            addToast('error', 'Akun user untuk guru ini belum terhubung');
            return;
        }
        setGeneratingLinkFor(g.id);
        try {
            const data = await authService.createMagicLink(g.user_id, 72);
            await navigator.clipboard?.writeText(data.link).catch(() => {});
            addToast('success', `Link login sekali pakai untuk ${g.nama} disalin (${data.link})`);
        } catch {
            addToast('error', 'Gagal membuat link login');
        } finally {
            setGeneratingLinkFor(null);
        }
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
            <div className="premium-header">
                <div className="premium-header-content">
                    <div className="premium-header-icon-box">
                        <GraduationCap size={28} />
                    </div>
                    <div className="premium-header-text">
                        <h1 className="premium-header-title">Daftar Guru / Asatidz</h1>
                        <p className="premium-header-subtitle">Kelola data guru dan tugas mengajar kitab.</p>
                    </div>
                </div>
                <button className="btn btn-primary" onClick={openCreate} style={{ borderRadius: '14px', padding: '12px 24px', fontWeight: 700 }}>
                    <Plus size={20} /> Tambah Guru
                </button>
            </div>

            <div className="card" style={{ padding: '16px 20px', marginBottom: 24, display: 'flex' }}>
                <div style={{ position: 'relative', flex: 1, maxWidth: 400 }}>
                    <Search size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                    <input
                        className="form-input"
                        placeholder="Cari guru berdasarkan nama atau kontak..."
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
                                <th style={{ width: 60, textAlign: 'center' }}>No</th>
                                <th>Profil Guru</th>
                                <th>Kontak</th>
                                <th>Kitab Diajarkan</th>
                                <th style={{ textAlign: 'right', paddingRight: 24 }}>Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                Array.from({ length: 5 }).map((_, i) => (
                                    <tr key={i} style={{ animation: 'pulse 1.5s ease-in-out infinite' }}>
                                        <td data-label="No"><div style={{ height: 16, background: '#f1f5f9', borderRadius: 4 }} /></td>
                                        <td data-label="Profil Guru"><div style={{ height: 16, background: '#f1f5f9', borderRadius: 4 }} /></td>
                                        <td data-label="Kontak"><div style={{ height: 16, background: '#f1f5f9', borderRadius: 4 }} /></td>
                                        <td data-label="Kitab Diajarkan"><div style={{ height: 16, background: '#f1f5f9', borderRadius: 4 }} /></td>
                                        <td data-label="Aksi"><div style={{ height: 16, background: '#f1f5f9', borderRadius: 4 }} /></td>
                                    </tr>
                                ))
                            ) : list.length === 0 ? (
                                <tr>
                                    <td colSpan={5} style={{ padding: '60px 0' }}>
                                        <EmptyState message="Tidak ada data guru yang ditemukan." />
                                    </td>
                                </tr>
                            ) : list.map((g, i) => (
                                <tr key={g.id} style={{ transition: 'background 0.15s ease' }}>
                                    <td data-label="No" style={{ color: 'var(--text-muted)', fontSize: 13, textAlign: 'center', fontWeight: 500 }}>
                                        {(page - 1) * LIMIT + i + 1}
                                    </td>
                                    <td data-label="Profil Guru">
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                                            <div style={{
                                                width: 40, height: 40, borderRadius: 12,
                                                background: 'linear-gradient(135deg, #f0fdfa 0%, #ccfbf1 100%)',
                                                color: '#0f766e', fontWeight: 700, fontSize: 14,
                                                display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                                                border: '1px solid #ccfbf1'
                                            }}>
                                                {g.nama.split(' ').map(n => n[0]).slice(0, 2).join('')}
                                            </div>
                                            <div style={{ textAlign: 'left' }}>
                                                <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-primary)', marginBottom: 2 }}>{g.nama}</div>
                                                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Ust/Ustdz.</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td data-label="Kontak">
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                                            {g.nomor_whatsapp ? (
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--text-primary)', justifyContent: 'flex-end' }}>
                                                    <Phone size={12} style={{ color: 'var(--text-muted)' }} /> {g.nomor_whatsapp}
                                                </div>
                                            ) : <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>-</span>}
                                            {g.email && (
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-secondary)', justifyContent: 'flex-end' }}>
                                                    <Mail size={12} style={{ color: 'var(--text-muted)' }} /> {g.email}
                                                </div>
                                            )}
                                        </div>
                                    </td>
                                    <td data-label="Kitab Diajarkan">
                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'flex-end' }}>
                                            {(g.kitab_assignments || []).slice(0, 2).map((ka, j) => (
                                                <div key={j} style={{
                                                    padding: '4px 10px', background: '#f8fafc', color: '#475569',
                                                    borderRadius: 6, fontSize: 12, fontWeight: 600, border: '1px solid #e2e8f0',
                                                    display: 'flex', alignItems: 'center', gap: 4
                                                }}>
                                                    <BookOpen size={12} style={{ color: 'var(--text-muted)' }} />
                                                    {ka.nama_kitab}
                                                </div>
                                            ))}
                                            {(g.kitab_assignments || []).length > 2 && (
                                                <div style={{ padding: '4px 8px', background: '#f1f5f9', color: '#64748b', borderRadius: 6, fontSize: 11, fontWeight: 600 }}>
                                                    +{(g.kitab_assignments || []).length - 2}
                                                </div>
                                            )}
                                            {(g.kitab_assignments || []).length === 0 && <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>Belum ada kitab</span>}
                                        </div>
                                    </td>
                                    <td data-label="Aksi">
                                        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', paddingRight: 8 }}>
                                            <button
                                                type="button"
                                                className="btn btn-ghost btn-sm"
                                                onClick={() => handleCopyMagicLink(g)}
                                                disabled={generatingLinkFor === g.id}
                                                title="Buat & salin link login sekali pakai"
                                                style={{ minHeight: 32, padding: '0 10px', display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 600, color: 'var(--primary)' }}
                                            >
                                                <Link2 size={14} /> Link Login
                                            </button>
                                            <button className="btn btn-ghost btn-sm" onClick={() => openEdit(g)} title="Edit Guru" style={{ width: 32, height: 32, padding: 0 }}>
                                                <Edit size={14} />
                                            </button>
                                            <button className="btn btn-ghost btn-sm" onClick={() => setDeleteTarget(g)} title="Hapus Guru" style={{ width: 32, height: 32, padding: 0, color: 'var(--error)' }}>
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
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

            {/* Save Modal */}
            <Modal
                isOpen={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editTarget ? 'Edit Profil Guru' : 'Tambah Guru Baru'}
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
                        <label className="form-label form-required" style={{ fontWeight: 600 }}>Nama Lengkap</label>
                        <input className="form-input" style={{ background: '#f8fafc' }} value={form.nama} onChange={e => setForm(p => ({ ...p, nama: e.target.value }))} required />
                    </div>

                    <div className="grid-2-cols">
                        <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label" style={{ fontWeight: 600 }}>Nomor WhatsApp</label>
                            <input className="form-input" style={{ background: '#f8fafc' }} placeholder="08..." value={form.nomor_whatsapp} onChange={e => setForm(p => ({ ...p, nomor_whatsapp: e.target.value }))} />
                        </div>
                        {editTarget && (
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label" style={{ fontWeight: 600 }}>Email</label>
                                <input type="email" disabled className="form-input" style={{ background: '#f1f5f9', color: 'var(--text-muted)' }} value={form.email} />
                            </div>
                        )}
                    </div>

                    {!editTarget && (
                        <div className="grid-2-cols" style={{ marginTop: 4, padding: 16, background: '#f8fafc', borderRadius: 12, border: '1px solid var(--border-light)' }}>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label form-required" style={{ fontWeight: 600 }}>Alamat Email (Login)</label>
                                <input type="email" className="form-input" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} required />
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label form-required" style={{ fontWeight: 600 }}>Password Awal</label>
                                <input type="password" className="form-input" minLength={8} value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} required />
                            </div>
                        </div>
                    )}

                    <div style={{ height: 1, background: 'var(--border-light)', margin: '4px 0' }} />

                    {/* Kitab assignments */}
                    <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                            <label className="form-label" style={{ margin: 0, fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Tugas Mengajar Kitab</label>
                            <button type="button" className="btn btn-ghost btn-sm" onClick={addKitabAssignment} style={{ color: 'var(--primary)', background: 'var(--primary-light)' }}>
                                <Plus size={12} /> Tambah Kitab
                            </button>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                            {form.kitab_assignments.map((ka, i) => (
                                <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'center', background: '#f1f5f9', padding: 12, border: '1px solid #e2e8f0', borderRadius: 10 }}>
                                    <select
                                        className="form-input"
                                        style={{ flex: 1, border: 'none', background: 'white', padding: '6px 10px', boxShadow: 'var(--shadow-sm)' }}
                                        value={ka.kitab_id}
                                        onChange={e => {
                                            const newKa = [...form.kitab_assignments];
                                            newKa[i] = { ...newKa[i], kitab_id: parseInt(e.target.value), jilid_id: null };
                                            setForm(p => ({ ...p, kitab_assignments: newKa }));
                                        }}
                                    >
                                        {kitabList.map(k => <option key={k.id} value={k.id}>{k.nama_kitab}</option>)}
                                    </select>
                                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => removeKitabAssignment(i)} style={{ color: 'var(--error)', width: 32, height: 32, padding: 0, background: 'white', border: '1px solid #e2e8f0', boxShadow: 'var(--shadow-sm)' }}>
                                        <Trash2 size={14} />
                                    </button>
                                </div>
                            ))}
                            {form.kitab_assignments.length === 0 && (
                                <div style={{ fontSize: 13, color: 'var(--text-muted)', textAlign: 'center', padding: '24px 0', border: '1px dashed var(--border)', borderRadius: 10, background: '#f8fafc' }}>
                                    Belum ada kitab yang ditugaskan kepada guru ini.
                                </div>
                            )}
                        </div>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                isOpen={!!deleteTarget}
                title="Hapus Data Guru"
                message={`Anda yakin ingin menghapus guru ${deleteTarget?.nama}? Data yang sudah dihapus tidak dapat dikembalikan.`}
                onConfirm={handleDelete}
                onCancel={() => setDeleteTarget(null)}
                confirmText="Ya, Hapus"
                loading={deleteLoading}
            />
        </div>
    );
}
