import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { landingService } from '../../services/services';
import { useToast } from '../../hooks/useToast';
import { ToastContainer } from '../../components/ui/Toast';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { Save, BookText } from 'lucide-react';
import type { LandingContent } from '../../types/models';

const SECTIONS = [
    { key: 'profil', label: '🏛️ Profil Pesantren' },
    { key: 'visi', label: '🎯 Visi' },
    { key: 'misi', label: '🚀 Misi' },
    { key: 'info_pendaftaran', label: '📋 Info Pendaftaran' },
    { key: 'berita', label: '📰 Berita & Pengumuman' },
    { key: 'alamat', label: '📍 Alamat & Kontak' },
    { key: 'footer', label: '🔗 Link Footer' },
];

export function LandingContentPage() {
    const { toasts, addToast, removeToast } = useToast();
    const [contents, setContents] = useState<Record<string, LandingContent>>({});
    const [loading, setLoading] = useState(true);
    const [activeSection, setActiveSection] = useState('profil');
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState({ title: '', content: '', is_active: 1, sort_order: 0 });

    const updateForm = (map: Record<string, LandingContent>, key: string) => {
        const c = map[key];
        if (c) setForm({ title: c.title, content: c.content, is_active: c.is_active, sort_order: c.sort_order });
        else setForm({ title: '', content: '', is_active: 1, sort_order: 0 });
    };

    const fetchAll = useCallback(async (sectionKey = 'profil') => {
        setLoading(true);
        try {
            const data = await landingService.getAllAdmin();
            const map: Record<string, LandingContent> = {};
            data.forEach((c: LandingContent) => { map[c.section_key] = c; });
            setContents(map);
            updateForm(map, sectionKey);
        } catch { addToast('error', 'Gagal memuat konten'); }
        finally { setLoading(false); }
    }, [addToast]);

    useEffect(() => { fetchAll(); }, [fetchAll]);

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
        <div className="page-content animate-fade-in" style={{ padding: '16px', maxWidth: '800px', margin: '0 auto' }}>
            <ToastContainer toasts={toasts} removeToast={removeToast} />

            <div className="page-header" style={{ marginBottom: 32 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 8 }}>
                    <div style={{
                        background: 'linear-gradient(135deg, var(--primary) 0%, #059669 100%)',
                        padding: 12, borderRadius: 16, color: 'white', display: 'flex',
                        boxShadow: '0 6px 20px rgba(22, 163, 74, 0.3)'
                    }}>
                        <BookText size={24} />
                    </div>
                    <div>
                        <h1 style={{ fontSize: 26, fontWeight: 900, letterSpacing: '-0.5px', margin: 0 }}>
                            Konten Landing
                        </h1>
                        <p style={{ color: 'var(--text-secondary)', fontSize: 13, margin: 0 }}>
                            Update informasi publik pesantren
                        </p>
                    </div>
                </div>
            </div>

            {/* Section Selector - Scrollable on Mobile */}
            <div style={{
                display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 16,
                marginBottom: 24, scrollbarWidth: 'none', msOverflowStyle: 'none',
                paddingRight: 16
            }} className="hide-scrollbar">
                {SECTIONS.map(s => (
                    <button
                        key={s.key}
                        onClick={() => switchSection(s.key)}
                        style={{
                            padding: '10px 18px', borderRadius: '14px', whiteSpace: 'nowrap',
                            fontSize: 14, fontWeight: 700, transition: 'all 0.2s',
                            background: activeSection === s.key ? 'var(--primary)' : 'white',
                            color: activeSection === s.key ? 'white' : 'var(--text-secondary)',
                            border: '1px solid',
                            borderColor: activeSection === s.key ? 'var(--primary)' : 'var(--border-light)',
                            boxShadow: activeSection === s.key ? '0 4px 12px rgba(22, 163, 74, 0.2)' : 'none'
                        }}
                    >
                        {s.label}
                    </button>
                ))}
            </div>

            {/* Editor Card */}
            <div className="card animate-fade-in" style={{
                padding: '24px', borderRadius: '28px', border: '1px solid var(--border-light)',
                boxShadow: '0 10px 30px rgba(0,0,0,0.04)', background: 'white'
            }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
                    <h2 style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-primary)' }}>
                        {SECTIONS.find(s => s.key === activeSection)?.label.split(' ')[1]} Edit
                    </h2>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                        <div
                            onClick={() => setForm(p => ({ ...p, is_active: p.is_active ? 0 : 1 }))}
                            style={{
                                width: 44, height: 24, borderRadius: 12,
                                background: form.is_active ? 'var(--primary)' : '#cbd5e1',
                                position: 'relative', cursor: 'pointer', transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                            }}
                        >
                            <div style={{
                                position: 'absolute', top: 3, left: form.is_active ? 23 : 3,
                                width: 18, height: 18, borderRadius: '50%', background: 'white',
                                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                                boxShadow: '0 2px 5px rgba(0,0,0,0.2)',
                            }} />
                        </div>
                        <span style={{ fontSize: 13, fontWeight: 700, color: form.is_active ? 'var(--primary)' : 'var(--text-muted)' }}>
                            {form.is_active ? 'PUBLISHED' : 'DRAFT'}
                        </span>
                    </label>
                </div>

                <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                    <div className="form-group">
                        <label className="section-label" style={{ marginBottom: 8, display: 'block' }}>Judul Tampilan</label>
                        <input
                            className="form-input"
                            value={form.title}
                            onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
                            placeholder="Contoh: Mengenal MyAlbana"
                            required
                            style={{
                                padding: '14px 16px', borderRadius: '14px', fontSize: '16px',
                                border: '1px solid var(--border-light)', background: 'var(--background)'
                            }}
                        />
                    </div>

                    <div className="form-group">
                        <label className="section-label" style={{ marginBottom: 8, display: 'block' }}>Konten Narasi</label>
                        <textarea
                            className="form-input"
                            rows={12}
                            value={form.content}
                            onChange={e => setForm(p => ({ ...p, content: e.target.value }))}
                            placeholder="Tuliskan cerita pesantren di sini..."
                            required
                            style={{
                                padding: '16px', borderRadius: '18px', fontSize: '15px',
                                border: '1px solid var(--border-light)', background: 'var(--background)',
                                lineHeight: '1.6', minHeight: '250px'
                            }}
                        />
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, padding: '0 4px' }}>
                            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>Dukung format Markdown</span>
                            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>{form.content.length} karakter</span>
                        </div>
                    </div>

                    {/* Enhanced Preview Area */}
                    {form.content && (
                        <div style={{ marginTop: 8 }}>
                            <div className="section-label" style={{ marginBottom: 12 }}>LIVE PREVIEW</div>
                            <div className="glass-card" style={{
                                border: '1px dashed var(--primary)', borderRadius: '20px',
                                padding: '20px', background: 'rgba(22, 163, 74, 0.02)'
                            }}>
                                <h3 style={{ fontSize: 18, fontWeight: 800, color: 'var(--primary)', marginBottom: 12 }}>{form.title || 'Judul Konten'}</h3>
                                <div style={{
                                    fontSize: 14, lineHeight: 1.8, color: 'var(--text-secondary)',
                                    whiteSpace: 'pre-line'
                                }}>
                                    {form.content}
                                </div>
                            </div>
                        </div>
                    )}

                    <div style={{ marginTop: 12 }}>
                        <button
                            type="submit"
                            className="btn btn-primary"
                            disabled={saving}
                            style={{
                                width: '100%', padding: '16px', borderRadius: '18px',
                                fontWeight: 800, fontSize: 16, boxShadow: '0 10px 20px rgba(22, 163, 74, 0.2)'
                            }}
                        >
                            {saving ? <div className="spinner" style={{ width: 20, height: 20 }} /> : <><Save size={20} /> Simpan Perubahan</>}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
