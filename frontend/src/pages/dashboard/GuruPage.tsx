import { useCallback, useEffect, useState } from 'react';
import { guruService, kitabService } from '../../services/services';
import { authService } from '../../services/authService';
import { useToast } from '../../hooks/useToast';
import { ToastContainer } from '../../components/ui/Toast';
import { Modal, ConfirmDialog } from '../../components/ui/Modal';
import { EmptyState } from '../../components/ui/LoadingSpinner';
import { Pagination } from '../../components/ui/Pagination';
import { Plus, Edit, Trash2, GraduationCap, Search, Phone, Mail, BookOpen, Link2, Calendar, Eye, EyeOff } from 'lucide-react';
import type { Guru, GuruActiveAssignment, GuruActivePeriode, Kitab } from '../../types/models';
import './guru.css';

function getGuruInitials(nama: string): string {
    const cleaned = nama
        .replace(/^(ustd?z?\.?|ustadz(ah)?|k\.?\s*h\.?|hj?\.?)\s+/i, '')
        .trim();
    const parts = cleaned.split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'GR';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function toWaUrl(phone: string): string {
    const digits = phone.replace(/\D/g, '');
    if (digits.startsWith('0')) return `https://wa.me/62${digits.slice(1)}`;
    return `https://wa.me/${digits}`;
}

function formatJilidRange(a: GuruActiveAssignment): string {
    const jilid = a.jilid != null ? `Jilid ${a.jilid}` : 'Bagian';
    if (a.start_page != null && a.end_page != null) return `${jilid} (${a.start_page}–${a.end_page})`;
    return jilid;
}

export function GuruPage() {
    const [list, setList] = useState<Guru[]>([]);
    const [kitabList, setKitabList] = useState<Kitab[]>([]);
    const [activePeriode, setActivePeriode] = useState<GuruActivePeriode | null>(null);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [total, setTotal] = useState(0);
    const [totalPages, setTotalPages] = useState(1);
    const [search, setSearch] = useState('');
    const [includeInactive, setIncludeInactive] = useState(false);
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
            const params: Record<string, string | number> = { page, limit: LIMIT, search };
            if (includeInactive) params.include_inactive = 1;
            const [guruRes, kitabRes] = await Promise.all([
                guruService.getAll(params),
                kitabService.getAll({ limit: 100 }),
            ]);
            setList(guruRes.data || []);
            setTotal(guruRes.meta?.total || 0);
            setTotalPages(guruRes.meta?.totalPages || 1);
            setActivePeriode(guruRes.meta?.active_periode || null);
            setKitabList(kitabRes.data || []);
        } catch {
            addToast('error', 'Gagal memuat data guru');
        } finally {
            setLoading(false);
        }
    }, [page, search, includeInactive, addToast]);

    useEffect(() => { fetchData(); }, [fetchData]);

    const openCreate = () => {
        setEditTarget(null);
        setForm({ nama: '', email: '', password: '', nomor_whatsapp: '', kitab_assignments: [] });
        setModalOpen(true);
    };

    const openEdit = (g: Guru) => {
        setEditTarget(g);
        setForm({
            nama: g.nama,
            email: g.email || '',
            password: '',
            nomor_whatsapp: g.nomor_whatsapp || '',
            kitab_assignments: (g.kitab_assignments || []).map(ka => ({
                kitab_id: ka.kitab_id,
                jilid_id: ka.jilid_id,
                halaman_awal: ka.halaman_awal || undefined,
                halaman_akhir: ka.halaman_akhir || undefined,
            })),
        });
        setModalOpen(true);
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.nama.trim()) {
            addToast('error', 'Nama lengkap wajib diisi');
            return;
        }
        setSaving(true);
        try {
            const payload = {
                ...form,
                nama: form.nama.trim(),
                email: form.email.trim(),
                nomor_whatsapp: form.nomor_whatsapp.trim(),
                kitab_assignments: form.kitab_assignments,
            };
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
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!deleteTarget) return;
        setDeleteLoading(true);
        try {
            await guruService.delete(deleteTarget.id);
            addToast('success', `${deleteTarget.nama} berhasil dinonaktifkan`);
            setDeleteTarget(null);
            fetchData();
        } catch (err: unknown) {
            const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
            addToast('error', msg || 'Gagal menonaktifkan guru');
        } finally {
            setDeleteLoading(false);
        }
    };

    const handleCopyMagicLink = async (g: Guru) => {
        if (!g.user_id) {
            addToast('error', 'Akun user untuk guru ini belum terhubung');
            return;
        }
        if (g.user_status === 'inactive') {
            addToast('error', 'Akun guru ini sedang nonaktif');
            return;
        }
        setGeneratingLinkFor(g.id);
        try {
            const data = await authService.createMagicLink(g.user_id, 72);
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(data.link);
                addToast('success', `Link login sekali pakai untuk ${g.nama} berhasil disalin (berlaku 72 jam).`);
            } else {
                addToast('info', `Link login dibuat untuk ${g.nama}, namun browser memblokir salin otomatis.`);
            }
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
                        <p className="premium-header-subtitle">Kelola profil pengajar dan penugasan kitab periode aktif.</p>
                    </div>
                </div>
                <button type="button" className="btn btn-primary guru-header-btn" onClick={openCreate}>
                    <Plus size={18} /> Tambah Guru
                </button>
            </div>

            <div className="card guru-toolbar">
                <div className="guru-search-wrap">
                    <Search size={16} className="guru-search-icon" />
                    <input
                        className="form-input guru-search-input"
                        placeholder="Cari nama, WA, atau email..."
                        value={search}
                        onChange={e => { setSearch(e.target.value); setPage(1); }}
                    />
                </div>
                <div className="guru-toolbar-meta">
                    {activePeriode && (
                        <span className="guru-periode-chip" title="Sumber data kolom Kitab Diajarkan">
                            <Calendar size={13} />
                            {activePeriode.keterangan || activePeriode.nama_kitab}
                        </span>
                    )}
                    <button
                        type="button"
                        className={`guru-toggle-inactive ${includeInactive ? 'is-active' : ''}`}
                        onClick={() => { setIncludeInactive(v => !v); setPage(1); }}
                    >
                        {includeInactive ? <Eye size={14} /> : <EyeOff size={14} />}
                        {includeInactive ? 'Semua akun' : 'Hanya aktif'}
                    </button>
                </div>
            </div>

            <div className="card guru-table-card">
                <div className="table-wrapper">
                    <table className="data-table mobile-cards guru-table">
                        <thead>
                            <tr>
                                <th className="guru-th-no">No</th>
                                <th>Profil Guru</th>
                                <th>Kontak</th>
                                <th>Kitab Diajarkan</th>
                                <th className="guru-th-actions">Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                Array.from({ length: 4 }).map((_, i) => (
                                    <tr key={i} className="guru-skeleton-row">
                                        <td data-label="No" className="guru-td-no"><div className="guru-skeleton-bar" /></td>
                                        <td data-label="Profil Guru" className="guru-td-profile"><div className="guru-skeleton-bar" /></td>
                                        <td data-label="Kontak"><div className="guru-skeleton-bar" /></td>
                                        <td data-label="Kitab Diajarkan"><div className="guru-skeleton-bar" /></td>
                                        <td data-label="Aksi" className="guru-td-actions"><div className="guru-skeleton-bar" /></td>
                                    </tr>
                                ))
                            ) : list.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="guru-empty-cell">
                                        <EmptyState message="Tidak ada data guru yang ditemukan." />
                                    </td>
                                </tr>
                            ) : list.map((g, i) => {
                                const activeList = g.active_assignments || [];
                                const fallbackList = g.kitab_assignments || [];
                                const primaryKitabName = activeList[0]?.nama_kitab || activePeriode?.nama_kitab;
                                const isInactive = g.user_status === 'inactive';

                                return (
                                    <tr key={g.id} className={`guru-row ${isInactive ? 'is-inactive' : ''}`}>
                                        <td data-label="No" className="guru-td-no">
                                            {(page - 1) * LIMIT + i + 1}
                                        </td>
                                        <td data-label="Profil Guru" className="guru-td-profile">
                                            <div className="guru-profile">
                                                <div className="guru-avatar" aria-hidden="true">
                                                    {getGuruInitials(g.nama)}
                                                </div>
                                                <div className="guru-profile-text">
                                                    <div className="guru-name-row">
                                                        <span className="guru-name">{g.nama}</span>
                                                        {g.user_role === 'admin' && (
                                                            <span className="badge badge-info guru-role-badge">Admin</span>
                                                        )}
                                                        {isInactive && (
                                                            <span className="badge badge-neutral guru-role-badge">Nonaktif</span>
                                                        )}
                                                    </div>
                                                    <div className="guru-role-sub">Pengajar / Asatidz</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td data-label="Kontak">
                                            <div className="guru-contact-list">
                                                {g.nomor_whatsapp ? (
                                                    <a
                                                        href={toWaUrl(g.nomor_whatsapp)}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="guru-contact-link"
                                                    >
                                                        <Phone size={13} className="guru-contact-icon" />
                                                        {g.nomor_whatsapp}
                                                    </a>
                                                ) : (
                                                    <span className="guru-empty-text">No. WA belum diisi</span>
                                                )}
                                                {g.email && (
                                                    <a href={`mailto:${g.email}`} className="guru-contact-link guru-contact-email">
                                                        <Mail size={13} className="guru-contact-icon" />
                                                        {g.email}
                                                    </a>
                                                )}
                                            </div>
                                        </td>
                                        <td data-label="Kitab Diajarkan">
                                            {activeList.length > 0 ? (
                                                <div className="guru-kitab-block">
                                                    {primaryKitabName && (
                                                        <div className="guru-kitab-title">
                                                            <BookOpen size={13} className="guru-contact-icon" />
                                                            <span>{primaryKitabName}</span>
                                                        </div>
                                                    )}
                                                    <div className="guru-kitab-chips">
                                                        {activeList.map(a => (
                                                            <span key={a.id} className="guru-kitab-chip">
                                                                {formatJilidRange(a)}
                                                            </span>
                                                        ))}
                                                    </div>
                                                </div>
                                            ) : fallbackList.length > 0 ? (
                                                <div className="guru-kitab-block">
                                                    <div className="guru-kitab-chips">
                                                        {fallbackList.slice(0, 2).map(ka => (
                                                            <span key={ka.id} className="guru-kitab-chip">
                                                                <BookOpen size={12} className="guru-contact-icon" />
                                                                {ka.nama_kitab}
                                                                <span className="guru-kitab-chip-meta">· umum</span>
                                                            </span>
                                                        ))}
                                                        {fallbackList.length > 2 && (
                                                            <span className="guru-kitab-chip">+{fallbackList.length - 2}</span>
                                                        )}
                                                    </div>
                                                </div>
                                            ) : (
                                                <span className="guru-empty-text">Belum ada kitab di periode aktif</span>
                                            )}
                                        </td>
                                        <td data-label="Aksi" className="guru-td-actions">
                                            <div className="guru-actions">
                                                <button
                                                    type="button"
                                                    className="guru-action-btn guru-action-primary"
                                                    onClick={() => handleCopyMagicLink(g)}
                                                    disabled={generatingLinkFor === g.id || isInactive}
                                                    title="Buat & salin link login sekali pakai"
                                                >
                                                    <Link2 size={14} /> Link Login
                                                </button>
                                                <button
                                                    type="button"
                                                    className="guru-action-btn guru-action-icon"
                                                    onClick={() => openEdit(g)}
                                                    title="Edit Guru"
                                                    aria-label={`Edit ${g.nama}`}
                                                >
                                                    <Edit size={15} />
                                                </button>
                                                <button
                                                    type="button"
                                                    className="guru-action-btn guru-action-icon guru-action-danger"
                                                    onClick={() => setDeleteTarget(g)}
                                                    disabled={isInactive}
                                                    title="Nonaktifkan Guru"
                                                    aria-label={`Nonaktifkan ${g.nama}`}
                                                >
                                                    <Trash2 size={15} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                {totalPages > 1 && (
                    <div className="guru-pagination-wrap">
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
                        <button type="button" className="btn btn-ghost btn-md" onClick={() => setModalOpen(false)}>Batal</button>
                        <button type="submit" form="guru-form" className="btn btn-primary btn-md" disabled={saving}>
                            {saving ? <span className="spinner" /> : 'Simpan Data'}
                        </button>
                    </>
                }
            >
                <form id="guru-form" onSubmit={handleSave} className="guru-form">
                    <div className="form-group guru-form-group">
                        <label className="form-label form-required guru-form-label" htmlFor="guru-nama">Nama Lengkap</label>
                        <input
                            id="guru-nama"
                            className="form-input guru-form-input"
                            value={form.nama}
                            onChange={e => setForm(p => ({ ...p, nama: e.target.value }))}
                            placeholder="Contoh: Ust. Ahmad"
                            required
                        />
                    </div>

                    <div className="grid-2-cols">
                        <div className="form-group guru-form-group">
                            <label className="form-label guru-form-label" htmlFor="guru-wa">Nomor WhatsApp</label>
                            <input
                                id="guru-wa"
                                className="form-input guru-form-input"
                                placeholder="08..."
                                inputMode="tel"
                                value={form.nomor_whatsapp}
                                onChange={e => setForm(p => ({ ...p, nomor_whatsapp: e.target.value }))}
                            />
                        </div>
                        {editTarget && (
                            <div className="form-group guru-form-group">
                                <label className="form-label form-required guru-form-label" htmlFor="guru-email-edit">Email (Login)</label>
                                <input
                                    id="guru-email-edit"
                                    type="email"
                                    className="form-input guru-form-input"
                                    value={form.email}
                                    onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                                    required
                                />
                            </div>
                        )}
                    </div>

                    {!editTarget && (
                        <div className="grid-2-cols guru-credentials-box">
                            <div className="form-group guru-form-group">
                                <label className="form-label form-required guru-form-label" htmlFor="guru-email">Alamat Email (Login)</label>
                                <input
                                    id="guru-email"
                                    type="email"
                                    className="form-input"
                                    value={form.email}
                                    onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                                    required
                                />
                            </div>
                            <div className="form-group guru-form-group">
                                <label className="form-label form-required guru-form-label" htmlFor="guru-password">Password Awal</label>
                                <input
                                    id="guru-password"
                                    type="password"
                                    className="form-input"
                                    minLength={8}
                                    value={form.password}
                                    onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                                    required
                                />
                            </div>
                        </div>
                    )}

                    <div className="guru-divider" />

                    <div>
                        <div className="guru-kitab-section-head">
                            <label className="form-label guru-kitab-section-label">Penugasan Kitab Umum (Opsional)</label>
                            <button type="button" className="guru-kitab-add-btn" onClick={addKitabAssignment}>
                                <Plus size={14} /> Tambah Kitab
                            </button>
                        </div>
                        <p className="guru-kitab-hint">
                            Jadwal jilid & halaman periode aktif dikelola dari menu Kelas → Setting Guru.
                        </p>
                        <div className="guru-kitab-form-list">
                            {form.kitab_assignments.map((ka, i) => (
                                <div key={i} className="guru-kitab-form-row">
                                    <select
                                        className="form-input guru-kitab-select"
                                        value={ka.kitab_id}
                                        onChange={e => {
                                            const newKa = [...form.kitab_assignments];
                                            newKa[i] = { ...newKa[i], kitab_id: parseInt(e.target.value, 10), jilid_id: null };
                                            setForm(p => ({ ...p, kitab_assignments: newKa }));
                                        }}
                                    >
                                        {kitabList.map(k => <option key={k.id} value={k.id}>{k.nama_kitab}</option>)}
                                    </select>
                                    <button
                                        type="button"
                                        className="guru-kitab-remove-btn"
                                        onClick={() => removeKitabAssignment(i)}
                                        aria-label="Hapus kitab"
                                    >
                                        <Trash2 size={15} />
                                    </button>
                                </div>
                            ))}
                            {form.kitab_assignments.length === 0 && (
                                <div className="guru-kitab-empty">
                                    Belum ada penugasan kitab umum.
                                </div>
                            )}
                        </div>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                isOpen={!!deleteTarget}
                title="Nonaktifkan Akun Guru"
                message={`Anda yakin ingin menonaktifkan ${deleteTarget?.nama}? Akun tidak dapat login lagi namun riwayat mengajar & absensi tetap tersimpan.`}
                onConfirm={handleDelete}
                onCancel={() => setDeleteTarget(null)}
                confirmText="Ya, Nonaktifkan"
                loading={deleteLoading}
            />
        </div>
    );
}
