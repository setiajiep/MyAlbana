import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { UserCheck, Copy, Check, Plus, Trash2, Link2, Unlink, Clock, Wifi, Printer } from 'lucide-react';
import { GuruLabelPrintModal } from '../../components/absensi/GuruLabelPrintModal';
import { useAuth } from '../../contexts/AuthContext';
import { hasAdminAccess } from '../../utils/permissions';
import { absensiGuruService } from '../../services/services';
import { sesiService } from '../../services/sesiService';
import { useToast } from '../../hooks/useToast';
import { ToastContainer } from '../../components/ui/Toast';
import { Badge } from '../../components/ui/Badge';
import { LoadingSpinner, EmptyState } from '../../components/ui/LoadingSpinner';
import { getErrorMessage } from '../../utils/error';

interface SummaryRow {
    guru_id: number;
    nama_guru: string;
    rfid_uid: string | null;
    hadir: number;
    tepat_waktu: number;
    terlambat: number;
    pengganti: number;
    izin: number;
    sakit: number;
    alfa: number;
    total_jadwal: number;
}

interface AbsensiGuruRecord {
    id: number;
    guru_id: number;
    nama_guru: string;
    sesi_id: number;
    nama_sesi: string;
    tanggal: string;
    status: 'hadir' | 'izin' | 'sakit' | 'alfa';
    waktu_absen: string | null;
    keterangan_waktu: string | null;
    menit_terlambat: number | null;
    sesuai_jadwal: number;
    catatan: string | null;
}

interface GuruCardItem {
    id: number;
    nama: string;
    email?: string;
    nomor_whatsapp?: string | null;
    rfid_uid: string | null;
    user_status?: string;
}

interface SesiItem {
    id: number;
    nama_sesi: string;
    jam_mulai: string;
    jam_selesai: string;
    aktif: number;
}

const STATUS_META: Record<string, { label: string; variant: 'success' | 'warning' | 'info' | 'error' | 'neutral' }> = {
    hadir: { label: 'Hadir', variant: 'success' },
    izin: { label: 'Izin', variant: 'warning' },
    sakit: { label: 'Sakit', variant: 'info' },
    alfa: { label: 'Alfa', variant: 'error' },
};

function currentWibMonth(): string {
    const wib = new Date(Date.now() + 7 * 60 * 60 * 1000);
    return wib.toISOString().slice(0, 7);
}

function currentWibDate(): string {
    const wib = new Date(Date.now() + 7 * 60 * 60 * 1000);
    return wib.toISOString().slice(0, 10);
}

