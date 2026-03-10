import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { kelasService } from '../../../services/kelasService';
import { Modal } from '../../../components/ui/Modal';
import { useToast } from '../../../hooks/useToast';
import { ToastContainer } from '../../../components/ui/Toast';
import { Search, Plus, MapPin, Users, ChevronRight, Edit } from 'lucide-react';

export function KelasListPage() {
    const [kelasList, setKelasList] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingKelas, setEditingKelas] = useState<any>(null);
    const [form, setForm] = useState({ nama_kelas: '', gedung: '', keterangan: '' });
    const [submitting, setSubmitting] = useState(false);
    const { toasts, addToast, removeToast } = useToast();
    const navigate = useNavigate();

    const fetchData = async () => {
        setLoading(true);
        try {
            const res = await kelasService.getAll();
            setKelasList(res.data);
        } catch {
            addToast('error', 'Gagal memuat data kelas');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchData(); }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            if (editingKelas) {
                await kelasService.update(editingKelas.id, form);
                addToast('success', 'Kelas berhasil diperbarui');
            } else {
                await kelasService.create(form);
                addToast('success', 'Kelas berhasil dibuat');
            }
            setIsModalOpen(false);
            setEditingKelas(null);
            setForm({ nama_kelas: '', gedung: '', keterangan: '' });
            fetchData();
        } catch (err: any) {
            addToast('error', err.response?.data?.message || 'Gagal menyimpan data');
        } finally {
            setSubmitting(false);
        }
    };

    const handleEdit = (kelas: any) => {
        setEditingKelas(kelas);
        setForm({ nama_kelas: kelas.nama_kelas, gedung: kelas.gedung || '', keterangan: kelas.keterangan || '' });
        setIsModalOpen(true);
    };

    const filteredKelas = kelasList.filter(k =>
        k.nama_kelas.toLowerCase().includes(search.toLowerCase()) ||
        (k.gedung && k.gedung.toLowerCase().includes(search.toLowerCase()))
    );

    return (
        <div className="page-content">
            <ToastContainer toasts={toasts} removeToast={removeToast} />

            <div className="page-header" style={{ marginBottom: 40, display: 'flex', alignItems: 'center', gap: 20 }}>
                <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 8 }}>
                        <div style={{ background: 'var(--primary-glow)', padding: 12, borderRadius: 14, color: 'var(--primary)', display: 'flex', boxShadow: '0 4px 12px var(--primary-glow)' }}>
                            <Users size={24} />
                        </div>
                        <h1 className="page-title" style={{ fontSize: 28, fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
                            Manajemen Kelas
                        </h1>
                    </div>
                    <p className="hide-mobile" style={{ color: 'var(--text-secondary)', fontSize: 16, maxWidth: 600, lineHeight: 1.5 }}>
                        Kelola kelompok santri dan pembagian ruang kelas.
                    </p>
                </div>
                <button className="btn btn-primary hide-mobile" onClick={() => { setEditingKelas(null); setForm({ nama_kelas: '', gedung: '', keterangan: '' }); setIsModalOpen(true); }} style={{ padding: '12px 24px', height: 'fit-content' }}>
                    <Plus size={20} /> Tambah Kelas
                </button>
            </div>

            {/* Mobile FAB */}
            <button className="fab fab-mobile show-on-mobile" onClick={() => { setEditingKelas(null); setForm({ nama_kelas: '', gedung: '', keterangan: '' }); setIsModalOpen(true); }}>
                <Plus size={28} />
            </button>

            <div className="card" style={{ padding: '12px 16px', marginBottom: 24, border: 'none', background: 'var(--border-light)' }}>
                <div style={{ position: 'relative', maxWidth: '100%' }}>
                    <Search size={18} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                    <input
                        className="form-input"
                        placeholder="Cari kelas atau gedung..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        style={{ paddingLeft: 44, border: 'none', background: 'transparent', width: '100%', fontSize: '15px' }}
                    />
                </div>
            </div>

            <div className="auto-grid" style={{ gap: 20 }}>
                {loading ? (
                    Array.from({ length: 6 }).map((_, i) => (
                        <div key={i} className="card" style={{ height: 180, animation: 'pulse 1.5s infinite' }} />
                    ))
                ) : filteredKelas.length === 0 ? (
                    <div className="card" style={{ gridColumn: '1 / -1', padding: '60px 0', textAlign: 'center' }}>
                        <p style={{ color: 'var(--text-muted)' }}>Tidak ada data kelas ditemukan.</p>
                    </div>
                ) : (
                    filteredKelas.map((k) => (
                        <div key={k.id} className="card hover-scale" style={{ padding: 20, position: 'relative', cursor: 'pointer', overflow: 'hidden' }} onClick={() => navigate(`/dashboard/kelas/${k.id}`)}>
                            <div style={{ position: 'absolute', top: 0, right: 0, width: '4px', height: '100%', background: 'var(--primary)' }}></div>

                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                                <div style={{
                                    background: 'linear-gradient(135deg, var(--primary) 0%, #059669 100%)',
                                    width: 48, height: 48, borderRadius: 14,
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    color: 'white', fontWeight: 800, fontSize: 20,
                                    boxShadow: '0 4px 12px var(--primary-glow)'
                                }}>
                                    {k.nama_kelas[0]}
                                </div>
                                <div style={{ display: 'flex', gap: 4 }} onClick={e => e.stopPropagation()}>
                                    <button className="btn btn-ghost" style={{ padding: 8, minWidth: 'auto' }} onClick={() => handleEdit(k)}>
                                        <Edit size={16} />
                                    </button>
                                </div>
                            </div>

                            <h3 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 6 }}>{k.nama_kelas}</h3>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-secondary)', fontSize: 13, marginBottom: 20 }}>
                                <MapPin size={14} style={{ color: 'var(--primary)' }} /> {k.gedung || 'Gedung belum diatur'}
                            </div>

                            <div style={{ background: 'var(--background)', borderRadius: 12, padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                    <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--primary-glow)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                        <Users size={16} style={{ color: 'var(--primary)' }} />
                                    </div>
                                    <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>{k.jumlah_santri || 0} <span style={{ fontWeight: 400, color: 'var(--text-secondary)' }}>Santri</span></span>
                                </div>
                                <ChevronRight size={18} style={{ color: 'var(--text-muted)' }} />
                            </div>
                        </div>
                    ))
                )}
            </div>

            <Modal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                title={editingKelas ? 'Edit Kelas' : 'Tambah Kelas Baru'}
                footer={
                    <>
                        <button className="btn btn-ghost" onClick={() => setIsModalOpen(false)}>Batal</button>
                        <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>
                            {submitting ? 'Menyimpan...' : 'Simpan'}
                        </button>
                    </>
                }
            >
                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div className="form-group">
                        <label className="form-label">Nama Kelas</label>
                        <input
                            required
                            className="form-input"
                            value={form.nama_kelas}
                            onChange={e => setForm(prev => ({ ...prev, nama_kelas: e.target.value }))}
                            placeholder="Contoh: Tahfidz A, Kitab Kuning Ula 1"
                        />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Gedung / Lokasi</label>
                        <input
                            className="form-input"
                            value={form.gedung}
                            onChange={e => setForm(prev => ({ ...prev, gedung: e.target.value }))}
                            placeholder="Contoh: Gedung Al-Fath Lantai 1"
                        />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Keterangan</label>
                        <textarea
                            className="form-input"
                            value={form.keterangan}
                            onChange={e => setForm(prev => ({ ...prev, keterangan: e.target.value }))}
                            placeholder="Keterangan tambahan..."
                            rows={3}
                        />
                    </div>
                </form>
            </Modal>
        </div>
    );
}
