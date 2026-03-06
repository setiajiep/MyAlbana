import { useEffect, useState, type FormEvent } from 'react';
import { landingService } from '../../services/services';
import { useToast } from '../../hooks/useToast';
import { ToastContainer } from '../../components/ui/Toast';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { Save, BookText } from 'lucide-react';
import type { LandingContent } from '../../types/models';

const SECTIONS = [
    { key: 'profil', label: '🏛️ Profil Pesantren' },
    { key: 'visi_misi', label: '🎯 Visi & Misi' },
    { key: 'info_pendaftaran', label: '📋 Info Pendaftaran' },
    { key: 'berita', label: '📰 Berita & Pengumuman' },
];

export function LandingContentPage() {
    const { toasts, addToast, removeToast } = useToast();
    const [contents, setContents] = useState<Record<string, LandingContent>>({});
    const [loading, setLoading] = useState(true);
    const [activeSection, setActiveSection] = useState('profil');
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState({ title: '', content: '', is_active: 1, sort_order: 0 });

    const fetchAll = async () => {
        setLoading(true);
        try {
            const data = await landingService.getAllAdmin();
            const map: Record<string, LandingContent> = {};
            data.forEach((c: LandingContent) => { map[c.section_key] = c; });
            setContents(map);
            updateForm(map, activeSection);
        } catch { addToast('error', 'Gagal memuat konten'); }
        finally { setLoading(false); }
    };

    const updateForm = (map: Record<string, LandingContent>, key: string) => {
        const c = map[key];
        if (c) setForm({ title: c.title, content: c.content, is_active: c.is_active, sort_order: c.sort_order });
        else setForm({ title: '', content: '', is_active: 1, sort_order: 0 });
    };

    useEffect(() => { fetchAll(); }, []);

    const switchSection = (key: string) => {
        setActiveSection(key);
        updateForm(contents, key);
    };

    const handleSave = async (e: FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            await landingService.update(activeSection, form);
            addToast('success', 'Konten berhasil disimpan');
            fetchAll();
        } catch { addToast('error', 'Gagal menyimpan konten'); }
        finally { setSaving(false); }
    };

    if (loading) return <div className="page-content"><LoadingSpinner /></div>;

    return (
        <div className="page-content">
            <ToastContainer toasts={toasts} removeToast={removeToast} />
            <div className="page-header" style={{ marginBottom: 40, display: 'flex', alignItems: 'center', gap: 20 }}>
                <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 8 }}>
                        <div style={{ background: 'var(--primary-glow)', padding: 12, borderRadius: 14, color: 'var(--primary)', display: 'flex', boxShadow: '0 4px 12px var(--primary-shadow)' }}>
                            <BookText size={24} />
                        </div>
                        <h1 className="page-title" style={{ fontSize: 28, fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
                            Konten Landing Page
                        </h1>
                    </div>
                    <p style={{ color: 'var(--text-secondary)', fontSize: 16, maxWidth: 600, lineHeight: 1.5 }}>
                        Kelola informasi yang ditampilkan pada halaman utama publik pesantren.
                    </p>
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: 20 }}>
                {/* Section selector */}
                <div className="card" style={{ padding: 12, height: 'fit-content' }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: 8, padding: '0 8px' }}>
                        Seksi
                    </div>
                    {SECTIONS.map(s => (
                        <div
                            key={s.key}
                            onClick={() => switchSection(s.key)}
                            style={{
                                padding: '10px 12px', borderRadius: 8, cursor: 'pointer',
                                fontSize: 14, fontWeight: 500,
                                background: activeSection === s.key ? 'var(--primary-light)' : 'transparent',
                                color: activeSection === s.key ? 'var(--primary)' : 'var(--text-primary)',
                                borderLeft: activeSection === s.key ? '3px solid var(--primary)' : '3px solid transparent',
                                transition: 'all 0.15s',
                            }}
                        >
                            {s.label}
                        </div>
                    ))}
                </div>

                {/* Editor */}
                <div className="card" style={{ padding: 28 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                        <h2 style={{ fontSize: 18, fontWeight: 700 }}>
                            {SECTIONS.find(s => s.key === activeSection)?.label}
                        </h2>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 14 }}>
                            <div
                                onClick={() => setForm(p => ({ ...p, is_active: p.is_active ? 0 : 1 }))}
                                style={{
                                    width: 40, height: 22, borderRadius: 11,
                                    background: form.is_active ? 'var(--primary)' : '#E2E8F0',
                                    position: 'relative', cursor: 'pointer', transition: 'background 0.2s',
                                }}
                            >
                                <div style={{
                                    position: 'absolute', top: 3, left: form.is_active ? 21 : 3,
                                    width: 16, height: 16, borderRadius: '50%', background: 'white',
                                    transition: 'left 0.2s', boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                                }} />
                            </div>
                            <span>{form.is_active ? 'Aktif' : 'Disembunyikan'}</span>
                        </label>
                    </div>

                    <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                        <div className="form-group">
                            <label className="form-label form-required">Judul</label>
                            <input
                                className="form-input"
                                value={form.title}
                                onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
                                placeholder="Judul section"
                                required
                            />
                        </div>
                        <div className="form-group">
                            <label className="form-label form-required">Konten</label>
                            <textarea
                                className="form-input"
                                rows={14}
                                value={form.content}
                                onChange={e => setForm(p => ({ ...p, content: e.target.value }))}
                                placeholder="Tulis konten di sini. Markdown dasar didukung (**tebal**, *miring*)."
                                required
                                style={{ fontFamily: 'monospace', fontSize: 13, resize: 'vertical' }}
                            />
                            <span className="form-helper">Mendukung teks biasa dan markdown sederhana</span>
                        </div>

                        {/* Preview */}
                        {form.content && (
                            <div>
                                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 8 }}>PREVIEW</div>
                                <div style={{
                                    background: '#F8FAFC', border: '1px solid var(--border)', borderRadius: 8,
                                    padding: 16, fontSize: 14, lineHeight: 1.8, color: 'var(--text-secondary)',
                                    whiteSpace: 'pre-line', maxHeight: 200, overflowY: 'auto',
                                }}>
                                    {form.content}
                                </div>
                            </div>
                        )}

                        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                            <button type="submit" className="btn btn-primary btn-md" disabled={saving}>
                                {saving ? <span className="spinner" /> : <><Save size={14} /> Simpan Konten</>}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}
