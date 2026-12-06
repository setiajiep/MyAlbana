import React, { useEffect, useState } from 'react';
import { Modal } from './Modal';
import { SantriAvatar, resolveMediaUrl } from './SantriAvatar';
import { santriService } from '../../services/services';
import apiClient from '../../services/api';
import { Upload, ExternalLink, Trash2, Save } from 'lucide-react';

interface SantriEditModalProps {
    santri: any | null;
    onClose: () => void;
    onSaved: (updated: any) => void;
    onError?: (msg: string) => void;
}

const parseProfil = (raw: unknown): Record<string, any> => {
    if (!raw) return {};
    if (typeof raw === 'object') return { ...(raw as Record<string, any>) };
    if (typeof raw === 'string') {
        try {
            return JSON.parse(raw) || {};
        } catch {
            return {};
        }
    }
    return {};
};

export const SantriEditModal: React.FC<SantriEditModalProps> = ({
    santri,
    onClose,
    onSaved,
    onError
}) => {
    const [saving, setSaving] = useState(false);
    const [uploadingKey, setUploadingKey] = useState<string | null>(null);
    const [form, setForm] = useState<any>({});
    const [profil, setProfil] = useState<Record<string, any>>({});

    useEffect(() => {
        if (!santri) return;
        const p = parseProfil(santri.profil_lengkap);
        setProfil(p);
        setForm({
            nama: santri.nama || '',
            tanggal_lahir: santri.tanggal_lahir && santri.tanggal_lahir !== '-' ? String(santri.tanggal_lahir).split('T')[0] : '',
            alamat: santri.alamat && santri.alamat !== '-' ? santri.alamat : '',
            daerah: santri.daerah && santri.daerah !== '-' ? santri.daerah : '',
            desa: santri.desa && santri.desa !== '-' ? santri.desa : '',
            kelompok: santri.kelompok && santri.kelompok !== '-' ? santri.kelompok : '',
            wali: santri.wali && santri.wali !== '-' ? santri.wali : '',
            nomor_whatsapp: santri.nomor_whatsapp && santri.nomor_whatsapp !== '-' ? santri.nomor_whatsapp : '',
            no_hp_santri: santri.no_hp_santri || '',
            no_hp_wali: santri.no_hp_wali || ''
        });
    }, [santri]);

    if (!santri) return null;

    const handleUploadR2 = async (fieldKey: string, file?: File) => {
        if (!file) return;
        setUploadingKey(fieldKey);
        try {
            const fd = new FormData();
            fd.append('file', file);
            const res = await apiClient.post('/api/upload', fd, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            const url = res.data?.data?.url;
            if (url) {
                setProfil(prev => ({ ...prev, [fieldKey]: url }));
            }
        } catch (err: any) {
            onError?.(err?.response?.data?.message || 'Gagal mengunggah berkas ke R2');
        } finally {
            setUploadingKey(null);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            const res = await santriService.update(santri.id, {
                ...form,
                tanggal_lahir: form.tanggal_lahir || '-',
                alamat: form.alamat || '-',
                daerah: form.daerah || '-',
                desa: form.desa || '-',
                kelompok: form.kelompok || '-',
                wali: form.wali || '-',
                nomor_whatsapp: form.nomor_whatsapp || '-',
                profil_lengkap: profil
            });
            onSaved(res?.data || { ...santri, ...form, profil_lengkap: profil });
            onClose();
        } catch (err: any) {
            onError?.(err?.response?.data?.message || 'Gagal memperbarui data santri');
        } finally {
            setSaving(false);
        }
    };

    const berkasFields: { key: string; label: string; accept: string }[] = [
        { key: 'foto_url', label: 'Pas Foto Santri (R2)', accept: 'image/*' },
        { key: 'berkas_ktp_url', label: 'Scan KTP / Kartu Identitas', accept: 'image/*,.pdf' },
        { key: 'berkas_kk_url', label: 'Scan Kartu Keluarga (KK)', accept: 'image/*,.pdf' },
        { key: 'berkas_lain_url', label: 'Scan Berkas Pendukung Lainnya', accept: 'image/*,.pdf' }
    ];

    return (
        <Modal
            isOpen={!!santri}
            onClose={onClose}
            title="Edit Data & Berkas Santri"
            size="md"
            footer={
                <>
                    <button type="button" className="btn btn-ghost btn-md" onClick={onClose}>Batal</button>
                    <button type="button" className="btn btn-primary btn-md" onClick={handleSubmit as any} disabled={saving || !!uploadingKey}>
                        <Save size={16} /> {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
                    </button>
                </>
            }
        >
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px', borderRadius: 14, background: 'var(--surface-hover)', border: '1px solid var(--border-light)' }}>
                    <SantriAvatar santri={{ ...santri, profil_lengkap: profil }} size={60} borderRadius={14} />
                    <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontWeight: 800, fontSize: 15, color: 'var(--text-primary)' }}>{form.nama || santri.nama}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                            Foto & scan berkas tersimpan aman di Cloudflare R2
                        </div>
                    </div>
                </div>

                <div className="grid-2-cols">
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Nama Lengkap</label>
                        <input required type="text" className="form-input" value={form.nama || ''} onChange={e => setForm((p: any) => ({ ...p, nama: e.target.value }))} />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Nama Panggilan</label>
                        <input type="text" className="form-input" value={profil.nama_panggilan || ''} onChange={e => setProfil(p => ({ ...p, nama_panggilan: e.target.value }))} />
                    </div>
                </div>

                <div className="grid-2-cols">
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Tempat Lahir</label>
                        <input type="text" className="form-input" value={profil.tempat_lahir || ''} onChange={e => setProfil(p => ({ ...p, tempat_lahir: e.target.value }))} />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Tanggal Lahir</label>
                        <input type="date" className="form-input" value={form.tanggal_lahir || ''} onChange={e => setForm((p: any) => ({ ...p, tanggal_lahir: e.target.value }))} />
                    </div>
                </div>

                <div className="grid-2-cols">
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Daerah Asal</label>
                        <input type="text" className="form-input" value={form.daerah || ''} onChange={e => setForm((p: any) => ({ ...p, daerah: e.target.value }))} />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Desa / Kelompok</label>
                        <input type="text" className="form-input" value={form.desa || ''} onChange={e => setForm((p: any) => ({ ...p, desa: e.target.value }))} />
                    </div>
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Alamat Lengkap</label>
                    <input type="text" className="form-input" value={form.alamat || ''} onChange={e => setForm((p: any) => ({ ...p, alamat: e.target.value }))} />
                </div>

                <div className="grid-2-cols">
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Nama Wali</label>
                        <input type="text" className="form-input" value={form.wali || ''} onChange={e => setForm((p: any) => ({ ...p, wali: e.target.value }))} />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">No. WA Wali</label>
                        <input type="text" className="form-input" value={form.nomor_whatsapp || ''} onChange={e => setForm((p: any) => ({ ...p, nomor_whatsapp: e.target.value }))} />
                    </div>
                </div>

                <div className="grid-2-cols">
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">No. HP Santri</label>
                        <input type="text" className="form-input" value={form.no_hp_santri || ''} onChange={e => setForm((p: any) => ({ ...p, no_hp_santri: e.target.value }))} />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">NIK</label>
                        <input type="text" className="form-input" value={profil.nomor_identitas || ''} onChange={e => setProfil(p => ({ ...p, nomor_identitas: e.target.value }))} />
                    </div>
                </div>

                <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: 12 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--text-secondary)', marginBottom: 10 }}>
                        Foto &amp; Scan Berkas Pendukung (R2)
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {berkasFields.map((bf) => {
                            const currentUrl = resolveMediaUrl(profil[bf.key]);
                            const isUploading = uploadingKey === bf.key;
                            return (
                                <div key={bf.key} style={{
                                    padding: '10px 12px',
                                    borderRadius: 12,
                                    background: 'var(--surface-hover)',
                                    border: '1px solid var(--border-light)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    flexWrap: 'wrap',
                                    gap: 8
                                }}>
                                    <div style={{ minWidth: 0, flex: '1 1 160px' }}>
                                        <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-primary)' }}>{bf.label}</div>
                                        <div style={{ fontSize: 11.5, color: currentUrl ? 'var(--primary)' : 'var(--text-muted)' }}>
                                            {isUploading ? 'Mengunggah ke R2...' : currentUrl ? 'Sudah terunggah di R2' : 'Belum ada file'}
                                        </div>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                        {currentUrl && (
                                            <>
                                                <a
                                                    href={currentUrl}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="btn btn-ghost btn-sm"
                                                    style={{ height: 34, padding: '0 8px', fontSize: 11.5, border: '1px solid var(--border)', borderRadius: 8 }}
                                                >
                                                    <ExternalLink size={13} /> Lihat
                                                </a>
                                                <button
                                                    type="button"
                                                    className="btn btn-ghost btn-sm"
                                                    onClick={() => setProfil(p => ({ ...p, [bf.key]: '' }))}
                                                    aria-label={`Hapus ${bf.label}`}
                                                    style={{ width: 34, height: 34, padding: 0, color: 'var(--danger)' }}
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            </>
                                        )}
                                        <label className="btn btn-secondary btn-sm" style={{ height: 34, padding: '0 10px', fontSize: 11.5, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                                            <Upload size={13} /> {currentUrl ? 'Ganti' : 'Upload'}
                                            <input
                                                type="file"
                                                accept={bf.accept}
                                                style={{ display: 'none' }}
                                                disabled={!!uploadingKey}
                                                onChange={(e) => {
                                                    const f = e.target.files?.[0];
                                                    if (f) handleUploadR2(bf.key, f);
                                                    e.target.value = '';
                                                }}
                                            />
                                        </label>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </form>
        </Modal>
    );
};
