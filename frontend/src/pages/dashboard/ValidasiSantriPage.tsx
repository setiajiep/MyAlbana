import { useEffect, useState } from 'react';
import { santriService } from '../../services/services';
import { Badge } from '../../components/ui/Badge';
import { useToast } from '../../hooks/useToast';
import { ToastContainer } from '../../components/ui/Toast';
import { Modal } from '../../components/ui/Modal';
import { LoadingSpinner, EmptyState } from '../../components/ui/LoadingSpinner';
import { CheckCircle, XCircle, UserCheck, Phone, MapPin, User } from 'lucide-react';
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

            <div className="page-header">
                <h1 className="page-title"><UserCheck size={24} />Validasi Santri</h1>
                <div style={{ padding: '6px 14px', background: 'var(--primary-light)', borderRadius: 20, fontSize: 13, fontWeight: 600, color: 'var(--primary)' }}>
                    {pendingList.length} menunggu validasi
                </div>
            </div>

            {loading ? (
                <LoadingSpinner />
            ) : pendingList.length === 0 ? (
                <div className="card" style={{ padding: 40 }}>
                    <EmptyState message="Tidak ada santri yang menunggu validasi" icon={<UserCheck size={48} style={{ opacity: 0.3 }} />} />
                </div>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: 20 }}>
                    {pendingList.map(s => (
                        <div key={s.id} className="card" style={{ padding: 24 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16 }}>
                                <div className="avatar" style={{ width: 48, height: 48, fontSize: 16 }}>
                                    {s.nama.split(' ').map(n => n[0]).slice(0, 2).join('')}
                                </div>
                                <div>
                                    <h3 style={{ fontSize: 16, fontWeight: 700 }}>{s.nama}</h3>
                                    <Badge variant="warning">Menunggu Validasi</Badge>
                                </div>
                            </div>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 20 }}>
                                {[
                                    { icon: <User size={13} />, label: 'Wali', value: s.wali },
                                    { icon: <MapPin size={13} />, label: 'Asal', value: `${s.desa}, ${s.daerah}` },
                                    { icon: <Phone size={13} />, label: 'WhatsApp', value: s.nomor_whatsapp },
                                ].map(({ icon, label, value }) => (
                                    <div key={label} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                                        <div style={{ color: 'var(--text-secondary)', marginTop: 1, flexShrink: 0 }}>{icon}</div>
                                        <div style={{ fontSize: 13 }}>
                                            <span style={{ color: 'var(--text-secondary)' }}>{label}: </span>
                                            <span style={{ fontWeight: 500 }}>{value}</span>
                                        </div>
                                    </div>
                                ))}
                                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
                                    Lahir: {new Date(s.tanggal_lahir).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                                </div>
                                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                                    Alamat: {s.alamat}
                                </div>
                            </div>

                            <div style={{ display: 'flex', gap: 10 }}>
                                <button
                                    className="btn btn-danger btn-sm"
                                    style={{ flex: 1 }}
                                    onClick={() => { setSelected(s); setAction('tolak'); }}
                                >
                                    <XCircle size={14} /> Tolak
                                </button>
                                <button
                                    className="btn btn-primary btn-sm"
                                    style={{ flex: 1 }}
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
                title={action === 'terima' ? '✅ Terima Santri' : '❌ Tolak Santri'}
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
                        >
                            {processing ? <span className="spinner" /> : action === 'terima' ? 'Terima' : 'Tolak'}
                        </button>
                    </>
                }
            >
                <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginBottom: 16 }}>
                    {action === 'terima'
                        ? `Terima ${selected?.nama} sebagai santri aktif?`
                        : `Tolak pendaftaran ${selected?.nama}?`
                    }
                </p>
                {action === 'terima' && (
                    <div className="form-group">
                        <label className="form-label">Kelompok (opsional)</label>
                        <input
                            className="form-input"
                            value={kelompok}
                            onChange={e => setKelompok(e.target.value)}
                            placeholder="A, B, C, ..."
                        />
                    </div>
                )}
            </Modal>
        </div>
    );
}
