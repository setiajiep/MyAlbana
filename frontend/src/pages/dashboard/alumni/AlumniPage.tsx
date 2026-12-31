import React, { useCallback, useEffect, useState } from 'react';
import { getErrorMessage } from '../../../utils/error';
import { alumniService } from '../../../services/alumniService';
import { santriService } from '../../../services/services';
import { Modal } from '../../../components/ui/Modal';
import { useToast } from '../../../hooks/useToast';
import { ToastContainer } from '../../../components/ui/Toast';
import { GraduationCap, Search, UserPlus, MapPin, Briefcase, Calendar } from 'lucide-react';

export function AlumniPage() {
    interface AlumniItem {
        id: number;
        nama: string;
        tahun_lulus?: number;
        pekerjaan?: string;
        alamat?: string;
        kegiatan_setelah_lulus?: string;
        email?: string;
        nomor_whatsapp?: string;
        [key: string]: unknown;
    }
    interface SantriOption {
        id: number;
        nama: string;
        daerah?: string;
        desa?: string;
    }
    const [alumniList, setAlumniList] = useState<AlumniItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [santriList, setSantriList] = useState<SantriOption[]>([]);
    const [selectedSantri, setSelectedSantri] = useState<number | null>(null);
    const [form, setForm] = useState({ tahun_lulus: new Date().getFullYear(), pekerjaan: '', alamat: '', kegiatan_setelah_lulus: '' });
    const [submitting, setSubmitting] = useState(false);
    const { toasts, addToast, removeToast } = useToast();

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const res = await alumniService.getAll();
            setAlumniList(res.data);
        } catch {
            addToast('error', 'Gagal memuat data alumni');
        } finally {
            setLoading(false);
        }
    }, [addToast]);

    const fetchSantri = useCallback(async () => {
        try {
            const res = await santriService.getAll({ status: 'aktif', limit: 100 });
            setSantriList(res.data);
        } catch {
            addToast('error', 'Gagal memuat data santri');
        }
    }, [addToast]);

    useEffect(() => { fetchData(); }, [fetchData]);
    useEffect(() => { if (isAddModalOpen) fetchSantri(); }, [isAddModalOpen, fetchSantri]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedSantri) return;
        setSubmitting(true);
        try {
            await alumniService.convertFromSantri(selectedSantri, form);
            addToast('success', 'Santri berhasil dipindahkan ke daftar alumni');
            setIsAddModalOpen(false);
            fetchData();
        } catch (err: unknown) {
            addToast('error', getErrorMessage(err, 'Gagal memproses data alumni'));
        } finally {
            setSubmitting(false);
        }
    };

    const filteredAlumni = alumniList.filter(a =>
        a.nama.toLowerCase().includes(search.toLowerCase()) ||
        (a.pekerjaan && a.pekerjaan.toLowerCase().includes(search.toLowerCase()))
    );

    return (
        <div className="page-content">
            <ToastContainer toasts={toasts} removeToast={removeToast} />

            <div className="page-header" style={{ marginBottom: 40, display: 'flex', alignItems: 'center', gap: 20 }}>
                <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 8 }}>
                        <div style={{ background: 'var(--primary-glow)', padding: 12, borderRadius: 14, color: 'var(--primary)', display: 'flex', boxShadow: '0 4px 12px var(--primary-shadow)' }}>
                            <GraduationCap size={24} />
                        </div>
                        <h1 className="page-title" style={{ fontSize: 28, fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
                            Direktori Alumni
                        </h1>
                    </div>
                    <p style={{ color: 'var(--text-secondary)', fontSize: 16, maxWidth: 600, lineHeight: 1.5 }}>
                        Pantau riwayat santri yang telah menyelesaikan pendidikan.
                    </p>
                </div>
                <button className="btn btn-primary" onClick={() => setIsAddModalOpen(true)} style={{ padding: '12px 24px', height: 'fit-content' }}>
                    <UserPlus size={20} /> Pindahkan Santri ke Alumni
                </button>
            </div>

            <div className="card" style={{ padding: '16px 20px', marginBottom: 24 }}>
                <div style={{ position: 'relative', maxWidth: 400 }}>
                    <Search size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                    <input
                        className="form-input"
                        placeholder="Cari alumni berdasarkan nama atau pekerjaan..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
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
                                <th>Profil Alumni</th>
                                <th>Tahun Lulus</th>
                                <th>Kesibukan / Pekerjaan</th>
                                <th>Domisili Saat Ini</th>
                                <th>Kontak</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr><td colSpan={6} data-label="Status" style={{ textAlign: 'center', padding: 40 }}>Memuat data...</td></tr>
                            ) : filteredAlumni.length === 0 ? (
                                <tr><td colSpan={6} data-label="Status" style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Tidak ada data alumni.</td></tr>
                            ) : (
                                filteredAlumni.map((a, i) => (
                                    <tr key={a.id}>
                                        <td data-label="No" style={{ textAlign: 'center' }}>{i + 1}</td>
                                        <td data-label="Profil Alumni">
                                            <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{a.nama}</div>
                                            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{a.email}</div>
                                        </td>
                                        <td data-label="Tahun Lulus">
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, justifyContent: 'flex-end' }}>
                                                <Calendar size={14} style={{ color: 'var(--primary)' }} /> {a.tahun_lulus}
                                            </div>
                                        </td>
                                        <td data-label="Pekerjaan">
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'flex-end' }}>
                                                <Briefcase size={14} style={{ color: 'var(--text-muted)' }} />
                                                <span>{a.pekerjaan || '-'}</span>
                                            </div>
                                            {a.kegiatan_setelah_lulus && <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2 }}>{a.kegiatan_setelah_lulus}</div>}
                                        </td>
                                        <td data-label="Domisili">
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'flex-end' }}>
                                                <MapPin size={14} style={{ color: 'var(--text-muted)' }} />
                                                <span>{a.alamat || '-'}</span>
                                            </div>
                                        </td>
                                        <td data-label="Kontak">{a.nomor_whatsapp}</td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>


            <Modal
                isOpen={isAddModalOpen}
                onClose={() => setIsAddModalOpen(false)}
                title="Pindahkan ke Alumni"
                footer={
                    <>
                        <button className="btn btn-ghost" onClick={() => setIsAddModalOpen(false)}>Batal</button>
                        <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting || !selectedSantri}>Proses Kelulusan</button>
                    </>
                }
            >
                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div className="form-group">
                        <label className="form-label">Pilih Santri</label>
                        <select
                            required
                            className="form-input"
                            value={selectedSantri || ''}
                            onChange={e => setSelectedSantri(parseInt(e.target.value))}
                        >
                            <option value="">-- Pilih Santri Aktif --</option>
                            {santriList.map(s => (
                                <option key={s.id} value={s.id}>{s.nama} ({s.desa})</option>
                            ))}
                        </select>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Tahun Lulus</label>
                        <input
                            required
                            type="number"
                            className="form-input"
                            value={form.tahun_lulus}
                            onChange={e => setForm(p => ({ ...p, tahun_lulus: parseInt(e.target.value) }))}
                        />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Pekerjaan / Kesibukan</label>
                        <input
                            className="form-input"
                            value={form.pekerjaan}
                            onChange={e => setForm(p => ({ ...p, pekerjaan: e.target.value }))}
                            placeholder="Contoh: Kuliah di LIPIA, Guru, Wirausaha..."
                        />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Alamat Domisili Baru</label>
                        <input
                            className="form-input"
                            value={form.alamat}
                            onChange={e => setForm(p => ({ ...p, alamat: e.target.value }))}
                            placeholder="Alamat saat ini (jika pindah)"
                        />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Catatan Tambahan</label>
                        <textarea
                            className="form-input"
                            value={form.kegiatan_setelah_lulus}
                            onChange={e => setForm(p => ({ ...p, kegiatan_setelah_lulus: e.target.value }))}
                            rows={3}
                        />
                    </div>
                </form>
            </Modal>
        </div>
    );
}
