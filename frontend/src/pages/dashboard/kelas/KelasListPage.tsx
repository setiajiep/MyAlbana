import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { kelasService } from '../../../services/kelasService';
import { Modal } from '../../../components/ui/Modal';
import { useToast } from '../../../hooks/useToast';
import { ToastContainer } from '../../../components/ui/Toast';
import { useAuth } from '../../../contexts/AuthContext';
import { Search, Plus, MapPin, Users, ChevronRight, Edit, ClipboardList, BookOpen, Sparkles } from 'lucide-react';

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
                            className="card premium-list-item"
                            style={{
                                padding: 0,
                                borderRadius: '28px',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: 0,
                                border: '1px solid rgba(226, 232, 240, 0.6)',
                                boxShadow: '0 8px 30px rgba(0,0,0,0.06), 0 2px 8px rgba(0,0,0,0.02)',
                                background: 'white',
                                overflow: 'hidden',
                                transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                                position: 'relative'
                            }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.transform = 'translateY(-8px) scale(1.01)';
                                e.currentTarget.style.boxShadow = '0 20px 40px rgba(0,0,0,0.1), 0 4px 12px rgba(0,0,0,0.04)';
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.transform = 'translateY(0) scale(1)';
                                e.currentTarget.style.boxShadow = '0 8px 30px rgba(0,0,0,0.06), 0 2px 8px rgba(0,0,0,0.02)';
                            }}
                            onClick={() => navigate(`/dashboard/kelas/${k.id}`)}
                        >
                            {/* Gradient Header Section */}
                            <div style={{
                                background: getGradientForCard(index),
                                padding: '24px 24px 20px',
                                position: 'relative',
                                overflow: 'hidden'
                            }}>
                                {/* Decorative Circles */}
                                <div style={{
                                    position: 'absolute',
                                    top: -30,
                                    right: -30,
                                    width: 100,
                                    height: 100,
                                    borderRadius: '50%',
                                    background: 'rgba(255,255,255,0.1)',
                                    zIndex: 1
                                }} />
                                <div style={{
                                    position: 'absolute',
                                    bottom: -20,
                                    left: -20,
                                    width: 60,
                                    height: 60,
                                    borderRadius: '50%',
                                    background: 'rgba(255,255,255,0.08)',
                                    zIndex: 1
                                }} />
                                
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', position: 'relative', zIndex: 2 }}>
                                    <div style={{ display: 'flex', gap: 18, alignItems: 'center' }}>
                                        <div style={{
                                            width: 60, 
                                            height: 60, 
                                            borderRadius: '20px',
                                            background: 'rgba(255, 255, 255, 0.25)',
                                            backdropFilter: 'blur(10px)',
                                            display: 'flex', 
                                            alignItems: 'center', 
                                            justifyContent: 'center',
                                            color: 'white', 
                                            fontWeight: 900, 
                                            fontSize: 26,
                                            boxShadow: '0 8px 20px rgba(0,0,0,0.1)',
                                            border: '1px solid rgba(255,255,255,0.3)'
                                        }}>
                                            {k.nama_kelas[0]}
                                        </div>
                                        <div>
                                            <h3 style={{ fontSize: 20, fontWeight: 800, color: 'white', marginBottom: 6, textShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                                                {k.nama_kelas}
                                            </h3>
                                            <div style={{ 
                                                display: 'flex', 
                                                alignItems: 'center', 
                                                gap: 8, 
                                                color: 'rgba(255,255,255,0.9)', 
                                                fontSize: 13,
                                                fontWeight: 500
                                            }}>
                                                <MapPin size={14} style={{ color: 'white' }} /> 
                                                {k.gedung || 'Lokasi belum diatur'}
                                            </div>
                                        </div>
                                    </div>
                                    {isAdmin && (
                                        <button
                                            className="btn btn-ghost"
                                            style={{
                                                width: 40, 
                                                height: 40, 
                                                padding: 0, 
                                                borderRadius: '12px',
                                                background: 'rgba(255, 255, 255, 0.2)',
                                                backdropFilter: 'blur(10px)',
                                                color: 'white',
                                                border: '1px solid rgba(255,255,255,0.2)',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center'
                                            }}
                                            onClick={e => { e.stopPropagation(); handleEdit(k); }}
                                        >
                                            <Edit size={18} />
                                        </button>
                                    )}
                                </div>
                            </div>

                            {/* Content Section */}
                            <div style={{
                                padding: '20px 24px',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: 16,
                                flex: 1
                            }}>
                                {/* Stats Row */}
                                <div style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center'
                                }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                                        <div style={{ 
                                            width: 44, 
                                            height: 44, 
                                            borderRadius: '14px', 
                                            background: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)',
                                            display: 'flex', 
                                            alignItems: 'center', 
                                            justifyContent: 'center', 
                                            boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
                                            border: '1px solid rgba(226, 232, 240, 0.8)'
                                        }}>
                                            <Users size={20} style={{ color: 'var(--primary)' }} />
                                        </div>
                                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                                            <span style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1 }}>
                                                {k.jumlah_santri || 0}
                                            </span>
                                            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                                Santri Aktif
                                            </span>
                                        </div>
                                    </div>
                                    
                                    {/* Status Indicator */}
                                    <div style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 8,
                                        padding: '8px 14px',
                                        borderRadius: '12px',
                                        background: `${getStatusColor(k.jumlah_santri || 0)}20`,
                                        border: `1px solid ${getStatusColor(k.jumlah_santri || 0)}40`
                                    }}>
                                        <div style={{
                                            width: 8,
                                            height: 8,
                                            borderRadius: '50%',
                                            background: getStatusColor(k.jumlah_santri || 0),
                                            boxShadow: `0 0 12px ${getStatusColor(k.jumlah_santri || 0)}`
                                        }} />
                                        <span style={{ 
                                            fontSize: 12, 
                                            fontWeight: 700, 
                                            color: getStatusColor(k.jumlah_santri || 0),
                                            textTransform: 'uppercase'
                                        }}>
                                            {k.jumlah_santri >= 30 ? 'Penuh' : k.jumlah_santri >= 20 ? 'Cukup' : 'Tersedia'}
                                        </span>
                                    </div>
                                </div>

                                {/* Mini Progress Bar */}
                                <div style={{
                                    background: 'linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%)',
                                    borderRadius: '14px',
                                    padding: '14px 16px',
                                    border: '1px solid rgba(226, 232, 240, 0.6)'
                                }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                                        <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)' }}>Kapasitas Terisi</span>
                                        <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--primary)' }}>
                                            {Math.min(((k.jumlah_santri || 0) / 40) * 100, 100).toFixed(0)}%
                                        </span>
                                    </div>
                                    <div style={{
                                        height: 8,
                                        borderRadius: 4,
                                        background: 'linear-gradient(90deg, #e2e8f0 0%, #cbd5e1 100%)',
                                        overflow: 'hidden'
                                    }}>
                                        <div style={{
                                            width: `${Math.min(((k.jumlah_santri || 0) / 40) * 100, 100)}%`,
                                            height: '100%',
                                            borderRadius: 4,
                                            background: 'linear-gradient(90deg, var(--primary) 0%, #34d399 100%)',
                                            transition: 'width 0.6s cubic-bezier(0.4, 0, 0.2, 1)',
                                            boxShadow: '0 0 10px rgba(22, 163, 74, 0.4)'
                                        }} />
                                    </div>
                                </div>

                                {/* Quick Actions - Glassmorphism */}
                                <div style={{
                                    display: 'flex',
                                    gap: 12,
                                    paddingTop: 8,
                                    borderTop: '1px solid rgba(226, 232, 240, 0.4)'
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
                                            gap: 10,
                                            padding: '14px 16px',
                                            borderRadius: '14px',
                                            background: 'linear-gradient(135deg, rgba(22, 163, 74, 0.08) 0%, rgba(22, 163, 74, 0.12) 100%)',
                                            border: '1px solid rgba(22, 163, 74, 0.2)',
                                            color: 'var(--primary)',
                                            fontWeight: 700,
                                            fontSize: 13,
                                            cursor: 'pointer',
                                            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                                            letterSpacing: '0.3px'
                                        }}
                                        onMouseEnter={(e) => {
                                            e.currentTarget.style.background = 'linear-gradient(135deg, rgba(22, 163, 74, 0.15) 0%, rgba(22, 163, 74, 0.2) 100%)';
                                            e.currentTarget.style.transform = 'translateY(-2px)';
                                            e.currentTarget.style.boxShadow = '0 8px 20px rgba(22, 163, 74, 0.2)';
                                        }}
                                        onMouseLeave={(e) => {
                                            e.currentTarget.style.background = 'linear-gradient(135deg, rgba(22, 163, 74, 0.08) 0%, rgba(22, 163, 74, 0.12) 100%)';
                                            e.currentTarget.style.transform = 'translateY(0)';
                                            e.currentTarget.style.boxShadow = 'none';
                                        }}
                                    >
                                        <ClipboardList size={18} strokeWidth={2.5} />
                                        Absensi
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
                                            gap: 10,
                                            padding: '14px 16px',
                                            borderRadius: '14px',
                                            background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.08) 0%, rgba(139, 92, 246, 0.12) 100%)',
                                            border: '1px solid rgba(99, 102, 241, 0.2)',
                                            color: '#6366f1',
                                            fontWeight: 700,
                                            fontSize: 13,
                                            cursor: 'pointer',
                                            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                                            letterSpacing: '0.3px'
                                        }}
                                        onMouseEnter={(e) => {
                                            e.currentTarget.style.background = 'linear-gradient(135deg, rgba(99, 102, 241, 0.15) 0%, rgba(139, 92, 246, 0.2) 100%)';
                                            e.currentTarget.style.transform = 'translateY(-2px)';
                                            e.currentTarget.style.boxShadow = '0 8px 20px rgba(99, 102, 241, 0.2)';
                                        }}
                                        onMouseLeave={(e) => {
                                            e.currentTarget.style.background = 'linear-gradient(135deg, rgba(99, 102, 241, 0.08) 0%, rgba(139, 92, 246, 0.12) 100%)';
                                            e.currentTarget.style.transform = 'translateY(0)';
                                            e.currentTarget.style.boxShadow = 'none';
                                        }}
                                    >
                                        <BookOpen size={18} strokeWidth={2.5} />
                                        Jurnal
                                    </button>
                                </div>

                                {/* Footer - View Detail */}
                                <div style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: 6,
                                    color: 'var(--text-secondary)',
                                    fontSize: 13,
                                    fontWeight: 600,
                                    paddingTop: 4
                                }}>
                                    Lihat Detail Kelas
                                    <ChevronRight size={16} style={{ transition: 'transform 0.3s ease' }} />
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
