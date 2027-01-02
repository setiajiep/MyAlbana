import React, { useCallback, useEffect, useState } from 'react';
import { getErrorMessage } from '../../../utils/error';
import { sesiService } from '../../../services/sesiService';
import { kalenderService, liburRutinService } from '../../../services/kalenderService';
import { Modal, ConfirmDialog } from '../../../components/ui/Modal';
import { useToast } from '../../../hooks/useToast';
import { ToastContainer } from '../../../components/ui/Toast';
import { Badge } from '../../../components/ui/Badge';
import { 
    Clock, Plus, Edit, Trash2, CheckCircle, XCircle, 
    Calendar, Save, List
} from 'lucide-react';

type ViewMode = 'sesi' | 'kalender' | 'libur_rutin';

export function SesiPage() {
    const [viewMode, setViewMode] = useState<ViewMode>('sesi');
    
    interface SesiRecord {
        id: number;
        nama_sesi: string;
        jam_mulai: string;
        jam_selesai: string;
        aktif: number;
        urutan?: number;
        jadwal_tipe?: string;
        jadwal_nilai?: string;
        absen_mulai?: string | null;
        absen_batas_tepat?: string | null;
    }
    interface KalenderRecord {
        id: number;
        tanggal: string;
        sesi_id?: number | null;
        nama_sesi?: string;
        status: string;
        keterangan?: string;
    }
    interface LiburRutinRecord {
        id: number;
        hari: number;
        minggu_ke: number;
        sesi_ids?: number[] | null;
        nama_sesi?: string;
        keterangan?: string;
    }

    // Data States
    const [sesiList, setSesiList] = useState<SesiRecord[]>([]);
    const [kalenderList, setKalenderList] = useState<KalenderRecord[]>([]);
    const [liburRutinList, setLiburRutinList] = useState<LiburRutinRecord[]>([]);
    const [loading, setLoading] = useState(true);
    
    // UI States
    const [isSesiModalOpen, setIsSesiModalOpen] = useState(false);
    const [isAgendaModalOpen, setIsAgendaModalOpen] = useState(false);
    const [isLiburRutinModalOpen, setIsLiburRutinModalOpen] = useState(false);
    
    const [editingSesi, setEditingSesi] = useState<SesiRecord | null>(null);
    const [deleteConfirm, setDeleteConfirm] = useState<SesiRecord | null>(null);
    const [submitting, setSubmitting] = useState(false);
    
    // Form States
    const [sesiForm, setSesiForm] = useState({ nama_sesi: '', jam_mulai: '', jam_selesai: '', aktif: 1, urutan: 0, jadwal_tipe: 'harian', jadwal_nilai: '', absen_mulai: '', absen_batas_tepat: '' });
    const [agendaForm, setAgendaForm] = useState({ tanggal: new Date().toISOString().split('T')[0], sesi_id: '', status: 'libur', keterangan: '' });
    const [liburRutinForm, setLiburRutinForm] = useState({ hari: 1, minggu_ke: 0, sesi_ids: [] as number[], keterangan: '' });
    
    const { toasts, addToast, removeToast } = useToast();

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const [sRes, kRes, lRes] = await Promise.all([
                sesiService.getAll(),
                kalenderService.getAll(),
                liburRutinService.getAll()
            ]);
            setSesiList(sRes.data || []);
            setKalenderList(kRes.data || []);
            setLiburRutinList(lRes.data || []);
        } catch {
            addToast('error', 'Gagal memuat data akademik');
        } finally {
            setLoading(false);
        }
    }, [addToast]);

    useEffect(() => { fetchData(); }, [fetchData]);

    // Handlers
    const handleSesiSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            if (editingSesi) {
                await sesiService.update(editingSesi.id, sesiForm);
                addToast('success', 'Sesi berhasil diperbarui');
            } else {
                await sesiService.create(sesiForm);
                addToast('success', 'Sesi baru berhasil dibuat');
            }
            setIsSesiModalOpen(false);
            fetchData();
        } catch (err: unknown) {
            addToast('error', getErrorMessage(err, 'Gagal menyimpan sesi'));
        } finally {
            setSubmitting(false);
        }
    };

    const handleSesiDelete = async () => {
        if (!deleteConfirm) return;
        try {
            await sesiService.delete(deleteConfirm.id);
            addToast('success', 'Sesi berhasil dihapus');
            setDeleteConfirm(null);
            fetchData();
        } catch (err: unknown) {
            addToast('error', getErrorMessage(err, 'Gagal menghapus sesi. Mungkin karena sudah digunakan.'));
        }
    };

    const handleAgendaSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            await kalenderService.create({
                tanggal: agendaForm.tanggal,
                status: agendaForm.status as 'aktif' | 'libur',
                keterangan: agendaForm.keterangan,
                sesi_id: agendaForm.sesi_id ? parseInt(agendaForm.sesi_id) : null
            });
            addToast('success', 'Agenda berhasil disimpan');
            setIsAgendaModalOpen(false);
            fetchData();
        } catch (err: unknown) {
            addToast('error', getErrorMessage(err, 'Gagal menyimpan agenda'));
        } finally {
            setSubmitting(false);
        }
    };

    const handleLiburRutinSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            // FIX: Ensure payload matches backend expectations
            const payload = {
                hari: Number(liburRutinForm.hari),
                minggu_ke: Number(liburRutinForm.minggu_ke),
                sesi_ids: liburRutinForm.sesi_ids.length > 0 ? liburRutinForm.sesi_ids : null,
                status: 'libur',
                keterangan: liburRutinForm.keterangan
            };
            
            await liburRutinService.create(payload);
            addToast('success', 'Libur rutin berhasil disimpan');
            setIsLiburRutinModalOpen(false);
            fetchData();
        } catch (err: unknown) {
            addToast('error', getErrorMessage(err, 'Gagal menyimpan libur rutin'));
        } finally {
            setSubmitting(false);
        }
    };

    const handleDeleteLiburRutin = async (id: number) => {
        if (!confirm('Hapus libur rutin ini?')) return;
        try {
            await liburRutinService.delete(id);
            addToast('success', 'Libur rutin dihapus');
            fetchData();
        } catch {
            addToast('error', 'Gagal menghapus libur rutin');
        }
    };

    const handleDeleteAgenda = async (id: number) => {
        if (!confirm('Hapus agenda ini?')) return;
        try {
            await kalenderService.delete(id);
            addToast('success', 'Agenda dihapus');
            fetchData();
        } catch {
            addToast('error', 'Gagal menghapus agenda');
        }
    };

    const openEditSesi = (sesi: SesiRecord) => {
        setEditingSesi(sesi);
        setSesiForm({
            nama_sesi: sesi.nama_sesi,
            jam_mulai: sesi.jam_mulai,
            jam_selesai: sesi.jam_selesai,
            aktif: sesi.aktif,
            urutan: sesi.urutan || 0,
            jadwal_tipe: sesi.jadwal_tipe || 'harian',
            jadwal_nilai: sesi.jadwal_nilai || '',
            absen_mulai: sesi.absen_mulai || '',
            absen_batas_tepat: sesi.absen_batas_tepat || ''
        });
        setIsSesiModalOpen(true);
    };

    const hariNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const mingguLabels = ['Setiap Minggu', 'Minggu ke-1', 'Minggu ke-2', 'Minggu ke-3', 'Minggu ke-4', 'Minggu ke-5'];

    return (
        <div className="page-content animate-fade-in">
            <ToastContainer toasts={toasts} removeToast={removeToast} />

            <div className="premium-header">
                <div className="premium-header-content">
                    <div className="premium-header-icon-box">
                        <Calendar size={28} />
                    </div>
                    <div className="premium-header-text">
                        <h1 className="premium-header-title">Sesi & Kalender Akademik</h1>
                        <p className="premium-header-subtitle">Manajemen waktu pengajaran, agenda kegiatan, dan hari libur santri.</p>
                    </div>
                </div>
                
                <div style={{ display: 'flex', gap: 10 }}>
                    {viewMode === 'sesi' && (
                        <button className="btn btn-primary" onClick={() => { setEditingSesi(null); setSesiForm({ nama_sesi: '', jam_mulai: '', jam_selesai: '', aktif: 1, urutan: sesiList.length + 1, jadwal_tipe: 'harian', jadwal_nilai: '', absen_mulai: '', absen_batas_tepat: '' }); setIsSesiModalOpen(true); }} style={{ borderRadius: '14px', padding: '12px 24px', fontWeight: 700 }}>
                            <Plus size={18} /> Tambah Sesi
                        </button>
                    )}
                    {viewMode === 'kalender' && (
                        <button className="btn btn-primary" onClick={() => setIsAgendaModalOpen(true)} style={{ borderRadius: '14px', padding: '12px 24px', fontWeight: 700 }}>
                            <Plus size={18} /> Atur Libur / Agenda
                        </button>
                    )}
                    {viewMode === 'libur_rutin' && (
                        <button className="btn btn-primary" onClick={() => { setLiburRutinForm({ hari: 1, minggu_ke: 0, sesi_ids: [], keterangan: '' }); setIsLiburRutinModalOpen(true); }} style={{ borderRadius: '14px', padding: '12px 24px', fontWeight: 700 }}>
                            <Plus size={18} /> Tambah Libur Rutin
                        </button>
                    )}
                </div>
            </div>

            {/* Tab Navigation */}
            <div className="card" style={{ padding: 6, marginBottom: 24, display: 'flex', gap: 4, background: '#f8fafc', borderRadius: 16 }}>
                <button 
                    onClick={() => setViewMode('sesi')}
                    style={{
                        flex: 1, padding: '10px 16px', borderRadius: 12, border: 'none', cursor: 'pointer',
                        background: viewMode === 'sesi' ? 'white' : 'transparent',
                        color: viewMode === 'sesi' ? 'var(--primary)' : 'var(--text-secondary)',
                        fontWeight: 700, fontSize: '14px',
                        boxShadow: viewMode === 'sesi' ? '0 4px 12px rgba(0,0,0,0.05)' : 'none',
                        transition: 'all 0.2s ease',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8
                    }}
                >
                    <Clock size={16} /> Sesi Kegiatan
                </button>
                <button 
                    onClick={() => setViewMode('kalender')}
                    style={{
                        flex: 1, padding: '10px 16px', borderRadius: 12, border: 'none', cursor: 'pointer',
                        background: viewMode === 'kalender' ? 'white' : 'transparent',
                        color: viewMode === 'kalender' ? 'var(--primary)' : 'var(--text-secondary)',
                        fontWeight: 700, fontSize: '14px',
                        boxShadow: viewMode === 'kalender' ? '0 4px 12px rgba(0,0,0,0.05)' : 'none',
                        transition: 'all 0.2s ease',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8
                    }}
                >
                    <Calendar size={16} /> Agenda Khusus
                </button>
                <button 
                    onClick={() => setViewMode('libur_rutin')}
                    style={{
                        flex: 1, padding: '10px 16px', borderRadius: 12, border: 'none', cursor: 'pointer',
                        background: viewMode === 'libur_rutin' ? 'white' : 'transparent',
                        color: viewMode === 'libur_rutin' ? 'var(--primary)' : 'var(--text-secondary)',
                        fontWeight: 700, fontSize: '14px',
                        boxShadow: viewMode === 'libur_rutin' ? '0 4px 12px rgba(0,0,0,0.05)' : 'none',
                        transition: 'all 0.2s ease',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8
                    }}
                >
                    <List size={16} /> Libur Rutin
                </button>
            </div>

            {/* Content Sections */}
            {viewMode === 'sesi' && (
                <div className="card animate-fade-in" style={{ padding: 0, overflow: 'hidden', borderRadius: 20 }}>
                    <div className="table-wrapper">
                        <table className="data-table">
                            <thead>
                                <tr style={{ background: '#f8fafc' }}>
                                    <th style={{ width: 80, textAlign: 'center' }}>Urutan</th>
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
                                        <tr key={i}><td colSpan={6}><div style={{ height: 48, background: '#f1f5f9', borderRadius: 8, margin: '8px 16px', animation: 'pulse 1.5s infinite' }} /></td></tr>
                                    ))
                                ) : sesiList.length === 0 ? (
                                    <tr><td colSpan={6} style={{ padding: 60, textAlign: 'center', color: 'var(--text-muted)' }}>Belum ada sesi dikonfigurasi.</td></tr>
                                ) : (
                                    sesiList.map((s, i) => (
                                        <tr key={s.id} onClick={() => openEditSesi(s)} style={{ cursor: 'pointer' }}>
                                            <td style={{ textAlign: 'center' }}>
                                                <Badge variant="neutral" style={{ minWidth: 28 }}>{s.urutan || i + 1}</Badge>
                                            </td>
                                            <td style={{ fontWeight: 800, color: 'var(--primary)' }}>
                                                <div>{s.nama_sesi}</div>
                                                {s.absen_mulai && s.absen_batas_tepat && (
                                                    <div style={{ fontSize: 11.5, fontWeight: 500, color: 'var(--text-secondary)', marginTop: 2 }}>
                                                        Absen tepat: {s.absen_mulai}–{s.absen_batas_tepat}
                                                    </div>
                                                )}
                                            </td>
                                            <td style={{ fontWeight: 600 }}>{s.jam_mulai}</td>
                                            <td style={{ fontWeight: 600 }}>{s.jam_selesai}</td>
                                            <td>
                                                {s.aktif ? (
                                                    <Badge variant="success" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                                                        <CheckCircle size={12} /> Aktif
                                                    </Badge>
                                                ) : (
                                                    <Badge variant="neutral" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                                                        <XCircle size={12} /> Nonaktif
                                                    </Badge>
                                                )}
                                            </td>
                                            <td>
                                                <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', paddingRight: 8 }}>
                                                    <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); openEditSesi(s); }}><Edit size={16} /></button>
                                                    <button className="btn btn-ghost btn-sm" style={{ color: 'var(--error)' }} onClick={(e) => { e.stopPropagation(); setDeleteConfirm(s); }}><Trash2 size={16} /></button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {viewMode === 'kalender' && (
                <div className="grid-2-cols animate-fade-in" style={{ gap: 20 }}>
                    {loading ? (
                        Array.from({ length: 4 }).map((_, i) => <div key={i} className="card" style={{ height: 120, animation: 'pulse 1.5s infinite' }} />)
                    ) : kalenderList.length === 0 ? (
                        <div className="card" style={{ gridColumn: 'span 2', padding: 60, textAlign: 'center' }}>
                            <Calendar size={48} color="var(--text-muted)" style={{ opacity: 0.2, marginBottom: 16 }} />
                            <p style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Belum ada agenda khusus yang diatur.</p>
                        </div>
                    ) : (
                        kalenderList.map((kl) => (
                            <div key={kl.id} className="card" style={{ 
                                display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 24px',
                                borderLeft: `5px solid ${kl.status === 'libur' ? '#ef4444' : '#10b981'}`,
                                borderRadius: 20
                            }}>
                                <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
                                    <div style={{ background: kl.status === 'libur' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(16, 185, 129, 0.1)', padding: 12, borderRadius: 14, color: kl.status === 'libur' ? '#ef4444' : '#10b981' }}>
                                        <Calendar size={24} />
                                    </div>
                                    <div>
                                        <div style={{ fontWeight: 800, fontSize: 16, marginBottom: 4 }}>
                                            {new Date(kl.tanggal).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                                        </div>
                                        <div style={{ display: 'flex', gap: 8, alignItems: 'center', color: 'var(--text-secondary)', fontSize: 13, fontWeight: 600 }}>
                                            <Badge variant={kl.status === 'libur' ? 'error' : 'success'} style={{ textTransform: 'uppercase' }}>{kl.status}</Badge>
                                            <span>•</span>
                                            <span>{kl.nama_sesi || 'Sepanjang Hari'}</span>
                                        </div>
                                        {kl.keterangan && <div style={{ marginTop: 8, fontSize: 13, color: 'var(--text-muted)', fontStyle: 'italic' }}>"{kl.keterangan}"</div>}
                                    </div>
                                </div>
                                <button className="btn btn-ghost btn-sm" style={{ color: 'var(--error)' }} onClick={() => handleDeleteAgenda(kl.id)}>
                                    <Trash2 size={18} />
                                </button>
                            </div>
                        ))
                    )}
                </div>
            )}

            {viewMode === 'libur_rutin' && (
                <div className="grid-2-cols animate-fade-in" style={{ gap: 20 }}>
                    {loading ? (
                        Array.from({ length: 4 }).map((_, i) => <div key={i} className="card" style={{ height: 100, animation: 'pulse 1.5s infinite' }} />)
                    ) : liburRutinList.length === 0 ? (
                        <div className="card" style={{ gridColumn: 'span 2', padding: 60, textAlign: 'center' }}>
                            <List size={48} color="var(--text-muted)" style={{ opacity: 0.2, marginBottom: 16 }} />
                            <p style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Belum ada libur rutin yang dikonfigurasi.</p>
                        </div>
                    ) : (
                        liburRutinList.map((lr) => (
                            <div key={lr.id} className="card" style={{ 
                                display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '18px 24px',
                                borderLeft: '5px solid var(--primary)', borderRadius: 20
                            }}>
                                <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
                                    <div style={{ background: 'var(--primary-glow)', padding: 12, borderRadius: 14, color: 'var(--primary)' }}>
                                        <Clock size={24} />
                                    </div>
                                    <div>
                                        <div style={{ fontWeight: 800, fontSize: 16, marginBottom: 4 }}>
                                            Setiap {hariNames[lr.hari]} {lr.minggu_ke > 0 ? `(${mingguLabels[lr.minggu_ke]})` : ''}
                                        </div>
                                        <div style={{ display: 'flex', gap: 8, alignItems: 'center', color: 'var(--text-secondary)', fontSize: 13, fontWeight: 600 }}>
                                            <Badge variant="info">LIUBUR RUTIN</Badge>
                                            <span>•</span>
                                            <span>{lr.nama_sesi || 'Full Day (Seharian)'}</span>
                                        </div>
                                        {lr.keterangan && <div style={{ marginTop: 6, fontSize: 12, color: 'var(--text-muted)' }}>Ket: {lr.keterangan}</div>}
                                    </div>
                                </div>
                                <button className="btn btn-ghost btn-sm" style={{ color: 'var(--error)' }} onClick={() => handleDeleteLiburRutin(lr.id)}>
                                    <Trash2 size={18} />
                                </button>
                            </div>
                        ))
                    )}
                </div>
            )}

            {/* MODALS */}
            
            {/* Modal Sesi */}
            <Modal
                isOpen={isSesiModalOpen}
                onClose={() => setIsSesiModalOpen(false)}
                title={editingSesi ? 'Edit Sesi Kegiatan' : 'Tambah Sesi Baru'}
                footer={
                    <>
                        <button className="btn btn-ghost" onClick={() => setIsSesiModalOpen(false)}>Batal</button>
                        <button className="btn btn-primary" onClick={handleSesiSubmit} disabled={submitting}>
                            <Save size={18} /> Simpan Sesi
                        </button>
                    </>
                }
            >
                <form onSubmit={handleSesiSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div className="form-group">
                        <label className="form-label">Nama Sesi</label>
                        <input required className="form-input" value={sesiForm.nama_sesi} onChange={e => setSesiForm(p => ({ ...p, nama_sesi: e.target.value }))} placeholder="Contoh: Fajar, Pagi, Malam..." />
                    </div>
                    <div className="grid-2-cols">
                        <div className="form-group">
                            <label className="form-label">Jam Mulai</label>
                            <input required type="time" className="form-input" value={sesiForm.jam_mulai} onChange={e => setSesiForm(p => ({ ...p, jam_mulai: e.target.value }))} />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Jam Selesai</label>
                            <input required type="time" className="form-input" value={sesiForm.jam_selesai} onChange={e => setSesiForm(p => ({ ...p, jam_selesai: e.target.value }))} />
                        </div>
                    </div>
                    <div className="grid-2-cols">
                        <div className="form-group">
                            <label className="form-label">Mulai absen RFID (opsional)</label>
                            <input type="time" className="form-input" value={sesiForm.absen_mulai} onChange={e => setSesiForm(p => ({ ...p, absen_mulai: e.target.value }))} />
                            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Kosong = 30 mnt sebelum jam mulai</span>
                        </div>
                        <div className="form-group">
                            <label className="form-label">Batas tepat waktu (opsional)</label>
                            <input type="time" className="form-input" value={sesiForm.absen_batas_tepat} onChange={e => setSesiForm(p => ({ ...p, absen_batas_tepat: e.target.value }))} />
                            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Lewat jam ini otomatis terlambat</span>
                        </div>
                    </div>
                    <div className="grid-2-cols">
                        <div className="form-group">
                            <label className="form-label">Urutan</label>
                            <input required type="number" className="form-input" value={sesiForm.urutan} onChange={e => setSesiForm(p => ({ ...p, urutan: parseInt(e.target.value) }))} />
                        </div>
                        <div className="form-group" style={{ display: 'flex', alignItems: 'flex-end', paddingBottom: 10 }}>
                            <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                                <input type="checkbox" checked={!!sesiForm.aktif} onChange={e => setSesiForm(p => ({ ...p, aktif: e.target.checked ? 1 : 0 }))} style={{ width: 18, height: 18 }} />
                                <span style={{ fontSize: 14, fontWeight: 700 }}>Sesi Aktif</span>
                            </label>
                        </div>
                    </div>
                    <div className="grid-2-cols">
                        <div className="form-group">
                            <label className="form-label">Pola Jadwal Sesi</label>
                            <select className="form-input" value={sesiForm.jadwal_tipe} onChange={e => setSesiForm(p => ({ ...p, jadwal_tipe: e.target.value, jadwal_nilai: '' }))}>
                                <option value="harian">Setiap Hari</option>
                                <option value="mingguan">Hari Tertentu (0=Min..6=Sab)</option>
                                <option value="tanggal">Tanggal Tetap per Bulan</option>
                                <option value="khusus">Tanggal Khusus (YYYY-MM-DD)</option>
                            </select>
                        </div>
                        {sesiForm.jadwal_tipe !== 'harian' && (
                            <div className="form-group">
                                <label className="form-label">Nilai Jadwal (pisah koma)</label>
                                <input
                                    className="form-input"
                                    value={sesiForm.jadwal_nilai}
                                    onChange={e => setSesiForm(p => ({ ...p, jadwal_nilai: e.target.value }))}
                                    placeholder={sesiForm.jadwal_tipe === 'mingguan' ? 'Contoh: 1,4' : sesiForm.jadwal_tipe === 'tanggal' ? 'Contoh: 25' : 'Contoh: 2026-12-25'}
                                />
                            </div>
                        )}
                    </div>
                </form>
            </Modal>

            {/* Modal Agenda / Libur Khusus */}
            <Modal
                isOpen={isAgendaModalOpen}
                onClose={() => setIsAgendaModalOpen(false)}
                title="Atur Agenda / Libur Mendadak"
                footer={
                    <>
                        <button className="btn btn-ghost" onClick={() => setIsAgendaModalOpen(false)}>Batal</button>
                        <button className="btn btn-primary" onClick={handleAgendaSubmit} disabled={submitting}>
                            <Save size={18} /> Simpan Agenda
                        </button>
                    </>
                }
            >
                <form onSubmit={handleAgendaSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div className="form-group">
                        <label className="form-label">Tanggal</label>
                        <input type="date" className="form-input" value={agendaForm.tanggal} onChange={e => setAgendaForm(f => ({ ...f, tanggal: e.target.value }))} required />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Sesi (Pilih Full Day jika libur total)</label>
                        <select className="form-input" value={agendaForm.sesi_id} onChange={e => setAgendaForm(f => ({ ...f, sesi_id: e.target.value }))}>
                            <option value="">Full Day (Libur Total)</option>
                            {sesiList.map(s => <option key={s.id} value={s.id}>{s.nama_sesi}</option>)}
                        </select>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Status</label>
                        <select className="form-input" value={agendaForm.status} onChange={e => setAgendaForm(f => ({ ...f, status: e.target.value as 'aktif' | 'libur' }))}>
                            <option value="libur">🛑 Libur / Off</option>
                            <option value="aktif">✅ Aktif / Masuk Luar Biasa</option>
                        </select>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Keterangan</label>
                        <input className="form-input" value={agendaForm.keterangan} onChange={e => setAgendaForm(f => ({ ...f, keterangan: e.target.value }))} placeholder="Alasan: Haul / Reuni / Libur Nasional" />
                    </div>
                </form>
            </Modal>

            {/* Modal Libur Rutin */}
            <Modal
                isOpen={isLiburRutinModalOpen}
                onClose={() => setIsLiburRutinModalOpen(false)}
                title="Atur Libur Rutin Mingguan"
                footer={
                    <>
                        <button className="btn btn-ghost" onClick={() => setIsLiburRutinModalOpen(false)}>Batal</button>
                        <button className="btn btn-primary" onClick={handleLiburRutinSubmit} disabled={submitting}>
                            <Save size={18} /> Simpan Libur Rutin
                        </button>
                    </>
                }
            >
                <form onSubmit={handleLiburRutinSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                    <div className="grid-2-cols">
                        <div className="form-group">
                            <label className="form-label">Hari</label>
                            <select className="form-input" value={liburRutinForm.hari} onChange={e => setLiburRutinForm(f => ({ ...f, hari: parseInt(e.target.value) }))}>
                                <option value={1}>Senin</option>
                                <option value={2}>Selasa</option>
                                <option value={3}>Rabu</option>
                                <option value={4}>Kamis</option>
                                <option value={5}>Jumat</option>
                                <option value={6}>Sabtu</option>
                                <option value={0}>Minggu</option>
                            </select>
                        </div>
                        <div className="form-group">
                            <label className="form-label">Minggu Ke</label>
                            <select className="form-input" value={liburRutinForm.minggu_ke} onChange={e => setLiburRutinForm(f => ({ ...f, minggu_ke: parseInt(e.target.value) }))}>
                                <option value={0}>Setiap Minggu</option>
                                {mingguLabels.slice(1).map((l, i) => <option key={i+1} value={i+1}>{l}</option>)}
                            </select>
                        </div>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Berlaku Pada Sesi:</label>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 10, padding: 16, background: '#f8fafc', borderRadius: 16, border: '1px solid var(--border-light)' }}>
                            <label style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer', fontSize: 14, fontWeight: 700 }}>
                                <input 
                                    type="checkbox" 
                                    checked={liburRutinForm.sesi_ids.length === 0} 
                                    onChange={() => setLiburRutinForm(f => ({ ...f, sesi_ids: [] }))} 
                                    style={{ width: 18, height: 18 }}
                                />
                                <span style={{ color: liburRutinForm.sesi_ids.length === 0 ? 'var(--primary)' : 'inherit' }}>
                                    Full Day (Libur Semua Sesi)
                                </span>
                            </label>
                            <div style={{ height: 1, background: 'var(--border-light)', margin: '4px 0' }} />
                            {sesiList.map(s => (
                                <label key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer', fontSize: 14, fontWeight: 600 }}>
                                    <input 
                                        type="checkbox" 
                                        checked={liburRutinForm.sesi_ids.includes(s.id)} 
                                        onChange={(e) => {
                                            const ids = e.target.checked 
                                                ? [...liburRutinForm.sesi_ids, s.id] 
                                                : liburRutinForm.sesi_ids.filter(id => id !== s.id);
                                            setLiburRutinForm(f => ({ ...f, sesi_ids: ids }));
                                        }} 
                                        style={{ width: 18, height: 18 }}
                                    />
                                    <span style={{ color: liburRutinForm.sesi_ids.includes(s.id) ? 'var(--primary)' : 'inherit' }}>
                                        Sesi {s.nama_sesi}
                                    </span>
                                </label>
                            ))}
                        </div>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Keterangan</label>
                        <input className="form-input" value={liburRutinForm.keterangan} onChange={e => setLiburRutinForm(f => ({ ...f, keterangan: e.target.value }))} placeholder="Contoh: Libur Rutin Syahriah" />
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                isOpen={!!deleteConfirm}
                title="Hapus Sesi"
                message={`Anda yakin ingin menghapus sesi ${deleteConfirm?.nama_sesi}? Tindakan ini tidak dapat dibatalkan.`}
                onConfirm={handleSesiDelete}
                onCancel={() => setDeleteConfirm(null)}
                confirmText="Hapus"
            />
        </div>
    );
}
