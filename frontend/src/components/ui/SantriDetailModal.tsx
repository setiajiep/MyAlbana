import React, { useState } from 'react';
import { Modal } from './Modal';
import { Badge } from './Badge';
import { statusBadge, statusLabel } from '../../utils/badge';
import { Edit, Phone, Mail, MapPin, User, GraduationCap, HeartPulse, Users, ExternalLink, FileText } from 'lucide-react';
import { SantriAvatar } from './SantriAvatar';
import { resolveMediaUrl, resolveSantriPhotoUrl } from '../../utils/media';

import type { SantriMediaSource } from '../../utils/media';

export interface SantriRecord extends SantriMediaSource {
    id: number;
    nama: string;
    status?: string;
    daerah?: string;
    desa?: string;
    kelompok?: string | null;
    tanggal_lahir?: string;
    alamat?: string;
    wali?: string;
    no_hp_santri?: string;
    no_hp_wali?: string;
    nomor_whatsapp?: string | null;
    rfid_uid?: string | null;
    kode_akses?: string | null;
    email?: string | null;
    [key: string]: unknown;
}

interface SantriDetailModalProps {
    santri: SantriRecord | null;
    onClose: () => void;
    onEdit?: (santri: SantriRecord) => void;
}

type DetailTab = 'identitas' | 'alamat' | 'pendidikan' | 'keluarga' | 'berkas';

const formatWaUrl = (raw?: string) => {
    if (!raw) return null;
    const digits = String(raw).replace(/\D/g, '');
    if (!digits) return null;
    const normalized = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
    return `https://wa.me/${normalized}`;
};

const parseProfil = (raw: unknown): Record<string, string | undefined> => {
    if (!raw) return {};
    if (typeof raw === 'object') return raw as Record<string, string | undefined>;
    if (typeof raw === 'string') {
        try {
            return (JSON.parse(raw) as Record<string, string | undefined>) || {};
        } catch {
            return {};
        }
    }
    return {};
};

const formatValue = (v: unknown): string => {
    if (v === null || v === undefined || v === '') return '-';
    if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') return String(v);
    if (Array.isArray(v)) {
        const items = v.flatMap((item) => {
            if (item && typeof item === 'object' && !Array.isArray(item) && Object.keys(item).length === 1 && 's' in item) {
                return [];
            }
            const str = formatValue(item);
            return str === '-' ? [] : [str];
        });
        return items.length > 0 ? items.join(', ') : '-';
    }
    if (typeof v === 'object') {
        if ('s' in (v as Record<string, unknown>) && Object.keys(v as object).length === 1) return '-';
        return Object.values(v as Record<string, unknown>)
            .map(formatValue)
            .filter((s) => s !== '-')
            .join(', ') || '-';
    }
    return '-';
};

const FieldRow: React.FC<{ label: string; value?: unknown }> = ({ label, value }) => (
    <div>
        <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 700 }}>{label}</div>
        <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)', wordBreak: 'break-word' }}>
            {React.isValidElement(value) ? value : formatValue(value)}
        </div>
    </div>
);

