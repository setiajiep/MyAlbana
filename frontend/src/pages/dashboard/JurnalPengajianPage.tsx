import { useEffect, useState, type FormEvent } from 'react';
import { kegiatanService } from '../../services/kegiatanService';
import { kitabService, guruService } from '../../services/services';
import { kelasService } from '../../services/kelasService';
import { sesiService } from '../../services/sesiService';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../hooks/useToast';
import { ToastContainer } from '../../components/ui/Toast';
import { Modal } from '../../components/ui/Modal';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/LoadingSpinner';
import { Plus, BookMarked, Landmark, ArrowLeft } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';

export function JurnalPengajianPage() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [list, setList] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [saving, setSaving] = useState(false);
    const [searchParams] = useSearchParams();
    const initialKelas = parseInt(searchParams.get('kelas_id') || '0');
    const { toasts, addToast, removeToast } = useToast();

    // Data lists for form & filter
    const [kitabList, setKitabList] = useState<any[]>([]);
    const [kelasList, setKelasList] = useState<any[]>([]);
    const [sesiList, setSesiList] = useState<any[]>([]);
    const [guruList, setGuruList] = useState<any[]>([]);

    // Filter & Form state
    const [filterKelas, setFilterKelas] = useState<number>(initialKelas);
    const [form, setForm] = useState({
        tanggal: new Date().toISOString().split('T')[0],
        kelas_id: initialKelas,
        sesi_id: 0,
        kitab_id: 0,
        jilid: 1,
        halaman: '',
        catatan: '',
        guru_id: 0
    });

    const canInput = user?.role === 'admin' || user?.role === 'guru';

    const fetchData = async () => {
        setLoading(true);
        try {
            const params: Record<string, any> = {};
            if (filterKelas) params.kelas_id = filterKelas;
            const res = await kegiatanService.getAll(params);
            setList(res.data || []);
        } catch { addToast('error', 'Gagal memuat jurnal'); }
        finally { setLoading(false); }
    };

    useEffect(() => {
        const fetchMeta = async () => {
            try {
                const [kRes, klRes, sRes, gRes] = await Promise.all([
                    kitabService.getAll({ limit: 100 }),
                    kelasService.getAll(),
                    sesiService.getAll(),
                    guruService.getAll()
                ]);
                setKitabList(kRes.data || []);
                setKelasList(klRes.data || []);
                setSesiList(sRes.data.filter((s: any) => s.aktif));
                setGuruList(gRes.data || []);

                if (klRes.data.length > 0) {
                    const fromUrl = parseInt(searchParams.get('kelas_id') || '0');
                    if (fromUrl) {
                        setForm(f => ({ ...f, kelas_id: fromUrl }));
                        setFilterKelas(fromUrl);
                    } else {
                        setForm(f => ({ ...f, kelas_id: klRes.data[0].id }));
                    }
                }
                if (sRes.data.length > 0) setForm(f => ({ ...f, sesi_id: sRes.data[0].id }));
                if (kRes.data.length > 0) setForm(f => ({ ...f, kitab_id: kRes.data[0].id }));
                if (user?.role === 'admin' && gRes.data.length > 0) setForm(f => ({ ...f, guru_id: gRes.data[0].id }));
            } catch { }
        };
        fetchMeta();
    }, []);

    useEffect(() => { fetchData(); }, [filterKelas]);

    const handleSave = async (e: FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            await kegiatanService.create(form);
            addToast('success', 'Kegiatan pengajian berhasil dicatat');
            setIsModalOpen(false);
            fetchData();
        } catch (err: any) { addToast('error', err.response?.data?.message || 'Gagal menyimpan'); }
        finally { setSaving(false); }
    };

    return (
        <div className="page-content">
            <ToastContainer toasts={toasts} removeToast={removeToast} />
            <div className="page-header" style={{ marginBottom: 48, flexDirection: 'column', alignItems: 'flex-start', gap: 32 }}>
                <button className="btn btn-ghost btn-sm" onClick={() => navigate(-1)} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px', borderRadius: 12, background: 'var(--surface)', border: '1px solid var(--border-light)', fontSize: 14, fontWeight: 600 }}>
                    <ArrowLeft size={16} /> Kembali
                </button>
                <div style={{ display: 'flex', alignItems: 'center', gap: 24, width: '100%', flexWrap: 'wrap' }}>
                    <div style={{ flex: 1, minWidth: 300 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 12 }}>
                            <div style={{ background: 'var(--primary-glow)', padding: 14, borderRadius: 16, color: 'var(--primary)', display: 'flex', boxShadow: '0 6px 16px var(--primary-shadow)' }}>
                                <BookMarked size={28} />
                            </div>
                            <h1 className="page-title" style={{ fontSize: 32, fontWeight: 800, margin: 0, color: 'var(--text-primary)', letterSpacing: '-0.5px' }}>
                                Jurnal Pengajian
                            </h1>
                        </div>
                        <p style={{ color: 'var(--text-secondary)', fontSize: 17, maxWidth: 650, lineHeight: 1.6, margin: 0 }}>
                            Pencatatan progres pengajian kitab harian berdasarkan kelas dan sesi yang terintegrasi.
                        </p>
                    </div>
                    {canInput && (
                        <button className="btn btn-primary" onClick={() => setIsModalOpen(true)} style={{ padding: '14px 28px', height: 'fit-content', fontSize: 15, fontWeight: 700, borderRadius: 14, boxShadow: '0 8px 20px var(--primary-shadow)' }}>
                            <Plus size={22} /> Isi Jurnal Hari Ini
                        </button>
                    )}
                </div>
            </div>

            <div className="card" style={{ padding: '20px 24px', marginBottom: 32, border: '1px solid var(--border-light)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    <div style={{ background: 'var(--primary-glow)', padding: 8, borderRadius: 10, color: 'var(--primary)' }}>
                        <Landmark size={20} />
                    </div>
                    <div style={{ flex: 1 }}>
                        <label style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: 4, display: 'block' }}>Filter Kelas</label>
                        <select className="form-input" style={{ maxWidth: 300, background: '#f8fafc', border: '1px solid var(--border-light)', height: 44 }} value={filterKelas} onChange={e => setFilterKelas(parseInt(e.target.value))}>
                            <option value={0}>Semua Kelas</option>
                            {kelasList.map(k => <option key={k.id} value={k.id}>{k.nama_kelas}</option>)}
                        </select>
                    </div>
                </div>
            </div>

            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <div className="table-wrapper">
                    <table className="data-table mobile-cards">
                        <thead>
                            <tr style={{ background: '#f8fafc' }}>
                                <th>Tanggal & Sesi</th>
                                <th>Kelas</th>
                                <th>Guru</th>
                                <th>Kitab</th>
                                <th>Progres</th>
                                <th>Catatan</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40 }}>Memuat data...</td></tr>
                            ) : list.length === 0 ? (
                                <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40 }}><EmptyState message="Belum ada data jurnal." /></td></tr>
                            ) : list.map(k => (
                                <tr key={k.id}>
                                    <td data-label="Tanggal & Sesi">
                                        <div style={{ fontWeight: 600 }}>{new Date(k.tanggal).toLocaleDateString('id-ID')}</div>
                                        <div style={{ fontSize: 12, color: 'var(--primary)', fontWeight: 700 }}>{k.nama_sesi}</div>
                                    </td>
                                    <td data-label="Kelas"><span style={{ fontWeight: 600 }}>{k.nama_kelas}</span></td>
                                    <td data-label="Guru">{k.nama_guru}</td>
                                    <td data-label="Kitab">
                                        <div style={{ fontWeight: 600, color: 'var(--primary)' }}>{k.nama_kitab}</div>
                                        <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Jilid {k.jilid}</div>
                                    </td>
                                    <td data-label="Progres"><Badge variant="success">Hal. {k.halaman}</Badge></td>
                                    <td data-label="Catatan" style={{ fontSize: 13, color: 'var(--text-secondary)', fontStyle: 'italic' }}>{k.catatan || '-'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>


            <Modal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                title="Input Jurnal Pengajian"
                size="md"
                footer={<><button className="btn btn-ghost" onClick={() => setIsModalOpen(false)}>Batal</button><button className="btn btn-primary" onClick={handleSave} disabled={saving}>Simpan Jurnal</button></>}
            >
                <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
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
                    <div className="form-group">
                        <label className="form-label">Kelas</label>
                        <select className="form-input" value={form.kelas_id} onChange={e => setForm(f => ({ ...f, kelas_id: parseInt(e.target.value) }))}>
                            {kelasList.map(k => <option key={k.id} value={k.id}>{k.nama_kelas}</option>)}
                        </select>
                    </div>
                    {user?.role === 'admin' && (
                        <div className="form-group">
                            <label className="form-label">Guru</label>
                            <select className="form-input" value={form.guru_id} onChange={e => setForm(f => ({ ...f, guru_id: parseInt(e.target.value) }))}>
                                {guruList.map(g => <option key={g.id} value={g.id}>{g.nama}</option>)}
                            </select>
                        </div>
                    )}
                    <div className="grid-2-cols">
                        <div className="form-group">
                            <label className="form-label">Kitab</label>
                            <select className="form-input" value={form.kitab_id} onChange={e => setForm(f => ({ ...f, kitab_id: parseInt(e.target.value) }))}>
                                {kitabList.map(kt => <option key={kt.id} value={kt.id}>{kt.nama_kitab}</option>)}
                            </select>
                        </div>
                        <div className="form-group">
                            <label className="form-label">Jilid</label>
                            <input type="number" className="form-input" value={form.jilid} onChange={e => setForm(f => ({ ...f, jilid: parseInt(e.target.value) }))} />
                        </div>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Halaman (Progres Terakhir)</label>
                        <input className="form-input" placeholder="Contoh: 45 atau 45-50" value={form.halaman} onChange={e => setForm(f => ({ ...f, halaman: e.target.value }))} required />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Catatan</label>
                        <textarea className="form-input" rows={3} value={form.catatan} onChange={e => setForm(f => ({ ...f, catatan: e.target.value }))} />
                    </div>
                </form>
            </Modal>
        </div>
    );
}
