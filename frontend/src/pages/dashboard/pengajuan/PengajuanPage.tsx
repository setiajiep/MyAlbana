import React, { useEffect, useState, useCallback } from 'react';
import { getErrorMessage } from '../../../utils/error';
import { pengajuanService } from '../../../services/pengajuanService';
import { useToast } from '../../../hooks/useToast';
import { ToastContainer } from '../../../components/ui/Toast';
import { FileText, CheckCircle, XCircle, Clock, UserCheck } from 'lucide-react';

export function PengajuanPage() {
    interface PengajuanItem {
        id: number;
        status: string;
        alasan?: string;
        nama?: string;
        tahun_lulus?: number | string;
        created_at?: string;
        [key: string]: unknown;
    }
    const [pengajuanList, setPengajuanList] = useState<PengajuanItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState<number | null>(null);
    const { toasts, addToast, removeToast } = useToast();
    const userJson = localStorage.getItem('myalbana_user');
    const user = userJson ? JSON.parse(userJson) : null;
    const [alumniAlasan, setAlumniAlasan] = useState('');

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const res = await pengajuanService.getAll();
            setPengajuanList(res.data);
        } catch {
            addToast('error', 'Gagal memuat data pengajuan');
        } finally {
            setLoading(false);
        }
    }, [addToast]);

    useEffect(() => { fetchData(); }, [fetchData]);

    const handleProcess = async (id: number, status: 'diterima' | 'ditolak') => {
        setSubmitting(id);
        try {
            await pengajuanService.update(id, status);
            addToast('success', `Pengajuan berhasil ${status}`);
            fetchData();
        } catch {
            addToast('error', 'Gagal memproses pengajuan');
        } finally {
            setSubmitting(null);
        }
    };

    const handleAlumniSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            await pengajuanService.create({ alasan: alumniAlasan });
            addToast('success', 'Pengajuan kembali menjadi santri berhasil dikirim');
            setAlumniAlasan('');
            fetchData();
        } catch (err: unknown) {
            addToast('error', getErrorMessage(err, 'Gagal mengirim pengajuan'));
        } finally {
            setLoading(false);
        }
    };

    if (user?.role === 'santri') {
        const hasPending = pengajuanList.some(p => p.status === 'pending');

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
                                Ajukan Menjadi Santri Lagi
                            </h1>
                        </div>
                        <p style={{ color: 'var(--text-secondary)', fontSize: 16, maxWidth: 600, lineHeight: 1.5 }}>
                            Formulir permohonan untuk kembali aktif mengikuti pengajian di pesantren.
                        </p>
                    </div>
                </div>

                <div className="grid-2-cols" style={{ gap: 32 }}>
                    <div className="card" style={{ padding: 32 }}>
                        <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 20 }}>Formulir Pengajuan</h2>
                        <form onSubmit={handleAlumniSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                            <div className="form-group">
                                <label className="form-label">Alasan Ingin Kembali</label>
                                <textarea
                                    className="form-input"
                                    required
                                    rows={5}
                                    value={alumniAlasan}
                                    onChange={e => setAlumniAlasan(e.target.value)}
                                    placeholder="Ceritakan alasan dan komitmen Anda jika diterima kembali..."
                                    disabled={hasPending || loading}
                                />
                            </div>
                            <button className="btn btn-primary" type="submit" disabled={hasPending || loading || !alumniAlasan}>
                                {loading ? 'Mengirim...' : 'Kirim Pengajuan'}
                            </button>
                            {hasPending && (
                                <p style={{ color: 'var(--warning)', fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                                    <Clock size={14} /> Anda memiliki pengajuan yang sedang diproses.
                                </p>
                            )}
                        </form>
                    </div>

                    <div className="card" style={{ padding: 32 }}>
                        <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 20 }}>Riwayat Pengajuan</h2>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                            {pengajuanList.length === 0 ? (
                                <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 20 }}>Belum ada riwayat pengajuan.</p>
                            ) : (
                                pengajuanList.map(p => (
                                    <div key={p.id} style={{ padding: 20, borderRadius: 12, border: '1px solid var(--border-light)', background: '#f8fafc' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                                            <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{p.created_at ? new Date(p.created_at).toLocaleDateString('id-ID') : '-'}</span>
                                            <span style={{
                                                fontSize: 11, fontWeight: 700, padding: '4px 10px', borderRadius: 20,
                                                background: p.status === 'pending' ? '#fef3c7' : p.status === 'diterima' ? '#d1fae5' : '#fee2e2',
                                                color: p.status === 'pending' ? '#92400e' : p.status === 'diterima' ? '#065f46' : '#991b1b',
                                                textTransform: 'uppercase'
                                            }}>{p.status}</span>
                                        </div>
                                        <p style={{ fontSize: 14, color: 'var(--text-primary)', fontStyle: 'italic' }}>"{p.alasan}"</p>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // Admin view
    return (
        <div className="page-content">
            <ToastContainer toasts={toasts} removeToast={removeToast} />
            <div className="page-header" style={{ marginBottom: 40, display: 'flex', alignItems: 'center', gap: 20 }}>
                <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 8 }}>
                        <div style={{ background: 'var(--primary-glow)', padding: 12, borderRadius: 14, color: 'var(--primary)', display: 'flex', boxShadow: '0 4px 12px var(--primary-shadow)' }}>
                            <FileText size={24} />
                        </div>
                        <h1 className="page-title" style={{ fontSize: 28, fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
                            Persetujuan Santri Kembali
                        </h1>
                    </div>
                    <p style={{ color: 'var(--text-secondary)', fontSize: 16, maxWidth: 600, lineHeight: 1.5 }}>
                        Review dan setujui alumni yang mengajukan untuk aktif kembali sebagai santri.
                    </p>
                </div>
            </div>

            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <div className="table-wrapper">
                    <table className="data-table mobile-cards">
                        <thead>
                            <tr style={{ background: '#f8fafc' }}>
                                <th style={{ width: 60, textAlign: 'center' }}>No</th>
                                <th>Alumni</th>
                                <th>Alasan Pengajuan</th>
                                <th>Status</th>
                                <th style={{ textAlign: 'right', paddingRight: 24 }}>Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr><td colSpan={5} data-label="Status" style={{ textAlign: 'center', padding: 40 }}>Memuat data...</td></tr>
                            ) : pengajuanList.length === 0 ? (
                                <tr><td colSpan={5} data-label="Status" style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Tidak ada data pengajuan pending.</td></tr>
                            ) : (
                                pengajuanList.map((p, i) => (
                                    <tr key={p.id}>
                                        <td data-label="No" style={{ textAlign: 'center' }}>{i + 1}</td>
                                        <td data-label="Alumni">
                                            <div style={{ fontWeight: 700 }}>{p.nama}</div>
                                            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Lulusan Tahun {p.tahun_lulus}</div>
                                        </td>
                                        <td data-label="Alasan Pengajuan">
                                            <p style={{ maxWidth: 400, fontSize: 13, lineHeight: '1.5', textAlign: 'left' }}>{p.alasan}</p>
                                            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4, textAlign: 'left' }}>Diajukan: {p.created_at ? new Date(p.created_at).toLocaleString('id-ID') : '-'}</div>
                                        </td>
                                        <td data-label="Status">
                                            <span style={{
                                                fontSize: 11, fontWeight: 700, padding: '4px 10px', borderRadius: 20,
                                                background: p.status === 'pending' ? '#fef3c7' : p.status === 'diterima' ? '#d1fae5' : '#fee2e2',
                                                color: p.status === 'pending' ? '#92400e' : p.status === 'diterima' ? '#065f46' : '#991b1b',
                                                textTransform: 'uppercase'
                                            }}>{p.status}</span>
                                        </td>
                                        <td data-label="Aksi">
                                            {p.status === 'pending' ? (
                                                <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', paddingRight: 8 }}>
                                                    <button
                                                        className="btn btn-ghost btn-sm"
                                                        style={{ color: '#059669', background: '#ecfdf5' }}
                                                        onClick={() => handleProcess(p.id, 'diterima')}
                                                        disabled={!!submitting}
                                                    >
                                                        <CheckCircle size={14} /> Terima
                                                    </button>
                                                    <button
                                                        className="btn btn-ghost btn-sm"
                                                        style={{ color: 'var(--error)', background: '#fef2f2' }}
                                                        onClick={() => handleProcess(p.id, 'ditolak')}
                                                        disabled={!!submitting}
                                                    >
                                                        <XCircle size={14} /> Tolak
                                                    </button>
                                                </div>
                                            ) : (
                                                <div style={{ textAlign: 'right', paddingRight: 24, fontSize: 12, color: 'var(--text-muted)' }}>
                                                    Selesai diproses
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

        </div>
    );
}