export const SantriDetailModal: React.FC<SantriDetailModalProps> = ({ santri, onClose, onEdit }) => {
    const [tab, setTab] = useState<DetailTab>('identitas');

    if (!santri) return null;

    const p = parseProfil(santri.profil_lengkap);

    const tglLahir = santri.tanggal_lahir ? String(santri.tanggal_lahir).split('T')[0] : '-';
    const ttl = [p.tempat_lahir, tglLahir !== '-' ? tglLahir : ''].filter(Boolean).join(', ') || '-';
    const bahasaMakna = Array.isArray(p.bahasa_makna) && p.bahasa_makna.length > 0 ? p.bahasa_makna.join(', ') : '-';
    const penyakit = Array.isArray(p.riwayat_penyakit) && p.riwayat_penyakit.length > 0 ? p.riwayat_penyakit.join(', ') : 'Tidak ada';
    const alergi = Array.isArray(p.alergi) && p.alergi.length > 0 ? p.alergi.join(', ') : 'Tidak ada';
    const rtRw = [p.rt ? `RT ${p.rt}` : '', p.rw ? `RW ${p.rw}` : ''].filter(Boolean).join(' / ');
    const fullAlamat = [santri.alamat, rtRw, p.kode_pos ? `Kode Pos ${p.kode_pos}` : ''].filter(Boolean).join(', ');
    const hpSantri = santri.no_hp_santri || '';
    const hpWali = santri.nomor_whatsapp || santri.no_hp_wali || '';
    const photoUrl = resolveSantriPhotoUrl(santri);
    const berkasList = [
        { label: 'Pas Foto Santri', url: photoUrl },
        { label: 'Scan KTP / Kartu Identitas', url: resolveMediaUrl(p.berkas_ktp_url) },
        { label: 'Scan Kartu Keluarga (KK)', url: resolveMediaUrl(p.berkas_kk_url) },
        { label: 'Berkas Pendukung Lainnya', url: resolveMediaUrl(p.berkas_lain_url) }
    ].filter((b): b is { label: string; url: string } => Boolean(b.url));

    const tabs: { id: DetailTab; label: string; icon: React.ComponentType<{ size: number }> }[] = [
        { id: 'identitas', label: 'Identitas', icon: User },
        { id: 'alamat', label: 'Sambung & Alamat', icon: MapPin },
        { id: 'pendidikan', label: 'Pendidikan & Fisik', icon: GraduationCap },
        { id: 'keluarga', label: 'Keluarga & Wali', icon: Users },
        { id: 'berkas', label: `Berkas (${berkasList.length})`, icon: FileText },
    ];

    return (
        <Modal
            isOpen={!!santri}
            onClose={onClose}
            title="Detail Profil Santri"
            size="md"
            footer={
                <>
                    {onEdit && (
                        <button
                            type="button"
                            className="btn btn-secondary btn-md"
                            onClick={() => {
                                const target = santri;
                                onClose();
                                onEdit(target);
                            }}
                        >
                            <Edit size={15} /> Edit Profil
                        </button>
                    )}
                    <button type="button" className="btn btn-primary btn-md" onClick={onClose}>Tutup</button>
                </>
            }
        >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {/* Hero Profile Header */}
                <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 16,
                    padding: '14px',
                    borderRadius: 16,
                    background: 'var(--surface-hover)',
                    border: '1px solid var(--border-light)',
                    flexWrap: 'wrap'
                }}>
                    {photoUrl ? (
                        <a href={photoUrl} target="_blank" rel="noopener noreferrer" title="Lihat foto ukuran penuh" style={{ display: 'block', flexShrink: 0 }}>
                            <SantriAvatar santri={santri} width={88} height={110} size={88} borderRadius={14} objectFit="contain" objectPosition="center" />
                        </a>
                    ) : (
                        <SantriAvatar santri={santri} width={88} height={110} size={88} borderRadius={14} objectFit="contain" objectPosition="center" />
                    )}
                    <div style={{ minWidth: 0, flex: '1 1 200px' }}>
                        <div style={{ fontWeight: 800, fontSize: 18, color: 'var(--text-primary)', lineHeight: 1.3, wordBreak: 'break-word' }}>
                            {santri.nama}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
                            <Badge variant={statusBadge(santri.status || 'aktif')}>
                                {statusLabel(santri.status || 'aktif')}
                            </Badge>
                            {p.nama_panggilan && (
                                <span style={{ fontSize: 12.5, color: 'var(--text-secondary)', fontWeight: 600 }}>
                                    Panggilan: {p.nama_panggilan}
                                </span>
                            )}
                        </div>
                        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 8, fontSize: 12.5, color: 'var(--text-muted)' }}>
                            {santri.daerah && santri.daerah !== '-' && (
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                    <MapPin size={13} style={{ color: 'var(--primary)' }} /> {[santri.desa !== '-' ? santri.desa : '', santri.daerah].filter(Boolean).join(', ')}
                                </span>
                            )}
                            {(hpSantri || (hpWali && hpWali !== '-')) && (
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                    <Phone size={13} style={{ color: 'var(--primary)' }} /> {hpSantri || hpWali}
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                {/* Scrollable Tabs */}
                <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 4, WebkitOverflowScrolling: 'touch' }}>
                    {tabs.map((t) => {
                        const Icon = t.icon;
                        const active = tab === t.id;
                        return (
                            <button
                                key={t.id}
                                type="button"
                                onClick={() => setTab(t.id)}
                                style={{
                                    padding: '7px 12px',
                                    minHeight: 38,
                                    borderRadius: 999,
                                    fontSize: 12.5,
                                    fontWeight: active ? 700 : 600,
                                    whiteSpace: 'nowrap',
                                    flexShrink: 0,
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 6,
                                    background: active ? 'var(--primary)' : 'var(--surface-hover)',
                                    color: active ? 'var(--ivory)' : 'var(--text-secondary)',
                                    border: `1px solid ${active ? 'var(--primary)' : 'var(--border)'}`,
                                    transition: 'var(--transition)'
                                }}
                            >
                                <Icon size={14} /> {t.label}
                            </button>
                        );
                    })}
                </div>

                {/* Tab Content */}
                <div style={{
                    padding: 16,
                    borderRadius: 14,
                    background: 'var(--surface-hover)',
                    border: '1px solid var(--border-light)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12
                }}>
                    {tab === 'identitas' && (
                        <>
                            <div className="grid-2-cols" style={{ gap: 12 }}>
                                <FieldRow label="Tempat & Tanggal Lahir" value={ttl} />
                                <FieldRow label="Jenis Kelamin" value={p.jenis_kelamin ? String(p.jenis_kelamin).replace('-', ' ') : '-'} />
                                <FieldRow label={p.jenis_identitas ? String(p.jenis_identitas).toUpperCase() : 'NIK'} value={p.nomor_identitas} />
                                <FieldRow label="No. Kartu Keluarga" value={p.kartu_keluarga} />
                                <FieldRow label="Golongan Darah" value={p.golongan_darah} />
                                <FieldRow
                                    label="Tinggi / Berat Badan"
                                    value={(p.tinggi_badan || p.berat_badan) ? `${p.tinggi_badan || '-'} cm / ${p.berat_badan || '-'} kg` : '-'}
                                />
                                <FieldRow
                                    label="Anak ke / Saudara"
                                    value={(p.anak_ke || p.jumlah_saudara) ? `Anak ke-${p.anak_ke || '-'} dari ${p.jumlah_saudara || '-'}` : '-'}
                                />
                                <FieldRow label="Status Menikah" value={p.status_menikah ? String(p.status_menikah).replace('_', ' ') : '-'} />
                            </div>
                            <div className="grid-2-cols" style={{ gap: 12 }}>
                                <FieldRow label="Bahasa Keseharian" value={p.bahasa_keseharian} />
                                <FieldRow label="Bahasa Makna" value={bahasaMakna} />
                            </div>
                            {(p.berkas_ktp_url || p.berkas_kk_url || p.berkas_lain_url) && (
                                <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: 10 }}>
                                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 700, marginBottom: 6 }}>
                                        Berkas Pendukung (R2)
                                    </div>
                                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                        {[
                                            { label: 'Scan KTP / Identitas', url: resolveMediaUrl(p.berkas_ktp_url) },
                                            { label: 'Scan Kartu Keluarga', url: resolveMediaUrl(p.berkas_kk_url) },
                                            { label: 'Berkas Lainnya', url: resolveMediaUrl(p.berkas_lain_url) }
                                        ].filter(b => b.url).map(b => (
                                            <a
                                                key={b.label}
                                                href={b.url!}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="btn btn-ghost btn-sm"
                                                style={{
                                                    height: 34, padding: '0 10px', fontSize: 12, fontWeight: 700,
                                                    border: '1px solid var(--border)', borderRadius: 8,
                                                    background: 'var(--surface)', color: 'var(--primary)',
                                                    display: 'inline-flex', alignItems: 'center', gap: 6
                                                }}
                                            >
                                                <ExternalLink size={13} /> {b.label}
                                            </a>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </>
                    )}

                    {tab === 'alamat' && (
                        <>
                            <div className="grid-2-cols" style={{ gap: 12 }}>
                                <FieldRow label="Daerah Sambung" value={santri.daerah} />
                                <FieldRow label="Desa Sambung" value={santri.desa} />
                                <FieldRow label="Kelompok Sambung" value={santri.kelompok} />
                                <FieldRow
                                    label="Email"
                                    value={santri.email ? (
                                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                                            <Mail size={13} style={{ color: 'var(--primary)' }} /> {santri.email}
                                        </span>
                                    ) : '-'}
                                />
                            </div>
                            <FieldRow label="Alamat Lengkap" value={fullAlamat || '-'} />
                            <FieldRow
                                label="No. HP / WhatsApp Santri"
                                value={hpSantri && formatWaUrl(hpSantri) ? (
                                    <a
                                        href={formatWaUrl(hpSantri) || undefined}
                                        target="_blank"
                                        rel="noreferrer"
                                        style={{ color: 'var(--primary)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 5 }}
                                    >
                                        <Phone size={13} /> {hpSantri}
                                    </a>
                                ) : (hpSantri || '-')}
                            />
                        </>
                    )}

                    {tab === 'pendidikan' && (
                        <>
                            <div className="grid-2-cols" style={{ gap: 12 }}>
                                <FieldRow label="Status Pelajar" value={p.status_pelajar ? String(p.status_pelajar).replace('_', ' ') : '-'} />
                                <FieldRow label="Jenjang Pendidikan" value={p.jenjang_pendidikan} />
                                <FieldRow label="Instansi / Sekolah" value={p.nama_instansi_pendidikan} />
                                <FieldRow label="Jurusan" value={p.jurusan_pendidikan} />
                                <FieldRow label="Hobi" value={p.hobi} />
                                <FieldRow label="Keahlian" value={p.keahlian} />
                                <FieldRow label="Ukuran Baju" value={p.ukuran_baju} />
                                <FieldRow label="Ukuran Songkok" value={p.ukuran_songkok} />
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 6, borderTop: '1px solid var(--border-light)' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, color: 'var(--primary)' }}>
                                    <HeartPulse size={14} /> Kesehatan
                                </div>
                                <div className="grid-2-cols" style={{ gap: 12 }}>
                                    <FieldRow label="Riwayat Penyakit" value={penyakit} />
                                    <FieldRow label="Alergi" value={alergi} />
                                </div>
                            </div>
                        </>
                    )}

                    {tab === 'keluarga' && (
                        <>
                            <div className="grid-2-cols" style={{ gap: 12 }}>
                                <FieldRow label="Nama Ayah" value={p.ayah_nama} />
                                <FieldRow
                                    label="No. HP Ayah"
                                    value={p.ayah_hp && formatWaUrl(p.ayah_hp) ? (
                                        <a href={formatWaUrl(p.ayah_hp) || undefined} target="_blank" rel="noreferrer" style={{ color: 'var(--primary)', fontWeight: 700 }}>
                                            {p.ayah_hp}
                                        </a>
                                    ) : (p.ayah_hp || '-')}
                                />
                                <FieldRow label="Nama Ibu" value={p.ibu_nama} />
                                <FieldRow
                                    label="No. HP Ibu"
                                    value={p.ibu_hp && formatWaUrl(p.ibu_hp) ? (
                                        <a href={formatWaUrl(p.ibu_hp) || undefined} target="_blank" rel="noreferrer" style={{ color: 'var(--primary)', fontWeight: 700 }}>
                                            {p.ibu_hp}
                                        </a>
                                    ) : (p.ibu_hp || '-')}
                                />
                            </div>
                            <div className="grid-2-cols" style={{ gap: 12, paddingTop: 6, borderTop: '1px solid var(--border-light)' }}>
                                <FieldRow label="Wali / Penanggung Jawab" value={santri.wali || p.penanggung_jawab} />
                                <FieldRow
                                    label="WhatsApp Wali"
                                    value={hpWali && formatWaUrl(hpWali) ? (
                                        <a href={formatWaUrl(hpWali) || undefined} target="_blank" rel="noreferrer" style={{ color: 'var(--primary)', fontWeight: 700 }}>
                                            {hpWali}
                                        </a>
                                    ) : (hpWali || '-')}
                                />
                            </div>
                            {(p.nama_bank || p.nomor_rekening) && (
                                <div className="grid-2-cols" style={{ gap: 12, paddingTop: 6, borderTop: '1px solid var(--border-light)' }}>
                                    <FieldRow label="Bank" value={p.nama_bank} />
                                    <FieldRow label="No. Rekening" value={p.nomor_rekening ? `${p.nomor_rekening}${p.pemilik_rekening ? ` (${p.pemilik_rekening})` : ''}` : '-'} />
                                </div>
                            )}
                        </>
                    )}

                    {tab === 'berkas' && (
                        berkasList.length === 0 ? (
                            <div style={{ textAlign: 'center', padding: '20px 10px', color: 'var(--text-muted)', fontSize: 13 }}>
                                Belum ada foto atau scan berkas R2 yang diunggah untuk santri ini.
                            </div>
                        ) : (
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))', gap: 12 }}>
                                {berkasList.map((b) => {
                                    const isPdf = b.url.toLowerCase().endsWith('.pdf');
                                    return (
                                        <div key={b.label} style={{
                                            borderRadius: 12,
                                            background: 'var(--surface)',
                                            border: '1px solid var(--border)',
                                            overflow: 'hidden',
                                            display: 'flex',
                                            flexDirection: 'column'
                                        }}>
                                            <div style={{ height: 160, background: 'var(--surface-hover)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                                                {isPdf ? (
                                                    <FileText size={36} style={{ color: 'var(--primary)' }} />
                                                ) : (
                                                    <img src={b.url} alt={b.label} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                                                )}
                                            </div>
                                            <div style={{ padding: '10px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                                                <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)' }}>{b.label}</span>
                                                <a
                                                    href={b.url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="btn btn-ghost btn-sm"
                                                    style={{ height: 32, padding: '0 8px', fontSize: 11.5, border: '1px solid var(--border)', borderRadius: 8, color: 'var(--primary)' }}
                                                >
                                                    <ExternalLink size={12} /> Buka
                                                </a>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )
                    )}
                </div>
            </div>
        </Modal>
    );
};
