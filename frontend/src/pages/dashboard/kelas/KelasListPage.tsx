import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { kelasService } from '../../../services/kelasService';
import { Modal } from '../../../components/ui/Modal';
import { useToast } from '../../../hooks/useToast';
import { ToastContainer } from '../../../components/ui/Toast';
import { useAuth } from '../../../contexts/AuthContext';
import { Search, Plus, MapPin, Users, Edit, ClipboardList, BookOpen, Sparkles } from 'lucide-react';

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

    const getGradientForCard = (index: number) => {
        const gradients = [
            'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
            'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
            'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
            'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
            'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)',
        ];
        return gradients[index % gradients.length];
    };

    const getStatusColor = (jumlahSantri: number) => {
        if (jumlahSantri >= 30) return '#ef4444';
        if (jumlahSantri >= 20) return '#f59e0b';
        return '#10b981';
    };

    return (
        <div className="page-content animate-fade-in" style={{ padding: '24px', background: 'linear-gradient(180deg, #f8fafc 0%, #eef2f7 100%)', minHeight: '100vh' }}>
            <ToastContainer toasts={toasts} removeToast={removeToast} />

            {/* Premium Header with Glass Effect */}
            <div className="page-header" style={{ 
                marginBottom: 40, 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'space-between',
                background: 'rgba(255, 255, 255, 0.7)',
                backdropFilter: 'blur(20px)',
                borderRadius: '24px',
                padding: '24px 28px',
                border: '1px solid rgba(255, 255, 255, 0.5)',
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.04)'
            }}>
                <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
                        <h1 style={{ fontSize: 32, fontWeight: 900, letterSpacing: '-1px', color: 'var(--text-primary)' }}>
                            Daftar Kelas
                        </h1>
                        <Sparkles size={24} style={{ color: '#667eea' }} />
                    </div>
                    <p style={{ color: 'var(--text-secondary)', fontSize: 15, fontWeight: 500 }}>
                        Kelola <span style={{ color: 'var(--primary)', fontWeight: 700 }}>{kelasList.length}</span> rombel aktif pesantren
                    </p>
                </div>
                {isAdmin && (
                    <button
                        className="btn btn-primary hide-mobile"
                        onClick={() => { setEditingKelas(null); setForm({ nama_kelas: '', gedung: '', keterangan: '' }); setIsModalOpen(true); }}
                        style={{ 
                            borderRadius: '16px', 
                            padding: '12px 24px', 
                            height: 'auto',
                            background: 'linear-gradient(135deg, var(--primary) 0%, #059669 100%)',
                            boxShadow: '0 8px 20px rgba(22, 163, 74, 0.3)',
                            transition: 'all 0.3s ease',
                            fontWeight: 600,
                            letterSpacing: '0.3px'
                        }}
                        onMouseEnter={(e) => {
                            e.currentTarget.style.transform = 'translateY(-2px)';
                            e.currentTarget.style.boxShadow = '0 12px 28px rgba(22, 163, 74, 0.4)';
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.transform = 'translateY(0)';
                            e.currentTarget.style.boxShadow = '0 8px 20px rgba(22, 163, 74, 0.3)';
                        }}
                    >
                        <Plus size={22} style={{ marginRight: 8 }} /> Tambah Kelas
                    </button>
                )}
            </div>

            {/* Mobile FAB */}
            {isAdmin && (
                <button
                    className="fab-mobile show-on-mobile animate-fade-in"
                    onClick={() => { setEditingKelas(null); setForm({ nama_kelas: '', gedung: '', keterangan: '' }); setIsModalOpen(true); }}
                    style={{
                        position: 'fixed', bottom: '90px', right: '20px',
                        width: 64, height: 64, borderRadius: '20px',
                        background: 'linear-gradient(135deg, var(--primary) 0%, #059669 100%)',
                        color: 'white',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        boxShadow: '0 10px 30px rgba(22, 163, 74, 0.5), 0 0 0 4px rgba(22, 163, 74, 0.1)',
                        zIndex: 100, border: 'none',
                        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
                    }}
                >
                    <Plus size={32} />
                </button>
            )}

            {/* Premium Search Bar */}
            <div style={{ 
                position: 'relative', 
                marginBottom: 32,
                background: 'white',
                borderRadius: '20px',
                padding: '8px',
                boxShadow: '0 4px 20px rgba(0,0,0,0.04)',
                border: '1px solid rgba(226, 232, 240, 0.6)'
            }}>
                <Search size={22} style={{ 
                    position: 'absolute', 
                    left: 20, 
                    top: '50%', 
                    transform: 'translateY(-50%)', 
                    color: '#94a3b8',
                    zIndex: 10
                }} />
                <input
                    className="form-input"
                    placeholder="Cari kelas atau lokasi..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    style={{
                        padding: '18px 20px 18px 56px',
                        borderRadius: '16px',
                        border: 'none',
                        background: 'transparent',
                        fontSize: '16px',
                        fontWeight: 500,
                        width: '100%',
                        outline: 'none'
                    }}
                />
            </div>

            {/* Premium Cards Grid */}
            <div className="auto-grid" style={{ gap: 24 }}>
                {loading ? (
                    Array.from({ length: 6 }).map((_, i) => (
                        <div 
                            key={i} 
                            className="card" 
                            style={{ 
                                height: 220, 
                                borderRadius: '28px', 
                                animation: 'pulse 1.5s infinite',
                                background: 'white',
                                boxShadow: '0 4px 20px rgba(0,0,0,0.04)'
                            }} 
                        />
                    ))
                ) : filteredKelas.length === 0 ? (
                    <div className="card" style={{ 
                        gridColumn: '1 / -1', 
                        padding: '80px 20px', 
                        textAlign: 'center', 
                        borderRadius: '28px',
                        background: 'white',
                        boxShadow: '0 8px 30px rgba(0,0,0,0.05)'
                    }}>
                        <div style={{ 
                            width: 80, height: 80, borderRadius: '24px', 
                            background: 'linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            margin: '0 auto 20px'
                        }}>
                            <Users size={40} style={{ color: 'var(--text-muted)' }} />
                        </div>
                        <p style={{ color: 'var(--text-secondary)', fontWeight: 600, fontSize: 16 }}>Tidak ada data kelas ditemukan.</p>
                    </div>
                ) : (
                    filteredKelas.map((k, index) => (
                        <div
                            key={k.id}
                            className="card animate-fade-in"
                            style={{
                                padding: 0,
                                borderRadius: '28px',
                                background: 'white',
                                border: '1px solid rgba(226, 232, 240, 0.7)',
                                boxShadow: '0 10px 30px rgba(0,0,0,0.04)',
                                cursor: 'pointer',
                                overflow: 'hidden',
                                transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                                position: 'relative',
                                display: 'flex',
                                flexDirection: 'column'
                            }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.transform = 'translateY(-10px)';
                                e.currentTarget.style.boxShadow = '0 25px 50px rgba(0,0,0,0.08), 0 10px 20px rgba(0,0,0,0.03)';
                                e.currentTarget.style.borderColor = 'rgba(22, 163, 74, 0.2)';
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.transform = 'translateY(0)';
                                e.currentTarget.style.boxShadow = '0 10px 30px rgba(0,0,0,0.04)';
                                e.currentTarget.style.borderColor = 'rgba(226, 232, 240, 0.7)';
                            }}
                            onClick={() => navigate(`/dashboard/kelas/${k.id}`)}
                        >
                            {/* Modern Header Section */}
                            <div style={{
                                background: getGradientForCard(index),
                                padding: '32px 32px 60px',
                                position: 'relative',
                                overflow: 'hidden'
                            }}>
                                {/* Dynamic Pattern Overlay */}
                                <div style={{
                                    position: 'absolute',
                                    top: 0, left: 0, right: 0, bottom: 0,
                                    background: 'radial-gradient(circle at top right, rgba(255,255,255,0.2), transparent)',
                                    zIndex: 1
                                }} />
                                
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', position: 'relative', zIndex: 2 }}>
                                    <div style={{
                                        width: 56, 
                                        height: 56, 
                                        borderRadius: '18px',
                                        background: 'rgba(255, 255, 255, 0.25)',
                                        backdropFilter: 'blur(12px)',
                                        display: 'flex', 
                                        alignItems: 'center', 
                                        justifyContent: 'center',
                                        color: 'white', 
                                        fontWeight: 800, 
                                        fontSize: 24,
                                        border: '1px solid rgba(255,255,255,0.3)',
                                        boxShadow: '0 8px 16px rgba(0,0,0,0.1)'
                                    }}>
                                        {k.nama_kelas[0]}
                                    </div>
                                    {isAdmin && (
                                        <button
                                            className="btn btn-ghost"
                                            style={{
                                                width: 38, 
                                                height: 38, 
                                                padding: 0, 
                                                borderRadius: '12px',
                                                background: 'rgba(255, 255, 255, 0.2)',
                                                backdropFilter: 'blur(10px)',
                                                color: 'white',
                                                border: '1px solid rgba(255,255,255,0.2)'
                                            }}
                                            onClick={e => { e.stopPropagation(); handleEdit(k); }}
                                        >
                                            <Edit size={16} />
                                        </button>
                                    )}
                                </div>
                            </div>

                            {/* Floating Info Section */}
                            <div style={{
                                background: 'white',
                                margin: '-40px 20px 0',
                                padding: '24px',
                                borderRadius: '24px',
                                boxShadow: '0 8px 24px rgba(0,0,0,0.06)',
                                border: '1px solid rgba(226, 232, 240, 0.7)',
                                position: 'relative',
                                zIndex: 3,
                                flex: 1,
                                display: 'flex',
                                flexDirection: 'column',
                                gap: 16
                            }}>
                                <div>
                                    <h3 style={{ 
                                        fontSize: 22, 
                                        fontWeight: 800, 
                                        color: '#1e293b', 
                                        marginBottom: 4,
                                        letterSpacing: '-0.5px'
                                    }}>
                                        {k.nama_kelas}
                                    </h3>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#64748b', fontSize: 13, fontWeight: 600 }}>
                                        <MapPin size={14} /> 
                                        {k.gedung || 'Tanpa Gedung'}
                                    </div>
                                </div>

                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8fafc', padding: '12px 16px', borderRadius: '16px', border: '1px solid #f1f5f9' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                        <Users size={18} style={{ color: 'var(--primary)' }} />
                                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                                            <span style={{ fontSize: 16, fontWeight: 800, color: '#1e293b', lineHeight: 1.1 }}>{k.jumlah_santri || 0}</span>
                                            <span style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase' }}>Santri</span>
                                        </div>
                                    </div>
                                    <div style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 6,
                                        padding: '6px 10px',
                                        borderRadius: '10px',
                                        background: 'white',
                                        border: `1px solid ${getStatusColor(k.jumlah_santri || 0)}20`,
                                        boxShadow: '0 2px 4px rgba(0,0,0,0.02)'
                                    }}>
                                        <div style={{
                                            width: 6,
                                            height: 6,
                                            borderRadius: '50%',
                                            background: getStatusColor(k.jumlah_santri || 0)
                                        }} />
                                        <span style={{ fontSize: 11, fontWeight: 700, color: getStatusColor(k.jumlah_santri || 0) }}>
                                            {k.jumlah_santri >= 30 ? 'PENUH' : 'Tersedia'}
                                        </span>
                                    </div>
                                </div>

                                {/* Actions */}
                                <div style={{
                                    display: 'flex',
                                    gap: 10,
                                    marginTop: 'auto'
                                }}>
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            navigate(`/dashboard/absensi?kelas_id=${k.id}`);
                                        }}
                                        style={{
                                            flex: 1,
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            gap: 8,
                                            padding: '12px',
                                            borderRadius: '14px',
                                            background: 'var(--primary)',
                                            color: 'white',
                                            fontWeight: 700,
                                            fontSize: 13,
                                            border: 'none',
                                            cursor: 'pointer',
                                            transition: 'all 0.3s ease',
                                            boxShadow: '0 4px 12px rgba(22, 163, 74, 0.2)'
                                        }}
                                        onMouseEnter={(e) => {
                                            e.currentTarget.style.transform = 'scale(1.02)';
                                            e.currentTarget.style.boxShadow = '0 6px 16px rgba(22, 163, 74, 0.3)';
                                        }}
                                        onMouseLeave={(e) => {
                                            e.currentTarget.style.transform = 'scale(1)';
                                            e.currentTarget.style.boxShadow = '0 4px 12px rgba(22, 163, 74, 0.2)';
                                        }}
                                    >
                                        <ClipboardList size={16} /> Absen
                                    </button>
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            navigate(`/dashboard/jurnal?kelas_id=${k.id}`);
                                        }}
                                        style={{
                                            flex: 1,
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            gap: 8,
                                            padding: '12px',
                                            borderRadius: '14px',
                                            background: '#f1f5f9',
                                            color: '#475569',
                                            fontWeight: 700,
                                            fontSize: 13,
                                            border: '1px solid #e2e8f0',
                                            cursor: 'pointer',
                                            transition: 'all 0.3s ease'
                                        }}
                                        onMouseEnter={(e) => {
                                            e.currentTarget.style.background = '#e2e8f0';
                                            e.currentTarget.style.transform = 'scale(1.02)';
                                        }}
                                        onMouseLeave={(e) => {
                                            e.currentTarget.style.background = '#f1f5f9';
                                            e.currentTarget.style.transform = 'scale(1)';
                                        }}
                                    >
                                        <BookOpen size={16} /> Jurnal
                                    </button>
                                </div>
                            </div>
                            
                            <div style={{ height: 20 }} />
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