export function AbsensiGuruPage() {
    const { user } = useAuth();
    const canManage = hasAdminAccess(user, 'absensi');
    const { toasts, addToast, removeToast } = useToast();

    const [tab, setTab] = useState<'rekap' | 'manual' | 'kartu'>('rekap');
    const [bulan, setBulan] = useState(currentWibMonth);
    const [loading, setLoading] = useState(true);
    const [copied, setCopied] = useState(false);

    const [summary, setSummary] = useState<SummaryRow[]>([]);
    const [records, setRecords] = useState<AbsensiGuruRecord[]>([]);
    const [cards, setCards] = useState<GuruCardItem[]>([]);
    const [sesiList, setSesiList] = useState<SesiItem[]>([]);

    const [manualForm, setManualForm] = useState({
        guru_id: 0,
        sesi_id: 0,
        tanggal: currentWibDate(),
        status: 'hadir' as 'hadir' | 'izin' | 'sakit' | 'alfa',
        catatan: '',
    });
    const [saving, setSaving] = useState(false);
    const [pairInputs, setPairInputs] = useState<Record<number, string>>({});
    const [pairingId, setPairingId] = useState<number | null>(null);
    const [printModalOpen, setPrintModalOpen] = useState(false);
    const [printIds, setPrintIds] = useState<number[] | undefined>(undefined);

    const loadData = useCallback(async () => {
        setLoading(true);
        try {
            const [res, sRes, cRes] = await Promise.all([
                absensiGuruService.getAll({ bulan }),
                canManage ? sesiService.getAll() : Promise.resolve({ data: [] }),
                canManage ? absensiGuruService.getCards() : Promise.resolve([]),
            ]);
            setSummary(res?.summary || []);
            setRecords(res?.records || []);
            const activeSesi = (sRes?.data || []).filter((s: SesiItem) => s.aktif === 1);
            setSesiList(activeSesi);
            if (canManage) {
                setCards(cRes || []);
                setManualForm((f) => ({
                    ...f,
                    guru_id: f.guru_id || cRes?.[0]?.id || 0,
                    sesi_id: f.sesi_id || activeSesi?.[0]?.id || 0,
                }));
            }
        } catch (err: unknown) {
            addToast('error', getErrorMessage(err, 'Gagal memuat absensi guru'));
        } finally {
            setLoading(false);
        }
    }, [bulan, canManage, addToast]);

    useEffect(() => {
        void loadData();
    }, [loadData]);

    const handleCopyWa = async () => {
        const lines = [
            `*Rekap Absensi Guru — ${bulan}*`,
            '',
            ...summary.map((s) =>
                `- *${s.nama_guru}*: Hadir ${s.hadir} (Tepat ${s.tepat_waktu}, Telat ${s.terlambat}, Pengganti ${s.pengganti}) | Izin ${s.izin} | Sakit ${s.sakit} | Alfa ${s.alfa} | Jadwal ${s.total_jadwal}`
            ),
        ];
        try {
            await navigator.clipboard.writeText(lines.join('\n'));
            setCopied(true);
            addToast('success', 'Rekap absensi guru disalin untuk WhatsApp');
            window.setTimeout(() => setCopied(false), 2000);
        } catch {
            addToast('error', 'Gagal menyalin teks');
        }
    };

    const handleManualSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (!manualForm.guru_id || !manualForm.sesi_id) return;
        setSaving(true);
        try {
            const res = await absensiGuruService.create(manualForm);
            addToast('success', res?.message || 'Absensi guru tersimpan');
            setManualForm((f) => ({ ...f, catatan: '' }));
            await loadData();
            setTab('rekap');
        } catch (err: unknown) {
            addToast('error', getErrorMessage(err, 'Gagal menyimpan absensi guru'));
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteRecord = async (id: number) => {
        if (!confirm('Hapus catatan absensi guru ini?')) return;
        try {
            await absensiGuruService.delete(id);
            addToast('success', 'Catatan dihapus');
            await loadData();
        } catch (err: unknown) {
            addToast('error', getErrorMessage(err, 'Gagal menghapus catatan'));
        }
    };

    const handlePairCard = async (guruId: number) => {
        const uid = (pairInputs[guruId] || '').trim();
        if (!uid) {
            addToast('warning', 'Tap atau ketik UID kartu RFID terlebih dahulu');
            return;
        }
        setPairingId(guruId);
        try {
            const res = await absensiGuruService.pairRfid(guruId, uid);
            addToast('success', res?.message || 'Kartu RFID dipasangkan');
            setPairInputs((p) => ({ ...p, [guruId]: '' }));
            await loadData();
        } catch (err: unknown) {
            addToast('error', getErrorMessage(err, 'Gagal memasangkan kartu RFID'));
        } finally {
            setPairingId(null);
        }
    };

    const handleUnpairCard = async (guru: GuruCardItem) => {
        if (!confirm(`Lepas kartu RFID dari ${guru.nama}?`)) return;
        try {
            await absensiGuruService.unpairRfid(guru.id);
            addToast('success', `Kartu RFID ${guru.nama} dilepas`);
            await loadData();
        } catch (err: unknown) {
            addToast('error', getErrorMessage(err, 'Gagal melepas kartu RFID'));
        }
    };

    return (
        <div className="page-content">
            <ToastContainer toasts={toasts} removeToast={removeToast} />

            <div className="premium-header">
                <div className="premium-header-content">
                    <div className="premium-header-icon-box">
                        <UserCheck size={26} />
                    </div>
                    <div className="premium-header-text">
                        <h1 className="premium-header-title">{canManage ? 'Absensi guru' : 'Kehadiran mengajar saya'}</h1>
                        <p className="premium-header-subtitle">
                            {canManage
                                ? 'Langsung tap kartu RFID di halaman mana saja untuk mencatat kehadiran guru otomatis.'
                                : 'Riwayat kehadiran mengajar Anda berdasarkan tap kartu RFID dan jadwal sesi.'}
                        </p>
                    </div>
                </div>
                <input
                    type="month"
                    className="form-input"
                    aria-label="Pilih bulan rekap"
                    value={bulan}
                    onChange={(e) => setBulan(e.target.value)}
                    style={{ width: 180, minHeight: 44, borderRadius: 12 }}
                />
            </div>

            {canManage && (
                <div style={{ display: 'flex', gap: 8, marginBottom: 18, flexWrap: 'wrap' }}>
                    <button
                        type="button"
                        className={`btn ${tab === 'rekap' ? 'btn-primary' : 'btn-ghost'}`}
                        style={{ minHeight: 42, borderRadius: 12, border: tab === 'rekap' ? 'none' : '1px solid var(--border)' }}
                        onClick={() => setTab('rekap')}
                    >
                        <Clock size={16} /> Rekap &amp; riwayat
                    </button>
                    <button
                        type="button"
                        className={`btn ${tab === 'manual' ? 'btn-primary' : 'btn-ghost'}`}
                        style={{ minHeight: 42, borderRadius: 12, border: tab === 'manual' ? 'none' : '1px solid var(--border)' }}
                        onClick={() => setTab('manual')}
                    >
                        <Plus size={16} /> Input / izin manual
                    </button>
                    <button
                        type="button"
                        className={`btn ${tab === 'kartu' ? 'btn-primary' : 'btn-ghost'}`}
                        style={{ minHeight: 42, borderRadius: 12, border: tab === 'kartu' ? 'none' : '1px solid var(--border)' }}
                        onClick={() => setTab('kartu')}
                    >
                        <Wifi size={16} /> Kartu RFID guru
                    </button>
                </div>
            )}

            {loading ? (
                <LoadingSpinner message="Memuat absensi guru..." />
            ) : tab === 'rekap' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div className="card" style={{ padding: 0, overflow: 'hidden', borderRadius: 16 }}>
                        <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                            <h2 style={{ fontSize: 15, fontWeight: 700, margin: 0 }}>Ringkasan bulan {bulan}</h2>
                            {summary.length > 0 && (
                                <button type="button" className="btn btn-ghost btn-sm" onClick={handleCopyWa} style={{ minHeight: 38, border: '1px solid var(--border)' }}>
                                    {copied ? <Check size={15} /> : <Copy size={15} />}
                                    <span>{copied ? 'Tersalin' : 'Salin rekap WA'}</span>
                                </button>
                            )}
                        </div>
                        <div className="table-wrapper" style={{ border: 'none', borderRadius: 0 }}>
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>Guru</th>
                                        <th style={{ textAlign: 'center' }}>Jadwal</th>
                                        <th style={{ textAlign: 'center' }}>Hadir</th>
                                        <th style={{ textAlign: 'center' }}>Tepat</th>
                                        <th style={{ textAlign: 'center' }}>Telat</th>
                                        <th style={{ textAlign: 'center' }}>Pengganti</th>
                                        <th style={{ textAlign: 'center' }}>Izin/Sakit</th>
                                        <th style={{ textAlign: 'center' }}>Alfa</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {summary.length === 0 ? (
                                        <tr><td colSpan={8}><EmptyState message="Belum ada data guru." /></td></tr>
                                    ) : summary.map((s) => (
                                        <tr key={s.guru_id}>
                                            <td>
                                                <div style={{ fontWeight: 600 }}>{s.nama_guru}</div>
                                                {canManage && !s.rfid_uid && (
                                                    <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>Kartu RFID belum dipasangkan</span>
                                                )}
                                            </td>
                                            <td style={{ textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}>{s.total_jadwal}</td>
                                            <td style={{ textAlign: 'center', fontWeight: 700, color: 'var(--primary)', fontVariantNumeric: 'tabular-nums' }}>{s.hadir}</td>
                                            <td style={{ textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}>{s.tepat_waktu}</td>
                                            <td style={{ textAlign: 'center', fontWeight: s.terlambat > 0 ? 700 : 400, color: s.terlambat > 0 ? '#92400e' : undefined, fontVariantNumeric: 'tabular-nums' }}>{s.terlambat}</td>
                                            <td style={{ textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}>{s.pengganti}</td>
                                            <td style={{ textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}>{s.izin + s.sakit}</td>
                                            <td style={{ textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}>{s.alfa}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <div className="card" style={{ padding: 0, overflow: 'hidden', borderRadius: 16 }}>
                        <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border-light)' }}>
                            <h2 style={{ fontSize: 15, fontWeight: 700, margin: 0 }}>Riwayat kehadiran ({records.length})</h2>
                        </div>
                        <div className="table-wrapper" style={{ border: 'none', borderRadius: 0 }}>
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>Tanggal</th>
                                        <th>Sesi</th>
                                        <th>Guru</th>
                                        <th>Status</th>
                                        <th>Waktu tap</th>
                                        <th>Keterangan</th>
                                        {canManage && <th style={{ textAlign: 'right' }}>Aksi</th>}
                                    </tr>
                                </thead>
                                <tbody>
                                    {records.length === 0 ? (
                                        <tr><td colSpan={canManage ? 7 : 6}><EmptyState message="Belum ada catatan absensi guru bulan ini." /></td></tr>
                                    ) : records.map((r) => {
                                        const meta = STATUS_META[r.status] || { label: r.status, variant: 'neutral' as const };
                                        const isLate = r.status === 'hadir' && r.keterangan_waktu === 'terlambat';
                                        return (
                                            <tr key={r.id}>
                                                <td style={{ whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>{r.tanggal}</td>
                                                <td>{r.nama_sesi}</td>
                                                <td style={{ fontWeight: 600 }}>{r.nama_guru}</td>
                                                <td>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                                        <Badge variant={isLate ? 'warning' : meta.variant}>
                                                            {isLate ? `Terlambat${r.menit_terlambat ? ` ${r.menit_terlambat} mnt` : ''}` : meta.label}
                                                        </Badge>
                                                        {!r.sesuai_jadwal && (
                                                            <Badge variant="info">Pengganti</Badge>
                                                        )}
                                                    </div>
                                                </td>
                                                <td style={{ fontVariantNumeric: 'tabular-nums', color: 'var(--text-secondary)' }}>
                                                    {r.waktu_absen ? `${r.waktu_absen} WIB` : '-'}
                                                </td>
                                                <td style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>{r.catatan || '-'}</td>
                                                {canManage && (
                                                    <td style={{ textAlign: 'right' }}>
                                                        <button
                                                            type="button"
                                                            className="btn btn-ghost btn-sm"
                                                            aria-label="Hapus catatan"
                                                            onClick={() => handleDeleteRecord(r.id)}
                                                            style={{ color: 'var(--error)', minHeight: 36 }}
                                                        >
                                                            <Trash2 size={15} />
                                                        </button>
                                                    </td>
                                                )}
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            ) : tab === 'manual' && canManage ? (
                <div className="card" style={{ padding: 20, maxWidth: 560, borderRadius: 16 }}>
                    <h2 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 14px' }}>Input / koreksi absensi guru</h2>
                    <form onSubmit={handleManualSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                        <div className="form-group">
                            <label className="form-label" htmlFor="ag-guru">Guru</label>
                            <select id="ag-guru" className="form-input" style={{ minHeight: 44 }} value={manualForm.guru_id} onChange={(e) => setManualForm((f) => ({ ...f, guru_id: Number(e.target.value) }))} required>
                                {cards.map((g) => <option key={g.id} value={g.id}>{g.nama}</option>)}
                            </select>
                        </div>
                        <div className="grid-2-cols" style={{ gap: 12 }}>
                            <div className="form-group">
                                <label className="form-label" htmlFor="ag-tanggal">Tanggal</label>
                                <input id="ag-tanggal" type="date" className="form-input" style={{ minHeight: 44 }} value={manualForm.tanggal} onChange={(e) => setManualForm((f) => ({ ...f, tanggal: e.target.value }))} required />
                            </div>
                            <div className="form-group">
                                <label className="form-label" htmlFor="ag-sesi">Sesi</label>
                                <select id="ag-sesi" className="form-input" style={{ minHeight: 44 }} value={manualForm.sesi_id} onChange={(e) => setManualForm((f) => ({ ...f, sesi_id: Number(e.target.value) }))} required>
                                    {sesiList.map((s) => <option key={s.id} value={s.id}>{s.nama_sesi} ({s.jam_mulai})</option>)}
                                </select>
                            </div>
                        </div>
                        <div className="form-group">
                            <label className="form-label" htmlFor="ag-status">Status</label>
                            <select id="ag-status" className="form-input" style={{ minHeight: 44 }} value={manualForm.status} onChange={(e) => setManualForm((f) => ({ ...f, status: e.target.value as 'hadir' | 'izin' | 'sakit' | 'alfa' }))}>
                                <option value="hadir">Hadir</option>
                                <option value="izin">Izin</option>
                                <option value="sakit">Sakit</option>
                                <option value="alfa">Alfa</option>
                            </select>
                        </div>
                        <div className="form-group">
                            <label className="form-label" htmlFor="ag-catatan">Catatan (opsional)</label>
                            <input id="ag-catatan" className="form-input" style={{ minHeight: 44 }} placeholder="Contoh: Badal Ust. Zurdan" value={manualForm.catatan} onChange={(e) => setManualForm((f) => ({ ...f, catatan: e.target.value }))} />
                        </div>
                        <button type="submit" className="btn btn-primary" disabled={saving} style={{ minHeight: 44, borderRadius: 12 }}>
                            {saving ? 'Menyimpan...' : 'Simpan absensi'}
                        </button>
                    </form>
                </div>
            ) : tab === 'kartu' && canManage ? (
                <div className="card" style={{ padding: 0, overflow: 'hidden', borderRadius: 16 }}>
                    <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                        <div>
                            <h2 style={{ fontSize: 15, fontWeight: 700, margin: 0 }}>Pasangkan kartu RFID guru</h2>
                            <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', margin: '4px 0 0' }}>
                                Klik kolom input lalu tap kartu RFID guru. Sistem memastikan kartu tidak bentrok dengan kartu santri.
                            </p>
                        </div>
                        {cards.length > 0 && (
                            <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() => { setPrintIds(undefined); setPrintModalOpen(true); }}
                                style={{ minHeight: 40, borderRadius: 10 }}
                            >
                                <Printer size={15} /> Cetak semua label
                            </button>
                        )}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                        {cards.map((g) => (
                            <div
                                key={g.id}
                                style={{
                                    padding: '14px 18px',
                                    borderBottom: '1px solid var(--border-light)',
                                    display: 'flex',
                                    flexWrap: 'wrap',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    gap: 12,
                                }}
                            >
                                <div>
                                    <div style={{ fontWeight: 700, fontSize: 14.5 }}>{g.nama}</div>
                                    <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                                        {g.rfid_uid ? `Kartu aktif: ${g.rfid_uid}` : 'Belum ada kartu terpasang'}
                                    </div>
                                </div>
                                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                                    <input
                                        className="form-input"
                                        placeholder="Tap kartu RFID..."
                                        value={pairInputs[g.id] || ''}
                                        onChange={(e) => setPairInputs((p) => ({ ...p, [g.id]: e.target.value }))}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                                e.preventDefault();
                                                void handlePairCard(g.id);
                                            }
                                        }}
                                        style={{ width: 190, minHeight: 40, borderRadius: 10 }}
                                    />
                                    <button
                                        type="button"
                                        className="btn btn-primary btn-sm"
                                        disabled={pairingId === g.id}
                                        onClick={() => handlePairCard(g.id)}
                                        style={{ minHeight: 40, borderRadius: 10 }}
                                    >
                                        <Link2 size={15} /> {pairingId === g.id ? 'Menyimpan...' : 'Pasangkan'}
                                    </button>
                                    <button
                                        type="button"
                                        className="btn btn-ghost btn-sm"
                                        onClick={() => { setPrintIds([g.id]); setPrintModalOpen(true); }}
                                        style={{ minHeight: 40, borderRadius: 10, border: '1px solid var(--border)' }}
                                    >
                                        <Printer size={15} /> Cetak
                                    </button>
                                    {g.rfid_uid && (
                                        <button
                                            type="button"
                                            className="btn btn-ghost btn-sm"
                                            onClick={() => handleUnpairCard(g)}
                                            style={{ minHeight: 40, borderRadius: 10, color: 'var(--error)', border: '1px solid var(--border)' }}
                                        >
                                            <Unlink size={15} /> Lepas
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            ) : null}

            <GuruLabelPrintModal
                isOpen={printModalOpen}
                onClose={() => setPrintModalOpen(false)}
                items={cards}
                initialSelectedIds={printIds}
            />
        </div>
    );
}
