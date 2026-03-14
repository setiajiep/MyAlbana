import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { kelasService } from '../../../services/kelasService';
import { Modal } from '../../../components/ui/Modal';
import { useToast } from '../../../hooks/useToast';
import { ToastContainer } from '../../../components/ui/Toast';
import { useAuth } from '../../../contexts/AuthContext';
import { Search, Plus, MapPin, Users, ChevronRight, Edit } from 'lucide-react';

export function KelasListPage() {
    const { user } = useAuth();
    const isAdmin = user?.role === 'admin';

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
        <div className="page-content animate-fade-in" style={{ padding: '16px' }}>
            <ToastContainer toasts={toasts} removeToast={removeToast} />

            <div className="page-header" style={{ marginBottom: 32, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                    <h1 style={{ fontSize: 28, fontWeight: 900, letterSpacing: '-0.5px', color: 'var(--text-primary)', marginBottom: 4 }}>
                        Daftar Kelas
                    </h1>
                    <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
                        {kelasList.length} rombel aktif pesantren
                    </p>
                </div>
                {isAdmin && (
                    <button
                        className="btn btn-primary hide-mobile"
                        onClick={() => { setEditingKelas(null); setForm({ nama_kelas: '', gedung: '', keterangan: '' }); setIsModalOpen(true); }}
                        style={{ borderRadius: '14px', padding: '10px 20px', height: 'auto' }}
                    >
                        <Plus size={20} /> Tambah Kelas
                    </button>
                )}
            </div>

            {/* Mobile FAB */}
            {isAdmin && (
                <button
                    className="fab show-on-mobile animate-fade-in"
                    onClick={() => { setEditingKelas(null); setForm({ nama_kelas: '', gedung: '', keterangan: '' }); setIsModalOpen(true); }}
                    style={{
                        position: 'fixed', bottom: '90px', right: '20px',
                        width: 60, height: 60, borderRadius: '20px',
                        background: 'var(--primary)', color: 'white',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        boxShadow: '0 8px 25px rgba(22, 163, 74, 0.4)',
                        zIndex: 100, border: 'none'
                    }}
                >
                    <Plus size={32} />
                </button>
            )}

            <div style={{ position: 'relative', marginBottom: 28 }}>
                <Search size={20} style={{ position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                    className="form-input"
                    placeholder="Cari kelas atau lokasi..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    style={{
                        padding: '16px 16px 16px 48px',
                        borderRadius: '18px',
                        border: '1px solid var(--border-light)',
                        background: 'white',
                        fontSize: '16px',
                        boxShadow: '0 2px 10px rgba(0,0,0,0.02)'
                    }}
                />
            </div>

            <div className="auto-grid" style={{ gap: 16 }}>
                {loading ? (
                    Array.from({ length: 4 }).map((_, i) => (
                        <div key={i} className="card" style={{ height: 160, borderRadius: '24px', animation: 'pulse 1.5s infinite' }} />
                    ))
                ) : filteredKelas.length === 0 ? (
                    <div className="card" style={{ gridColumn: '1 / -1', padding: '60px 20px', textAlign: 'center', borderRadius: '24px' }}>
                        <Users size={48} style={{ color: 'var(--text-muted)', marginBottom: 16, opacity: 0.3 }} />
                        <p style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Tidak ada data kelas ditemukan.</p>
                    </div>
                ) : (
                    filteredKelas.map((k) => (
                        <div
                            key={k.id}
                            className="card premium-list-item"
                            style={{
                                padding: 20,
                                borderRadius: '24px',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'stretch',
                                gap: 16,
                                border: '1px solid var(--border-light)',
                                boxShadow: '0 4px 20px rgba(0,0,0,0.03)'
                            }}
                            onClick={() => navigate(`/dashboard/kelas/${k.id}`)}
                        >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
                                    <div style={{
                                        background: 'linear-gradient(135deg, var(--primary) 0%, #059669 100%)',
                                        width: 52, height: 52, borderRadius: '18px',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        color: 'white', fontWeight: 900, fontSize: 22,
                                        boxShadow: '0 6px 15px rgba(22, 163, 74, 0.2)'
                                    }}>
                                        {k.nama_kelas[0]}
                                    </div>
                                    <div>
                                        <h3 style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 4 }}>{k.nama_kelas}</h3>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-secondary)', fontSize: 13 }}>
                                            <MapPin size={14} style={{ color: 'var(--primary)' }} /> {k.gedung || 'Lokasi belum diatur'}
                                        </div>
                                    </div>
                                </div>
                                {isAdmin && (
                                    <button
                                        className="btn btn-ghost"
                                        style={{
                                            width: 36, height: 36, padding: 0, borderRadius: '10px',
                                            background: 'var(--background)', color: 'var(--text-secondary)'
                                        }}
                                        onClick={e => { e.stopPropagation(); handleEdit(k); }}
                                    >
                                        <Edit size={16} />
                                    </button>
                                )}
                            </div>

                            <div style={{
                                background: 'var(--background)',
                                borderRadius: '16px',
                                padding: '12px 16px',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center'
                            }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                    <div style={{ width: 34, height: 34, borderRadius: '10px', background: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 6px rgba(0,0,0,0.05)' }}>
                                        <Users size={18} style={{ color: 'var(--primary)' }} />
                                    </div>
                                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                                        <span style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1 }}>{k.jumlah_santri || 0}</span>
                                        <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Santri</span>
                                    </div>
                                </div>
                                <div style={{ color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: 4, fontWeight: 700, fontSize: 13 }}>
                                    Lihat Detail <ChevronRight size={18} />
                                </div>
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
