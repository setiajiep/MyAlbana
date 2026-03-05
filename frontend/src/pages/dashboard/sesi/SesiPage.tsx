import React, { useEffect, useState } from 'react';
import { sesiService } from '../../../services/sesiService';
import { Modal, ConfirmDialog } from '../../../components/ui/Modal';
import { useToast } from '../../../hooks/useToast';
import { ToastContainer } from '../../../components/ui/Toast';
import { Clock, Plus, Edit, Trash2, CheckCircle, XCircle } from 'lucide-react';

export function SesiPage() {
    const [sesiList, setSesiList] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingSesi, setEditingSesi] = useState<any>(null);
    const [deleteConfirm, setDeleteConfirm] = useState<any>(null);
    const [form, setForm] = useState({ nama_sesi: '', jam_mulai: '', jam_selesai: '', aktif: 1 });
    const [submitting, setSubmitting] = useState(false);
    const { toasts, addToast, removeToast } = useToast();

    const fetchData = async () => {
        setLoading(true);
        try {
            const res = await sesiService.getAll();
            setSesiList(res.data);
        } catch {
            addToast('error', 'Gagal memuat data sesi');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchData(); }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            if (editingSesi) {
                await sesiService.update(editingSesi.id, form);
                addToast('success', 'Sesi berhasil diperbarui');
            } else {
                await sesiService.create(form);
                addToast('success', 'Sesi baru berhasil dibuat');
            }
            setIsModalOpen(false);
            fetchData();
        } catch (err: any) {
            addToast('error', err.response?.data?.message || 'Gagal menyimpan sesi');
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async () => {
        if (!deleteConfirm) return;
        try {
            await sesiService.delete(deleteConfirm.id);
            addToast('success', 'Sesi berhasil dihapus');
            setDeleteConfirm(null);
            fetchData();
        } catch (err: any) {
            addToast('error', err.response?.data?.message || 'Gagal menghapus sesi. Mungkin karena sudah digunakan.');
        }
    };

    const openEdit = (sesi: any) => {
        setEditingSesi(sesi);
        setForm({
            nama_sesi: sesi.nama_sesi,
            jam_mulai: sesi.jam_mulai,
            jam_selesai: sesi.jam_selesai,
            aktif: sesi.aktif
        });
        setIsModalOpen(true);
    };

    return (
        <div className="page-content">
            <ToastContainer toasts={toasts} removeToast={removeToast} />

            <div className="page-header" style={{ marginBottom: 32 }}>
                <div>
                    <h1 className="page-title" style={{ fontSize: 24, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{ background: 'var(--primary-glow)', padding: 8, borderRadius: 10, color: 'var(--primary)', display: 'flex' }}>
                            <Clock size={20} />
                        </div>
                        Konfigurasi Sesi Kegiatan
                    </h1>
                    <p style={{ color: 'var(--text-secondary)', marginTop: 6, fontSize: 14 }}>
                        Atur pembagian waktu untuk absensi dan jurnal pengajian.
                    </p>
                </div>
                <button className="btn btn-primary" onClick={() => { setEditingSesi(null); setForm({ nama_sesi: '', jam_mulai: '', jam_selesai: '', aktif: 1 }); setIsModalOpen(true); }}>
                    <Plus size={18} /> Tambah Sesi
                </button>
            </div>

            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <div className="table-wrapper">
                    <table className="data-table">
                        <thead>
                            <tr style={{ background: '#f8fafc' }}>
                                <th style={{ width: 80, textAlign: 'center' }}>No</th>
                                <th>Nama Sesi</th>
                                <th>Waktu Mulai</th>
                                <th>Waktu Selesai</th>
                                <th>Status</th>
                                <th style={{ textAlign: 'right', paddingRight: 24 }}>Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                Array.from({ length: 4 }).map((_, i) => (
                                    <tr key={i}><td colSpan={6}><div style={{ height: 40, background: '#f1f5f9', borderRadius: 4, animation: 'pulse 1.5s infinite' }} /></td></tr>
                                ))
                            ) : sesiList.length === 0 ? (
                                <tr><td colSpan={6} style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>Belum ada sesi dikonfigurasi.</td></tr>
                            ) : (
                                sesiList.map((s, i) => (
                                    <tr key={s.id}>
                                        <td style={{ textAlign: 'center' }}>{i + 1}</td>
                                        <td style={{ fontWeight: 700, color: 'var(--primary)' }}>{s.nama_sesi}</td>
                                        <td style={{ fontWeight: 500 }}>{s.jam_mulai}</td>
                                        <td style={{ fontWeight: 500 }}>{s.jam_selesai}</td>
                                        <td>
                                            {s.aktif ? (
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#059669', fontSize: 13, fontWeight: 600 }}>
                                                    <CheckCircle size={14} /> Aktif
                                                </div>
                                            ) : (
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-muted)', fontSize: 13, fontWeight: 600 }}>
                                                    <XCircle size={14} /> Nonaktif
                                                </div>
                                            )}
                                        </td>
                                        <td>
                                            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', paddingRight: 8 }}>
                                                <button className="btn btn-ghost btn-sm" onClick={() => openEdit(s)}><Edit size={14} /></button>
                                                <button className="btn btn-ghost btn-sm" style={{ color: 'var(--error)' }} onClick={() => setDeleteConfirm(s)}><Trash2 size={14} /></button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <Modal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                title={editingSesi ? 'Edit Sesi' : 'Tambah Sesi'}
                footer={
                    <>
                        <button className="btn btn-ghost" onClick={() => setIsModalOpen(false)}>Batal</button>
                        <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>Simpan</button>
                    </>
                }
            >
                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div className="form-group">
                        <label className="form-label">Nama Sesi</label>
                        <input required className="form-input" value={form.nama_sesi} onChange={e => setForm(p => ({ ...p, nama_sesi: e.target.value }))} placeholder="Contoh: Fajar, Pagi, Malam..." />
                    </div>
                    <div className="grid-2-cols">
                        <div className="form-group">
                            <label className="form-label">Jam Mulai</label>
                            <input required type="time" className="form-input" value={form.jam_mulai} onChange={e => setForm(p => ({ ...p, jam_mulai: e.target.value }))} />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Jam Selesai</label>
                            <input required type="time" className="form-input" value={form.jam_selesai} onChange={e => setForm(p => ({ ...p, jam_selesai: e.target.value }))} />
                        </div>
                    </div>
                    <div className="form-group">
                        <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                            <input type="checkbox" checked={!!form.aktif} onChange={e => setForm(p => ({ ...p, aktif: e.target.checked ? 1 : 0 }))} style={{ width: 18, height: 18 }} />
                            <span style={{ fontSize: 14, fontWeight: 600 }}>Sesi Aktif</span>
                        </label>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                isOpen={!!deleteConfirm}
                title="Hapus Sesi"
                message={`Anda yakin ingin menghapus sesi ${deleteConfirm?.nama_sesi}? Tindakan ini tidak dapat dibatalkan.`}
                onConfirm={handleDelete}
                onCancel={() => setDeleteConfirm(null)}
                confirmText="Hapus"
            />
        </div>
    );
}
