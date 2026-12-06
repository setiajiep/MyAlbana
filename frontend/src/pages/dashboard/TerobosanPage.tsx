import { useEffect, useState, type FormEvent } from 'react';
import { BookMarked, Plus, Trash2, Save, Search, MessageCircle } from 'lucide-react';
import { kelasService } from '../../services/kelasService';
import { guruService } from '../../services/services';
import { sesiService } from '../../services/sesiService';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../hooks/useToast';
import { ToastContainer } from '../../components/ui/Toast';
import { Modal } from '../../components/ui/Modal';
import { Badge } from '../../components/ui/Badge';
import { LoadingSpinner, EmptyState } from '../../components/ui/LoadingSpinner';

const DEFAULT_KELAS_ID = 1;

export function TerobosanPage() {
    const { user } = useAuth();
    const { toasts, addToast, removeToast } = useToast();
    const canEdit = user?.role === 'admin' || user?.role === 'guru';

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [list, setList] = useState<any[]>([]);
    const [periodes, setPeriodes] = useState<any[]>([]);
    const [selectedPeriodeId, setSelectedPeriodeId] = useState<string>('');
    const [sesiList, setSesiList] = useState<any[]>([]);
    const [guruList, setGuruList] = useState<any[]>([]);
    const [search, setSearch] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [form, setForm] = useState({
        tanggal: new Date().toISOString().split('T')[0],
        sesi_id: 0,
        guru_id: 0,
        jilid: '1',
        hadits_dari: '',
        hadits_sampai: '',
        keterangan: ''
    });

    const loadData = async (periodeOverride?: string) => {
        setLoading(true);
        const paramPeriode = periodeOverride !== undefined ? periodeOverride : selectedPeriodeId;
        try {
            const [pRes, sRes, gRes] = await Promise.all([
                kelasService.getProgress(DEFAULT_KELAS_ID, paramPeriode ? { periode_id: paramPeriode } : undefined).catch(() => ({ data: {} })),
                sesiService.getAll().catch(() => ({ data: [] })),
                guruService.getAll().catch(() => ({ data: [] }))
            ]);

            const loadedPeriodes = pRes?.data?.periodes || [];
            setPeriodes(loadedPeriodes);
            const resolvedPid = paramPeriode || (pRes?.data?.active_periode?.id ? String(pRes.data.active_periode.id) : '');
            if (!paramPeriode && resolvedPid) {
                setSelectedPeriodeId(resolvedPid);
            }

            const activeSesi = (sRes?.data || []).filter((s: any) => s.aktif);
            setSesiList(activeSesi);
            setGuruList(gRes?.data || []);

            const tbRes = await kelasService.getTerobosan(
                DEFAULT_KELAS_ID,
                resolvedPid ? { periode_id: resolvedPid } : undefined
            ).catch(() => ({ data: [] }));
            setList(tbRes?.data || []);

            setForm(f => ({
                ...f,
                sesi_id: f.sesi_id || activeSesi[0]?.id || 0,
                guru_id: f.guru_id || gRes?.data?.[0]?.id || 0
            }));
        } catch {
            addToast('error', 'Gagal memuat lembar terobosan');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { loadData(); }, []);

    const buildWaUrl = (item: {
        guru_whatsapp?: string | null;
        nama_guru?: string;
        tanggal: string;
        nama_sesi?: string;
        jilid: number | string;
        hadits_dari: number | string;
        hadits_sampai: number | string;
        keterangan?: string | null;
    }) => {
        const rawPhone = (item.guru_whatsapp || '').replace(/\D/g, '');
        if (!rawPhone) return null;
        const phone = rawPhone.startsWith('0') ? `62${rawPhone.slice(1)}` : rawPhone.startsWith('62') ? rawPhone : `62${rawPhone}`;

        const d = new Date(item.tanggal + 'T00:00:00');
        let tglFormatted = item.tanggal;
        if (!isNaN(d.getTime())) {
            const hari = d.toLocaleDateString('id-ID', { weekday: 'long' });
            const dd = String(d.getDate()).padStart(2, '0');
            const mm = String(d.getMonth() + 1).padStart(2, '0');
            const yyyy = d.getFullYear();
            tglFormatted = `${hari}, ${dd}-${mm}-${yyyy}`;
        }

        const guruUpper = (item.nama_guru || 'USTADZ').replace(/\./g, '').trim().toUpperCase();
        const dariFmt = Number(item.hadits_dari).toLocaleString('id-ID');
        const sampaiFmt = Number(item.hadits_sampai).toLocaleString('id-ID');

        const text = [
            `Assalamu'alaikum ${guruUpper},`,
            '',
            'Izin melaporkan Update Terobosan:',
            '',
            tglFormatted,
            `Waktu: ${item.nama_sesi || '-'}`,
            `Jilid: ${item.jilid}`,
            `Hadist: ${dariFmt} s/d ${sampaiFmt}`,
            `Keterangan: ${item.keterangan || '-'}`,
            '',
            'Jazakumullahu khairo.'
        ].join('\n');

        return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
    };

    const handleSave = async (e: FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            const pid = selectedPeriodeId && selectedPeriodeId !== 'all' ? Number(selectedPeriodeId) : undefined;
            await kelasService.addTerobosan(DEFAULT_KELAS_ID, {
                periode_id: pid,
                tanggal: form.tanggal,
                sesi_id: Number(form.sesi_id),
                guru_id: Number(form.guru_id) || undefined,
                jilid: Number(form.jilid) || 1,
                hadits_dari: Number(form.hadits_dari),
                hadits_sampai: Number(form.hadits_sampai),
                keterangan: form.keterangan || undefined
            });
            addToast('success', 'Lembar terobosan berhasil disimpan');

            const selectedGuru = guruList.find(g => g.id === Number(form.guru_id));
            const selectedSesi = sesiList.find(s => s.id === Number(form.sesi_id));
            const waUrl = buildWaUrl({
                guru_whatsapp: selectedGuru?.nomor_whatsapp,
                nama_guru: selectedGuru?.nama,
                tanggal: form.tanggal,
                nama_sesi: selectedSesi?.nama_sesi,
                jilid: form.jilid,
                hadits_dari: form.hadits_dari,
                hadits_sampai: form.hadits_sampai,
                keterangan: form.keterangan
            });
            if (waUrl) {
                window.open(waUrl, '_blank', 'noopener,noreferrer');
            } else {
                addToast('error', 'Nomor WhatsApp guru belum terdaftar');
            }

            setIsModalOpen(false);
            setForm(f => ({ ...f, hadits_dari: '', hadits_sampai: '', keterangan: '' }));
            await loadData();
        } catch {
            addToast('error', 'Gagal menyimpan lembar terobosan');
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (itemId: number) => {
        if (!confirm('Hapus catatan terobosan ini?')) return;
        try {
            await kelasService.deleteTerobosan(DEFAULT_KELAS_ID, itemId);
            addToast('success', 'Catatan terobosan dihapus');
            await loadData();
        } catch {
            addToast('error', 'Gagal menghapus terobosan');
        }
    };

    const formatDateId = (iso?: string) => {
        if (!iso) return '-';
        const d = new Date(iso + 'T00:00:00');
        if (isNaN(d.getTime())) return iso;
        return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
    };

    const q = search.trim().toLowerCase();
    const filtered = list.filter((t: any) =>
        !q ||
        t.nama_guru?.toLowerCase().includes(q) ||
        t.keterangan?.toLowerCase().includes(q) ||
        String(t.hadits_dari).includes(q) ||
        String(t.hadits_sampai).includes(q)
    );

    return (
        <div className="page-content animate-fade-in">
            <ToastContainer toasts={toasts} removeToast={removeToast} />

            <div className="premium-header">
                <div className="premium-header-content">
                    <div className="premium-header-icon-box">
                        <BookMarked size={28} />
                    </div>
                    <div className="premium-header-text">
                        <h1 className="premium-header-title">Lembar Terobosan</h1>
                        <p className="premium-header-subtitle">Catatan capaian nomor hadits per jilid dan sesi pengajian.</p>
                    </div>
                </div>
                {canEdit && (
                    <button className="btn btn-primary" onClick={() => setIsModalOpen(true)} style={{ borderRadius: 14, padding: '12px 20px', fontWeight: 700, minHeight: 44 }}>
                        <Plus size={18} /> Catat Terobosan
                    </button>
                )}
            </div>

            <div className="card" style={{ padding: '14px 16px', marginBottom: 18, display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
                <div style={{ position: 'relative', flex: '1 1 220px', minWidth: 0 }}>
                    <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                    <input
                        type="search"
                        className="form-input"
                        placeholder="Cari guru, nomor hadits, atau keterangan bab..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        style={{ paddingLeft: 36, minHeight: 40 }}
                    />
                </div>
                {periodes.length > 0 && (
                    <select
                        className="form-input"
                        style={{ width: 'auto', minWidth: 0, maxWidth: '100%', minHeight: 40, padding: '6px 12px', fontSize: 13, fontWeight: 600 }}
                        value={selectedPeriodeId}
                        onChange={(e) => {
                            const val = e.target.value;
                            setSelectedPeriodeId(val);
                            loadData(val);
                        }}
                    >
                        {periodes.map((p: any) => {
                            const yr = p.tahun || (p.start_date ? p.start_date.slice(0, 4) : '');
                            const shortTitle = p.keterangan || (p.nama_kitab || '').replace(/\s*\(.*?\)/g, '').trim();
                            return (
                                <option key={p.id} value={String(p.id)}>
                                    {yr ? `${yr} · ` : ''}{shortTitle}{p.status === 'arsip' ? ' (Arsip)' : ''}
                                </option>
                            );
                        })}
                        <option value="all">Semua Periode</option>
                    </select>
                )}
            </div>

            {loading ? (
                <LoadingSpinner message="Memuat lembar terobosan..." />
            ) : filtered.length === 0 ? (
                <div className="card" style={{ padding: 24 }}>
                    <EmptyState message="Belum ada catatan lembar terobosan pada periode ini." />
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {filtered.map((t: any) => (
                        <div key={t.id} className="card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                                    <Badge variant="success">Jilid {t.jilid}</Badge>
                                    <span style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-primary)' }}>{t.nama_guru}</span>
                                    <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                                        {formatDateId(t.tanggal)} · {t.nama_sesi}
                                    </span>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                    <Badge variant="info">
                                        Hadits {t.hadits_dari} – {t.hadits_sampai}
                                    </Badge>
                                    {(() => {
                                        const waUrl = buildWaUrl(t);
                                        return waUrl ? (
                                            <a
                                                href={waUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="btn btn-ghost btn-sm"
                                                title="Kirim WA ke guru"
                                                style={{
                                                    height: 36, padding: '0 10px', gap: 6,
                                                    color: 'var(--primary)', border: '1px solid var(--border)',
                                                    borderRadius: 10, fontSize: 12, fontWeight: 700,
                                                    display: 'inline-flex', alignItems: 'center', textDecoration: 'none'
                                                }}
                                            >
                                                <MessageCircle size={14} /> WA
                                            </a>
                                        ) : null;
                                    })()}
                                    {canEdit && (
                                        <button
                                            type="button"
                                            className="btn btn-ghost btn-sm"
                                            onClick={() => handleDelete(t.id)}
                                            aria-label="Hapus terobosan"
                                            style={{ width: 36, height: 36, padding: 0, color: 'var(--danger)' }}
                                        >
                                            <Trash2 size={15} />
                                        </button>
                                    )}
                                </div>
                            </div>
                            {t.keterangan && (
                                <div style={{
                                    fontSize: 13,
                                    color: 'var(--text-secondary)',
                                    padding: '10px 12px',
                                    borderRadius: 10,
                                    background: 'var(--surface-hover)',
                                    border: '1px solid var(--border-light)'
                                }}>
                                    {t.keterangan}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}

            <Modal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                title="Catat Lembar Terobosan"
                footer={
                    <>
                        <button className="btn btn-ghost btn-md" onClick={() => setIsModalOpen(false)}>Batal</button>
                        <button className="btn btn-primary btn-md" onClick={handleSave as any} disabled={submitting}>
                            <Save size={16} /> Simpan Terobosan
                        </button>
                    </>
                }
            >
                <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div className="grid-2-cols">
                        <div className="form-group">
                            <label className="form-label">Tanggal</label>
                            <input type="date" className="form-input" value={form.tanggal} onChange={e => setForm(f => ({ ...f, tanggal: e.target.value }))} required />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Sesi</label>
                            <select className="form-input" value={form.sesi_id} onChange={e => setForm(f => ({ ...f, sesi_id: parseInt(e.target.value) }))}>
                                {sesiList.map(s => <option key={s.id} value={s.id}>{s.nama_sesi}</option>)}
                            </select>
                        </div>
                    </div>
                    <div className="grid-2-cols">
                        <div className="form-group">
                            <label className="form-label">Dewan Guru</label>
                            <select className="form-input" value={form.guru_id} onChange={e => setForm(f => ({ ...f, guru_id: parseInt(e.target.value) }))}>
                                {guruList.map(g => <option key={g.id} value={g.id}>{g.nama}</option>)}
                            </select>
                        </div>
                        <div className="form-group">
                            <label className="form-label">Jilid</label>
                            <input type="number" min="1" className="form-input" value={form.jilid} onChange={e => setForm(f => ({ ...f, jilid: e.target.value }))} required />
                        </div>
                    </div>
                    <div className="grid-2-cols">
                        <div className="form-group">
                            <label className="form-label">Dari Hadits No.</label>
                            <input type="number" className="form-input" value={form.hadits_dari} onChange={e => setForm(f => ({ ...f, hadits_dari: e.target.value }))} placeholder="1394" required />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Sampai Hadits No.</label>
                            <input type="number" className="form-input" value={form.hadits_sampai} onChange={e => setForm(f => ({ ...f, hadits_sampai: e.target.value }))} placeholder="1415" required />
                        </div>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Keterangan / Bab</label>
                        <textarea className="form-input" rows={2} value={form.keterangan} onChange={e => setForm(f => ({ ...f, keterangan: e.target.value }))} placeholder="Nama bab / hadits" />
                    </div>
                </form>
            </Modal>
        </div>
    );
}
