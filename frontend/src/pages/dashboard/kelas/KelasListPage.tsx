import React, { useCallback, useEffect, useState } from 'react';
import { getErrorMessage } from '../../../utils/error';
import { useNavigate } from 'react-router-dom';
import { kelasService } from '../../../services/kelasService';
import { Modal } from '../../../components/ui/Modal';
import { useToast } from '../../../hooks/useToast';
import { ToastContainer } from '../../../components/ui/Toast';
import { useAuth } from '../../../contexts/AuthContext';
import { Search, Plus, MapPin, Users, Edit, ClipboardList, BookOpen, Landmark } from 'lucide-react';

export function KelasListPage() {
    const { user } = useAuth();
    const isAdmin = user?.role === 'admin';

    interface KelasListItem {
        id: number;
        nama_kelas: string;
        gedung?: string;
        keterangan?: string;
        jumlah_santri?: number;
        jumlah_guru?: number;
        jumlah_kitab?: number;
    }
    const [kelasList, setKelasList] = useState<KelasListItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingKelas, setEditingKelas] = useState<KelasListItem | null>(null);
    const [form, setForm] = useState({ nama_kelas: '', gedung: '', keterangan: '' });
    const [submitting, setSubmitting] = useState(false);
    const { toasts, addToast, removeToast } = useToast();
    const navigate = useNavigate();

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const res = await kelasService.getAll();
            setKelasList(res.data);
        } catch {
            addToast('error', 'Gagal memuat data kelas');
        } finally {
            setLoading(false);
        }
    }, [addToast]);

    useEffect(() => { fetchData(); }, [fetchData]);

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
        } catch (err: unknown) {
            addToast('error', getErrorMessage(err, 'Gagal menyimpan data'));
        } finally {
            setSubmitting(false);
        }
    };

    const handleEdit = (kelas: KelasListItem) => {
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
            'linear-gradient(135deg, #059669 0%, #10b981 100%)',
            'linear-gradient(135deg, #0d9488 0%, #14b8a6 100%)',
            'linear-gradient(135deg, #0284c7 0%, #38bdf8 100%)',
            'linear-gradient(135deg, #16a34a 0%, #4ade80 100%)',
        ];
        return gradients[index % gradients.length];
    };

    const getStatusColor = (jumlahSantri: number) => {
        if (jumlahSantri >= 30) return '#ef4444';
        if (jumlahSantri >= 20) return '#d97706';
        return '#059669';
    };

    return (
        <div className="page-content animate-fade-in" style={{ padding: '24px', background: 'var(--background)', minHeight: '100vh' }}>
            <ToastContainer toasts={toasts} removeToast={removeToast} />

            <div className="premium-header">
                <div className="premium-header-content">
                    <div className="premium-header-icon-box">
                        <Landmark size={28} />
                    </div>
                    <div className="premium-header-text">
                        <h1 className="premium-header-title">Daftar Kelas</h1>
                        <p className="premium-header-subtitle">Pantau dan kelola seluruh kegiatan belajar santri secara terpadu.</p>
                    </div>
                </div>
                {!loading && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                        <div className="premium-header-badge hide-mobile">
                            <div className="premium-header-dot" />
                            Total {kelasList.length} Kelas
                        </div>
                        {isAdmin && (
                            <button
                                className="btn btn-primary hide-mobile"
                                onClick={() => { setEditingKelas(null); setForm({ nama_kelas: '', gedung: '', keterangan: '' }); setIsModalOpen(true); }}
                                style={{ borderRadius: '14px', padding: '12px 24px', fontWeight: 700 }}
                            >
                                <Plus size={20} /> Tambah Kelas
                            </button>
                        )}
                    </div>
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

            <div style={listStyles.searchContainer}>
                <div style={listStyles.searchWrapper}>
                    <Search size={18} style={listStyles.searchIcon} />
                    <input
                        className="form-input"
                        placeholder="Cari kelas atau lokasi..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        style={listStyles.searchInput}
                    />
                </div>
            </div>

            <div className="auto-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))', gap: '20px' }}>
                {loading ? (
                    Array.from({ length: 6 }).map((_, i) => (
                        <div key={i} className="card" style={{ height: 160, borderRadius: '24px', animation: 'pulse 1.5s infinite', background: 'white' }} />
                    ))
                ) : filteredKelas.length === 0 ? (
                    <div className="card" style={listStyles.emptyState}>
                        <Users size={40} color="var(--text-muted)" />
                        <p style={{ marginTop: 16, fontWeight: 600 }}>Tidak ada data kelas ditemukan.</p>
                    </div>
                ) : (
                    filteredKelas.map((k, index) => (
                        <div
                            key={k.id}
                            className="card animate-fade-in"
                            style={listStyles.kelasCard}
                            onClick={() => navigate(`/dashboard/kelas/${k.id}`)}
                        >
                            <div style={{ ...listStyles.cardAccent, background: getGradientForCard(index) }} />
                            
                            <div style={listStyles.cardBody}>
                                <div style={listStyles.cardTop}>
                                    <div style={{ ...listStyles.cardIcon, background: `${getGradientForCard(index)}20`, color: 'var(--text-primary)' }}>
                                        {k.nama_kelas[0]}
                                    </div>
                                    <div style={{ flex: 1 }}>
                                        <h3 style={listStyles.cardTitle}>{k.nama_kelas}</h3>
                                        <div style={listStyles.cardLocation}>
                                            <MapPin size={12} /> {k.gedung || 'Lokasi Belum Diatur'}
                                        </div>
                                    </div>
                                    {isAdmin && (
                                        <button
                                            className="btn btn-ghost"
                                            style={listStyles.editButton}
                                            onClick={e => { e.stopPropagation(); handleEdit(k); }}
                                        >
                                            <Edit size={14} />
                                        </button>
                                    )}
                                </div>

                                <div style={listStyles.cardStats}>
                                    <div style={listStyles.statItem}>
                                        <Users size={16} color="var(--primary)" />
                                        <span style={listStyles.statValue}>{k.jumlah_santri || 0}</span>
                                        <span style={listStyles.statLabel}>Santri</span>
                                    </div>
                                    <div style={{
                                        ...listStyles.statusBadge,
                                        background: `${getStatusColor(k.jumlah_santri || 0)}15`,
                                        color: getStatusColor(k.jumlah_santri || 0)
                                    }}>
                                        <div style={{ ...listStyles.statusDot, background: getStatusColor(k.jumlah_santri || 0) }} />
                                        {(k.jumlah_santri || 0) >= 30 ? 'FULL' : 'OPEN'}
                                    </div>
                                </div>

                                <div style={listStyles.cardActions}>
                                    <button
                                        className="btn btn-sm"
                                        style={listStyles.actionBtnPrimary}
                                        onClick={(e) => { e.stopPropagation(); navigate(`/dashboard/absensi?kelas_id=${k.id}`); }}
                                    >
                                        <ClipboardList size={14} /> Absensi
                                    </button>
                                    <button
                                        className="btn btn-sm"
                                        style={listStyles.actionBtnGhost}
                                        onClick={(e) => { e.stopPropagation(); navigate(`/dashboard/jurnal?kelas_id=${k.id}&action=create`); }}
                                    >
                                        <BookOpen size={14} /> Jurnal
                                    </button>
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

const listStyles: Record<string, React.CSSProperties> = {
    header: {
        marginBottom: '32px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '20px 24px',
        background: 'rgba(255, 255, 255, 0.8)',
        backdropFilter: 'blur(20px)',
        borderRadius: '24px',
        border: '1px solid rgba(255, 255, 255, 0.5)',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.03)'
    },
    title: {
        fontSize: '24px',
        fontWeight: 900,
        letterSpacing: '-0.5px',
        color: 'var(--text-primary)',
        margin: 0
    },
    subtitle: {
        fontSize: '13px',
        color: 'var(--text-muted)',
        fontWeight: 500,
        margin: 0
    },
    addButton: {
        borderRadius: '14px',
        padding: '10px 20px',
        height: 'auto',
        background: 'linear-gradient(135deg, var(--primary) 0%, #059669 100%)',
        boxShadow: '0 8px 20px rgba(22, 163, 74, 0.2)',
        fontWeight: 700,
        fontSize: '14px',
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        color: 'white'
    },
    searchContainer: {
        maxWidth: '500px',
        marginBottom: '28px'
    },
    searchWrapper: {
        position: 'relative' as const,
        background: 'white',
        borderRadius: '16px',
        border: '1px solid var(--border-light)',
        boxShadow: '0 2px 10px rgba(0,0,0,0.02)',
        transition: 'all 0.3s ease'
    },
    searchIcon: {
        position: 'absolute' as const,
        left: '16px',
        top: '50%',
        transform: 'translateY(-50%)',
        color: 'var(--text-muted)'
    },
    searchInput: {
        padding: '14px 16px 14px 44px',
        borderRadius: '16px',
        border: 'none',
        background: 'transparent',
        fontSize: '14px',
        fontWeight: 500,
        width: '100%',
        outline: 'none'
    },
    kelasCard: {
        padding: 0,
        borderRadius: '24px',
        background: 'white',
        border: '1px solid var(--border-light)',
        boxShadow: '0 4px 20px rgba(0,0,0,0.02)',
        cursor: 'pointer',
        overflow: 'hidden' as const,
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        position: 'relative' as const,
        display: 'flex' as const,
        flexDirection: 'column' as const
    },
    cardAccent: {
        height: '6px',
        width: '100%'
    },
    cardBody: {
        padding: '24px',
        display: 'flex',
        flexDirection: 'column' as const,
        gap: '20px'
    },
    cardTop: {
        display: 'flex',
        alignItems: 'center',
        gap: '14px'
    },
    cardIcon: {
        width: '44px',
        height: '44px',
        borderRadius: '12px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontWeight: 800,
        fontSize: '20px'
    },
    cardTitle: {
        fontSize: '18px',
        fontWeight: 800,
        margin: 0,
        color: 'var(--text-primary)',
        letterSpacing: '-0.3px'
    },
    cardLocation: {
        fontSize: '12px',
        color: 'var(--text-muted)',
        display: 'flex',
        alignItems: 'center',
        gap: '4px',
        marginTop: '2px',
        fontWeight: 500
    },
    editButton: {
        width: '32px',
        height: '32px',
        padding: 0,
        borderRadius: '8px',
        background: '#f8fafc',
        color: 'var(--text-muted)'
    },
    cardStats: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '12px 16px',
        background: '#f8fafc',
        borderRadius: '16px',
        border: '1px solid #f1f5f9'
    },
    statItem: {
        display: 'flex',
        alignItems: 'center',
        gap: '8px'
    },
    statValue: {
        fontSize: '16px',
        fontWeight: 800,
        color: 'var(--text-primary)'
    },
    statLabel: {
        fontSize: '11px',
        fontWeight: 700,
        color: 'var(--text-muted)',
        textTransform: 'uppercase' as const
    },
    statusBadge: {
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        padding: '6px 12px',
        borderRadius: '100px',
        fontSize: '11px',
        fontWeight: 800
    },
    statusDot: {
        width: '6px',
        height: '6px',
        borderRadius: '50%'
    },
    cardActions: {
        display: 'flex',
        gap: '10px'
    },
    actionBtnPrimary: {
        flex: 1,
        borderRadius: '12px',
        padding: '10px',
        fontSize: '13px',
        fontWeight: 700,
        background: 'var(--primary)',
        color: 'white',
        boxShadow: '0 4px 12px rgba(22, 163, 74, 0.15)'
    },
    actionBtnGhost: {
        flex: 1,
        borderRadius: '12px',
        padding: '10px',
        fontSize: '13px',
        fontWeight: 700,
        background: '#f1f5f9',
        color: 'var(--text-primary)',
        border: '1px solid var(--border-light)'
    },
    emptyState: {
        gridColumn: '1 / -1',
        padding: '60px 20px',
        textAlign: 'center' as const,
        background: 'white',
        borderRadius: '24px'
    }
};
