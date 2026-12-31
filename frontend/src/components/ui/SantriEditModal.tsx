import React, { useEffect, useState } from 'react';
import { Modal } from './Modal';
import { SantriAvatar } from './SantriAvatar';
import { resolveMediaUrl } from '../../utils/media';
import { santriService } from '../../services/services';
import apiClient from '../../services/api';
import { Upload, ExternalLink, Trash2, Save, User, MapPin, GraduationCap, Users, FileText } from 'lucide-react';

import { getErrorMessage } from '../../utils/error';
import type { SantriRecord } from './SantriDetailModal';

interface SantriEditForm {
    nama?: string;
    tanggal_lahir?: string;
    alamat?: string;
    daerah?: string;
    desa?: string;
    kelompok?: string;
    wali?: string;
    nomor_whatsapp?: string;
    no_hp_santri?: string;
    no_hp_wali?: string;
    rfid_uid?: string;
}

interface SantriEditModalProps {
    santri: SantriRecord | null;
    onClose: () => void;
    onSaved: (updated: SantriRecord) => void;
    onError?: (msg: string) => void;
}

type EditTab = 'identitas' | 'alamat' | 'pendidikan' | 'keluarga' | 'berkas';

type ProfilValue = string | string[] | number | boolean | null | undefined;
type ProfilRecord = Record<string, ProfilValue>;

const parseProfil = (raw: unknown): ProfilRecord => {
    if (!raw) return {};
    if (typeof raw === 'object') return { ...(raw as ProfilRecord) };
    if (typeof raw === 'string') {
        try {
            return (JSON.parse(raw) as ProfilRecord) || {};
        } catch {
            return {};
        }
    }
    return {};
};

const toCommaStr = (v: unknown): string => {
    if (!v) return '';
    if (Array.isArray(v)) return v.filter((x) => typeof x === 'string' && x.trim()).join(', ');
    if (typeof v === 'string') return v;
    return '';
};

