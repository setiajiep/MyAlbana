import { useEffect, useState } from 'react';
import { santriService } from '../../services/services';
import { useToast } from '../../hooks/useToast';
import { ToastContainer } from '../../components/ui/Toast';
import { Modal } from '../../components/ui/Modal';
import { LoadingSpinner, EmptyState } from '../../components/ui/LoadingSpinner';
import { CheckCircle, XCircle, UserCheck, Phone, MapPin, User, Mail } from 'lucide-react';
import type { Santri } from '../../types/models';

export function ValidasiSantriPage() {
    const [pendingList, setPendingList] = useState<Santri[]>([]);
    const [loading, setLoading] = useState(true);
    const [selected, setSelected] = useState<Santri | null>(null);
    const [action, setAction] = useState<'terima' | 'tolak' | null>(null);
    const [kelompok, setKelompok] = useState('');
    const [processing, setProcessing] = useState(false);
    const { toasts, addToast, removeToast } = useToast();

    const fetchPending = async () => {
        setLoading(true);
        try {
            const data = await santriService.getPending();
            setPendingList(data);
        } catch {
            addToast('error', 'Gagal memuat data');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchPending(); }, []);

    const handleAction = async () => {
        if (!selected || !action) return;
        setProcessing(true);
        try {
            await santriService.validate(selected.id, action, kelompok || undefined);
            addToast('success', action === 'terima' ? `${selected.nama} berhasil diterima` : `${selected.nama} ditolak`);
            setSelected(null);
            setAction(null);
            setKelompok('');
            fetchPending();
        } catch {
            addToast('error', 'Gagal memproses validasi');
        } finally {
            setProcessing(false);
        }
    };

    return (
        <div className="page-content">
            <ToastContainer toasts={toasts} removeToast={removeToast} />

            <div className="page-header" style={{ marginBottom: 40, display: 'flex', alignItems: 'center', gap: 20 }}>
                <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 8 }}>
                        <div style={{ background: 'var(--primary-glow)', padding: 12, borderRadius: 14, color: 'var(--primary)', display: 'flex', boxShadow: '0 4px 12px var(--primary-shadow)' }}>
                            <UserCheck size={24} />
                        </div>
                        <h1 className="page-title" style={{ fontSize: 28, fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
                            Validasi Santri Baru
                        </h1>
                    </div>
                    <p style={{ color: 'var(--text-secondary)', fontSize: 16, maxWidth: 600, lineHeight: 1.5 }}>
                        Tinjau dan proses pendaftaran calon santri baru.
                    </p>
                </div>
                <div style={{ padding: '8px 20px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 24, fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', boxShadow: 'var(--shadow-sm)', display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 8, height: 8, background: 'var(--warning)', borderRadius: '50%', boxShadow: '0 0 0 4px #fffbeb' }} />
                    {pendingList.length} Menunggu Validasi
                </div>
            </div>

            {loading ? (
                <div style={{ padding: '60px 0', display: 'flex', justifyContent: 'center' }}>
                    <LoadingSpinner />
                </div>
            ) : pendingList.length === 0 ? (
                <div className="card" style={{ padding: '60px 20px', textAlign: 'center', borderStyle: 'dashed', background: '#f8fafc' }}>
                    <EmptyState message="Tidak ada pendaftar santri baru saat ini." icon={<UserCheck size={48} style={{ opacity: 0.2, color: 'var(--text-secondary)' }} />} />
                </div>
            ) : (
                <div className="auto-grid" style={{ gap: 24 }}>
                    {pendingList.map(s => (
                        <div key={s.id} className="card" style={{ padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                            <div style={{ height: 4, background: 'var(--warning)' }} />
                            <div style={{ padding: '24px' }}>
                                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16, marginBottom: 20 }}>
                                    <div style={{
                                        width: 52, height: 52, borderRadius: 16,
                                        background: 'linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%)',
                                        color: 'var(--text-primary)', fontWeight: 700, fontSize: 18,
                                        display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                                        border: '1px solid var(--border-light)'
                                    }}>
                                        {s.nama.split(' ').map(n => n[0]).slice(0, 2).join('')}
                                    </div>
                                    <div style={{ flex: 1 }}>
                                        <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4, lineHeight: 1.3 }}>{s.nama}</h3>
                                        {s.email && (
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-secondary)', fontSize: 12 }}>
                                                <Mail size={12} /> {s.email}
                                            </div>
                                        )}
                                        <span style={{
                                            display: 'inline-block', marginTop: 8, padding: '2px 8px', borderRadius: 12,
                                            background: '#fffbeb', color: '#d97706', fontSize: 11, fontWeight: 600, border: '1px solid #fde68a'
                                        }}>
                                            Pending
                                        </span>
                                    </div>
                                </div>

                                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '16px', background: '#f8fafc', borderRadius: 12, marginBottom: 24, border: '1px solid var(--border-light)' }}>
                                    {[
                                        { icon: <User size={14} />, label: 'Wali Santri', value: s.wali },
                                        { icon: <Phone size={14} />, label: 'WhatsApp', value: s.nomor_whatsapp },
                                        { icon: <MapPin size={14} />, label: 'Asal Daerah', value: `${s.desa}, ${s.daerah}` },
                                    ].map(({ icon, label, value }) => (
                                        <div key={label} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                                            <div style={{ color: 'var(--text-muted)', marginTop: 2, flexShrink: 0 }}>{icon}</div>
                                            <div style={{ fontSize: 13, lineHeight: 1.4 }}>
                                                <div style={{ color: 'var(--text-muted)', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</div>
                                                <div style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{value}</div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: 24 }}>
                                    <strong>TTL:</strong> {new Date(s.tanggal_lahir).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}<br />
                                    <strong>Alamat:</strong> {s.alamat}
                                </div>
                            </div>
                            <div style={{ marginTop: 'auto', padding: '16px 24px', background: 'var(--surface)', borderTop: '1px solid var(--border)', display: 'flex', gap: 12 }}>
                                <button
                                    className="btn"
                                    style={{ flex: 1, background: 'white', border: '1px solid var(--error)', color: 'var(--error)' }}
                                    onClick={() => { setSelected(s); setAction('tolak'); }}
                                >
                                    <XCircle size={14} /> Tolak
                                </button>
                                <button
                                    className="btn btn-primary"
                                    style={{ flex: 1, boxShadow: '0 4px 12px rgba(59, 130, 246, 0.25)' }}
                                    onClick={() => { setSelected(s); setAction('terima'); }}
                                >
                                    <CheckCircle size={14} /> Terima
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Confirm Modal */}
            <Modal
                isOpen={!!(selected && action)}
                onClose={() => { setSelected(null); setAction(null); setKelompok(''); }}
                title={action === 'terima' ? 'Terima Pendaftaran Santri' : 'Tolak Pendaftaran Santri'}
                size="sm"
                footer={
                    <>
                        <button className="btn btn-ghost btn-md" onClick={() => { setSelected(null); setAction(null); setKelompok(''); }}>
                            Batal
                        </button>
                        <button
                            className={`btn btn-${action === 'terima' ? 'primary' : 'danger'} btn-md`}
                            onClick={handleAction}
                            disabled={processing}
                            style={action === 'terima' ? { boxShadow: '0 4px 12px rgba(59, 130, 246, 0.25)' } : {}}
                        >
                            {processing ? <span className="spinner" /> : action === 'terima' ? 'Konfirmasi Terima' : 'Konfirmasi Tolak'}
                        </button>
                    </>
                }
            >
                <div style={{ padding: '0 4px' }}>
                    <div style={{
                        padding: 16, borderRadius: 12, marginBottom: 20,
                        background: action === 'terima' ? '#f0fdf4' : '#fef2f2',
                        border: `1px solid ${action === 'terima' ? '#bbf7d0' : '#fecaca'}`,
                        color: action === 'terima' ? '#166534' : '#991b1b',
                        display: 'flex', gap: 12, alignItems: 'flex-start'
                    }}>
                        <div style={{ marginTop: 2 }}>
                            {action === 'terima' ? <CheckCircle size={18} /> : <XCircle size={18} />}
                        </div>
                        <div style={{ fontSize: 14 }}>
                            Anda akan <strong style={{ fontWeight: 700 }}>{action}</strong> pendaftaran dari <strong>{selected?.nama}</strong>.
                            {action === 'terima' ? ' Santri akan resmi terdaftar dan mendapat akses.' : ' Pendaftar akan ditolak permanen.'}
                        </div>
                    </div>

                    {action === 'terima' && (
                        <div className="form-group" style={{ marginBottom: 8 }}>
                            <label className="form-label" style={{ fontWeight: 600 }}>Tentukan Kelompok (Opsional)</label>
                            <input
                                className="form-input"
                                value={kelompok}
                                onChange={e => setKelompok(e.target.value)}
                                placeholder="Contoh: A, B, Ula, Wustho..."
                                style={{ background: '#f8fafc', border: '1px solid var(--border)' }}
                            />
                            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>
                                Kelompok dapat diubah di menu Daftar Santri nantinya.
                            </div>
                        </div>
                    )}
                </div>
            </Modal>
        </div>
    );
}