export const SantriEditModal: React.FC<SantriEditModalProps> = ({
    santri,
    onClose,
    onSaved,
    onError
}) => {
    const [tab, setTab] = useState<EditTab>('identitas');
    const [saving, setSaving] = useState(false);
    const [uploadingKey, setUploadingKey] = useState<string | null>(null);
    const [form, setForm] = useState<SantriEditForm>({});
    const [profil, setProfil] = useState<ProfilRecord>({});

    useEffect(() => {
        if (!santri) return;
        setTab('identitas');
        const p = parseProfil(santri.profil_lengkap);
        setProfil({
            ...p,
            bahasa_makna_text: toCommaStr(p.bahasa_makna),
            riwayat_penyakit_text: toCommaStr(p.riwayat_penyakit),
            alergi_text: toCommaStr(p.alergi),
        });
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
            no_hp_wali: santri.no_hp_wali || '',
            rfid_uid: santri.rfid_uid || ''
        });
    }, [santri]);

    if (!santri) return null;

    const setP = (key: string, val: ProfilValue) => setProfil(prev => ({ ...prev, [key]: val }));
    const getP = (key: string): string => {
        const v = profil[key];
        if (typeof v === 'string') return v;
        if (typeof v === 'number') return String(v);
        return '';
    };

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
        } catch (err: unknown) {
            onError?.(getErrorMessage(err, 'Gagal mengunggah berkas ke R2'));
        } finally {
            setUploadingKey(null);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            const { bahasa_makna_text, riwayat_penyakit_text, alergi_text, ...restProfil } = profil;
            const splitComma = (s?: ProfilValue) => (typeof s === 'string' ? s : '').split(',').map(x => x.trim()).filter(Boolean);
            const cleanProfil = {
                ...restProfil,
                bahasa_makna: splitComma(bahasa_makna_text),
                riwayat_penyakit: splitComma(riwayat_penyakit_text),
                alergi: splitComma(alergi_text),
            };

            const res = await santriService.update(santri.id, {
                ...form,
                tanggal_lahir: form.tanggal_lahir || '-',
                alamat: form.alamat || '-',
                daerah: form.daerah || '-',
                desa: form.desa || '-',
                kelompok: form.kelompok || '-',
                wali: form.wali || '-',
                nomor_whatsapp: form.nomor_whatsapp || '-',
                profil_lengkap: cleanProfil
            });
            onSaved((res?.data as SantriRecord) || { ...santri, ...form, profil_lengkap: cleanProfil });
            onClose();
        } catch (err: unknown) {
            onError?.(getErrorMessage(err, 'Gagal memperbarui data santri'));
        } finally {
            setSaving(false);
        }
    };

    const tabs: { id: EditTab; label: string; icon: React.ComponentType<{ size: number }> }[] = [
        { id: 'identitas', label: 'Identitas', icon: User },
        { id: 'alamat', label: 'Sambung & Alamat', icon: MapPin },
        { id: 'pendidikan', label: 'Pendidikan & Fisik', icon: GraduationCap },
        { id: 'keluarga', label: 'Keluarga & Wali', icon: Users },
        { id: 'berkas', label: 'Berkas R2', icon: FileText },
    ];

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
            title="Edit Data Lengkap Santri"
            size="md"
            footer={
                <>
                    <button type="button" className="btn btn-ghost btn-md" onClick={onClose}>Batal</button>
                    <button type="submit" form="santriEditForm" className="btn btn-primary btn-md" disabled={saving || !!uploadingKey}>
                        <Save size={16} /> {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
                    </button>
                </>
            }
        >
            <form id="santriEditForm" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {/* Compact Header */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', borderRadius: 12, background: 'var(--surface-hover)', border: '1px solid var(--border-light)' }}>
                    <SantriAvatar santri={{ ...santri, profil_lengkap: profil }} size={48} borderRadius={12} objectFit="contain" objectPosition="center" />
                    <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontWeight: 800, fontSize: 14.5, color: 'var(--text-primary)', wordBreak: 'break-word' }}>{form.nama || santri.nama}</div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>Lengkapi biodata di setiap tab lalu klik Simpan Perubahan</div>
                    </div>
                </div>

                {/* Tab Pills */}
                <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 4 }}>
                    {tabs.map(t => {
                        const Icon = t.icon;
                        const active = tab === t.id;
                        return (
                            <button
                                key={t.id}
                                type="button"
                                onClick={() => setTab(t.id)}
                                style={{
                                    padding: '7px 11px',
                                    minHeight: 38,
                                    borderRadius: 999,
                                    fontSize: 12,
                                    fontWeight: active ? 700 : 600,
                                    whiteSpace: 'nowrap',
                                    flexShrink: 0,
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 5,
                                    background: active ? 'var(--primary)' : 'var(--surface-hover)',
                                    color: active ? 'var(--ivory)' : 'var(--text-secondary)',
                                    border: `1px solid ${active ? 'var(--primary)' : 'var(--border)'}`,
                                    cursor: 'pointer'
                                }}
                            >
                                <Icon size={13} /> {t.label}
                            </button>
                        );
                    })}
                </div>

                {tab === 'identitas' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        <div className="grid-2-cols">
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">Nama Lengkap</label>
                                <input required type="text" className="form-input" value={form.nama || ''} onChange={e => setForm((p: SantriEditForm) => ({ ...p, nama: e.target.value }))} />
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">Nama Panggilan</label>
                                <input type="text" className="form-input" value={getP('nama_panggilan')} onChange={e => setP('nama_panggilan', e.target.value)} />
                            </div>
                        </div>
                        <div className="grid-2-cols">
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">Tempat Lahir</label>
                                <input type="text" className="form-input" value={getP('tempat_lahir')} onChange={e => setP('tempat_lahir', e.target.value)} />
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">Tanggal Lahir</label>
                                <input type="date" className="form-input" value={form.tanggal_lahir || ''} onChange={e => setForm((p: SantriEditForm) => ({ ...p, tanggal_lahir: e.target.value }))} />
                            </div>
                        </div>
                        <div className="grid-2-cols">
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">Jenis Kelamin</label>
                                <select className="form-input" value={getP('jenis_kelamin') || 'laki-laki'} onChange={e => setP('jenis_kelamin', e.target.value)}>
                                    <option value="laki-laki">Laki-laki</option>
                                    <option value="perempuan">Perempuan</option>
                                </select>
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">Status Menikah</label>
                                <select className="form-input" value={getP('status_menikah') || 'belum_menikah'} onChange={e => setP('status_menikah', e.target.value)}>
                                    <option value="belum_menikah">Belum Menikah</option>
                                    <option value="menikah">Menikah</option>
                                </select>
                            </div>
                        </div>
                        <div className="grid-2-cols">
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">NIK</label>
                                <input type="text" className="form-input" value={getP('nomor_identitas')} onChange={e => setP('nomor_identitas', e.target.value)} />
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">No. Kartu Keluarga (KK)</label>
                                <input type="text" className="form-input" value={getP('kartu_keluarga')} onChange={e => setP('kartu_keluarga', e.target.value)} />
                            </div>
                        </div>
                        <div className="grid-2-cols">
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">Golongan Darah</label>
                                <input type="text" className="form-input" placeholder="A / B / AB / O" value={getP('golongan_darah')} onChange={e => setP('golongan_darah', e.target.value)} />
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">Bahasa Keseharian</label>
                                <input type="text" className="form-input" placeholder="Indonesia, Jawa..." value={getP('bahasa_keseharian')} onChange={e => setP('bahasa_keseharian', e.target.value)} />
                            </div>
                        </div>
                        <div className="grid-2-cols">
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">Anak Ke-</label>
                                <input type="number" className="form-input" value={getP('anak_ke')} onChange={e => setP('anak_ke', e.target.value)} />
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">Jumlah Saudara</label>
                                <input type="number" className="form-input" value={getP('jumlah_saudara')} onChange={e => setP('jumlah_saudara', e.target.value)} />
                            </div>
                        </div>
                        <div className="grid-2-cols">
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">Bahasa Makna (pisahkan koma)</label>
                                <input type="text" className="form-input" placeholder="Indonesia, Jawa" value={getP('bahasa_makna_text')} onChange={e => setP('bahasa_makna_text', e.target.value)} />
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">RFID Card UID</label>
                                <input type="text" className="form-input" placeholder="Tap kartu RFID / ketik UID" value={form.rfid_uid || ''} onChange={e => setForm((p: SantriEditForm) => ({ ...p, rfid_uid: e.target.value }))} />
                            </div>
                        </div>
                    </div>
                )}

                {tab === 'alamat' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        <div className="grid-2-cols">
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">Daerah Sambung</label>
                                <input type="text" className="form-input" value={form.daerah || ''} onChange={e => setForm((p: SantriEditForm) => ({ ...p, daerah: e.target.value }))} />
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">Desa Sambung</label>
                                <input type="text" className="form-input" value={form.desa || ''} onChange={e => setForm((p: SantriEditForm) => ({ ...p, desa: e.target.value }))} />
                            </div>
                        </div>
                        <div className="grid-2-cols">
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">Kelompok Sambung</label>
                                <input type="text" className="form-input" value={form.kelompok || ''} onChange={e => setForm((p: SantriEditForm) => ({ ...p, kelompok: e.target.value }))} />
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">No. HP / WA Santri</label>
                                <input type="text" className="form-input" value={form.no_hp_santri || ''} onChange={e => setForm((p: SantriEditForm) => ({ ...p, no_hp_santri: e.target.value }))} />
                            </div>
                        </div>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label">Alamat Lengkap</label>
                            <textarea rows={2} className="form-input" value={form.alamat || ''} onChange={e => setForm((p: SantriEditForm) => ({ ...p, alamat: e.target.value }))} />
                        </div>
                        <div className="grid-2-cols">
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">RT / RW</label>
                                <div style={{ display: 'flex', gap: 8 }}>
                                    <input type="text" className="form-input" placeholder="RT" value={getP('rt')} onChange={e => setP('rt', e.target.value)} />
                                    <input type="text" className="form-input" placeholder="RW" value={getP('rw')} onChange={e => setP('rw', e.target.value)} />
                                </div>
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">Kode Pos</label>
                                <input type="text" className="form-input" value={getP('kode_pos')} onChange={e => setP('kode_pos', e.target.value)} />
                            </div>
                        </div>
                    </div>
                )}

                {tab === 'pendidikan' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        <div className="grid-2-cols">
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">Status Pelajar</label>
                                <select className="form-input" value={getP('status_pelajar') || 'tidak'} onChange={e => setP('status_pelajar', e.target.value)}>
                                    <option value="pelajar">Masih Pelajar / Mahasiswa</option>
                                    <option value="lulus">Sudah Lulus</option>
                                    <option value="tidak">Tidak Sekolah</option>
                                </select>
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">Jenjang Pendidikan</label>
                                <input type="text" className="form-input" placeholder="SMA / SMK / S1" value={getP('jenjang_pendidikan')} onChange={e => setP('jenjang_pendidikan', e.target.value)} />
                            </div>
                        </div>
                        <div className="grid-2-cols">
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">Instansi / Sekolah</label>
                                <input type="text" className="form-input" value={getP('nama_instansi_pendidikan')} onChange={e => setP('nama_instansi_pendidikan', e.target.value)} />
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">Jurusan</label>
                                <input type="text" className="form-input" value={getP('jurusan_pendidikan')} onChange={e => setP('jurusan_pendidikan', e.target.value)} />
                            </div>
                        </div>
                        <div className="grid-2-cols">
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">Tinggi / Berat Badan</label>
                                <div style={{ display: 'flex', gap: 8 }}>
                                    <input type="number" className="form-input" placeholder="cm" value={getP('tinggi_badan')} onChange={e => setP('tinggi_badan', e.target.value)} />
                                    <input type="number" className="form-input" placeholder="kg" value={getP('berat_badan')} onChange={e => setP('berat_badan', e.target.value)} />
                                </div>
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">Ukuran Baju / Songkok</label>
                                <div style={{ display: 'flex', gap: 8 }}>
                                    <input type="text" className="form-input" placeholder="Baju (L)" value={getP('ukuran_baju')} onChange={e => setP('ukuran_baju', e.target.value)} />
                                    <input type="text" className="form-input" placeholder="Songkok (7)" value={getP('ukuran_songkok')} onChange={e => setP('ukuran_songkok', e.target.value)} />
                                </div>
                            </div>
                        </div>
                        <div className="grid-2-cols">
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">Hobi</label>
                                <input type="text" className="form-input" value={getP('hobi')} onChange={e => setP('hobi', e.target.value)} />
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">Keahlian</label>
                                <input type="text" className="form-input" value={getP('keahlian')} onChange={e => setP('keahlian', e.target.value)} />
                            </div>
                        </div>
                        <div className="grid-2-cols">
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">Riwayat Penyakit (koma)</label>
                                <input type="text" className="form-input" placeholder="Tidak ada" value={getP('riwayat_penyakit_text')} onChange={e => setP('riwayat_penyakit_text', e.target.value)} />
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">Alergi (koma)</label>
                                <input type="text" className="form-input" placeholder="Tidak ada" value={getP('alergi_text')} onChange={e => setP('alergi_text', e.target.value)} />
                            </div>
                        </div>
                    </div>
                )}

                {tab === 'keluarga' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        <div className="grid-2-cols">
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">Nama Ayah</label>
                                <input type="text" className="form-input" value={getP('ayah_nama')} onChange={e => setP('ayah_nama', e.target.value)} />
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">No. HP Ayah</label>
                                <input type="text" className="form-input" value={getP('ayah_hp')} onChange={e => setP('ayah_hp', e.target.value)} />
                            </div>
                        </div>
                        <div className="grid-2-cols">
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">Nama Ibu</label>
                                <input type="text" className="form-input" value={getP('ibu_nama')} onChange={e => setP('ibu_nama', e.target.value)} />
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">No. HP Ibu</label>
                                <input type="text" className="form-input" value={getP('ibu_hp')} onChange={e => setP('ibu_hp', e.target.value)} />
                            </div>
                        </div>
                        <div className="grid-2-cols">
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">Wali / Penanggung Jawab</label>
                                <input type="text" className="form-input" value={form.wali || ''} onChange={e => setForm((p: SantriEditForm) => ({ ...p, wali: e.target.value }))} />
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">WhatsApp Wali</label>
                                <input type="text" className="form-input" value={form.nomor_whatsapp || ''} onChange={e => setForm((p: SantriEditForm) => ({ ...p, nomor_whatsapp: e.target.value }))} />
                            </div>
                        </div>
                        <div className="grid-2-cols">
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">Bank (Opsional)</label>
                                <input type="text" className="form-input" value={getP('nama_bank')} onChange={e => setP('nama_bank', e.target.value)} />
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">No. Rekening</label>
                                <input type="text" className="form-input" value={getP('nomor_rekening')} onChange={e => setP('nomor_rekening', e.target.value)} />
                            </div>
                        </div>
                    </div>
                )}

                {tab === 'berkas' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {berkasFields.map((bf) => {
                            const currentUrl = resolveMediaUrl(getP(bf.key));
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
                                                    onClick={() => setP(bf.key, '')}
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
                )}
            </form>
        </Modal>
    );
};
