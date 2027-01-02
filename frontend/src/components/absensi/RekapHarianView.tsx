import { useMemo, useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { LoadingSpinner } from '../ui/LoadingSpinner';
import type { RekapHarianResponse, RekapHarianSesiCol } from '../../types/models';

type StatusKey = 'hadir' | 'izin' | 'sakit' | 'alfa' | 'cuti';
type RowFilter = 'semua' | 'tidak_hadir' | 'belum';

const STATUS_BADGE: Record<StatusKey, { code: string; label: string; bg: string; fg: string }> = {
    hadir: { code: 'H', label: 'Hadir', bg: '#dcfce7', fg: '#166534' },
    izin: { code: 'I', label: 'Izin', bg: '#fef3c7', fg: '#92400e' },
    sakit: { code: 'S', label: 'Sakit', bg: '#dbeafe', fg: '#1e40af' },
    alfa: { code: 'A', label: 'Alfa', bg: '#fee2e2', fg: '#991b1b' },
    cuti: { code: 'C', label: 'Cuti', bg: '#ede9fe', fg: '#5b21b6' },
};

interface RekapHarianViewProps {
    data: RekapHarianResponse | null;
    loading: boolean;
    tanggal: string;
    kelasLabel: string;
    search: string;
    isSesiScheduledOnDate: (sesi: Pick<RekapHarianSesiCol, 'jadwal_tipe' | 'jadwal_nilai'>, isoDate: string) => boolean;
    onCopySuccess: (msg: string) => void;
    onCopyError: (msg: string) => void;
}

function formatTanggalId(iso: string): string {
    const dt = new Date(`${iso}T00:00:00`);
    if (Number.isNaN(dt.getTime())) return iso;
    return dt.toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });
}

export function RekapHarianView({
    data,
    loading,
    tanggal,
    kelasLabel,
    search,
    isSesiScheduledOnDate,
    onCopySuccess,
    onCopyError,
}: RekapHarianViewProps) {
    const [rowFilter, setRowFilter] = useState<RowFilter>('semua');
    const [copied, setCopied] = useState(false);

    const sesiList = useMemo(() => data?.sesi ?? [], [data]);
    const scheduledSesiIds = useMemo(
        () => sesiList.filter((s) => isSesiScheduledOnDate(s, tanggal)).map((s) => s.id),
        [sesiList, isSesiScheduledOnDate, tanggal]
    );

    const belumCount = useMemo(() => {
        if (!data) return 0;
        let missing = 0;
        for (const r of data.rows) {
            for (const sid of scheduledSesiIds) {
                if (!r.by_sesi[sid]) missing += 1;
            }
        }
        return missing;
    }, [data, scheduledSesiIds]);

    const filteredRows = useMemo(() => {
        if (!data) return [];
        const q = search.trim().toLowerCase();
        return data.rows.filter((r) => {
            if (q && !r.nama.toLowerCase().includes(q)) return false;
            if (rowFilter === 'tidak_hadir') {
                return r.izin > 0 || r.sakit > 0 || r.alfa > 0 || r.cuti > 0;
            }
            if (rowFilter === 'belum') {
                return scheduledSesiIds.some((sid) => !r.by_sesi[sid]);
            }
            return true;
        });
    }, [data, search, rowFilter, scheduledSesiIds]);

    const handleCopyWa = async () => {
        if (!data) return;
        const lines: string[] = [
            `*Rekap Absensi Harian*`,
            `Tanggal: ${formatTanggalId(tanggal)}`,
            `Kelas: ${kelasLabel || 'Semua kelas'}`,
            `Santri aktif: ${data.summary.total_santri}`,
            '',
            `*Ringkasan per sesi:*`,
        ];

        for (const s of sesiList) {
            if (!isSesiScheduledOnDate(s, tanggal)) continue;
            const c = data.summary.per_sesi[s.id] || { hadir: 0, izin: 0, sakit: 0, alfa: 0, cuti: 0, total: 0 };
            lines.push(`- ${s.nama_sesi}: H ${c.hadir} | I ${c.izin} | S ${c.sakit} | A ${c.alfa} | C ${c.cuti}`);
        }

        const notes: string[] = [];
        for (const r of data.rows) {
            const parts: string[] = [];
            for (const s of sesiList) {
                const cell = r.by_sesi[s.id];
                if (cell && cell.status !== 'hadir') {
                    parts.push(`${s.nama_sesi}: ${STATUS_BADGE[cell.status].label}`);
                }
            }
            if (parts.length > 0) {
                notes.push(`- ${r.nama} (${parts.join(', ')})`);
            }
        }

        if (notes.length > 0) {
            lines.push('', '*Keterangan tidak hadir:*', ...notes);
        }

        if (belumCount > 0) {
            lines.push('', `Slot sesi terjadwal belum diabsen: ${belumCount}`);
        }

        try {
            if (!navigator.clipboard?.writeText) {
                throw new Error('Clipboard tidak tersedia');
            }
            await navigator.clipboard.writeText(lines.join('\n'));
            setCopied(true);
            onCopySuccess('Rekap harian disalin ke clipboard');
            setTimeout(() => setCopied(false), 1800);
        } catch {
            onCopyError('Gagal menyalin rekap harian');
        }
    };

    if (loading) {
        return (
            <div className="card" style={{ textAlign: 'center', padding: 40 }}>
                <LoadingSpinner />
            </div>
        );
    }

    if (!data || data.rows.length === 0) {
        return (
            <div className="card" style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
                Data santri untuk rekap harian tanggal ini belum tersedia.
            </div>
        );
    }

    const summaryItems: Array<{ label: string; value: number; bg: string; fg: string }> = [
        { label: 'Santri', value: data.summary.total_santri, bg: 'var(--surface-hover)', fg: 'var(--text-primary)' },
        { label: 'Hadir', value: data.summary.hadir, bg: STATUS_BADGE.hadir.bg, fg: STATUS_BADGE.hadir.fg },
        { label: 'Izin', value: data.summary.izin, bg: STATUS_BADGE.izin.bg, fg: STATUS_BADGE.izin.fg },
        { label: 'Sakit', value: data.summary.sakit, bg: STATUS_BADGE.sakit.bg, fg: STATUS_BADGE.sakit.fg },
        { label: 'Alfa', value: data.summary.alfa, bg: STATUS_BADGE.alfa.bg, fg: STATUS_BADGE.alfa.fg },
        { label: 'Cuti', value: data.summary.cuti, bg: STATUS_BADGE.cuti.bg, fg: STATUS_BADGE.cuti.fg },
        { label: 'Belum', value: belumCount, bg: 'var(--surface-hover)', fg: belumCount > 0 ? '#b45309' : 'var(--text-muted)' },
    ];

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="card" style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                    <div>
                        <div style={{ fontWeight: 800, fontSize: 15, color: 'var(--text-primary)' }}>
                            {formatTanggalId(tanggal)}
                        </div>
                        <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 2 }}>
                            {kelasLabel || 'Semua kelas'} · {data.summary.total_terisi} catatan dari {scheduledSesiIds.length} sesi terjadwal
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={handleCopyWa}
                        className="btn btn-secondary btn-sm"
                        style={{ minHeight: 38, padding: '6px 12px', display: 'inline-flex', alignItems: 'center', gap: 6 }}
                    >
                        {copied ? <Check size={15} /> : <Copy size={15} />}
                        {copied ? 'Tersalin' : 'Salin rekap WA'}
                    </button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(84px, 1fr))', gap: 8, fontVariantNumeric: 'tabular-nums' }}>
                    {summaryItems.map((item) => (
                        <div key={item.label} style={{ padding: '10px 8px', borderRadius: 10, background: item.bg, color: item.fg, textAlign: 'center' }}>
                            <div style={{ fontSize: 18, fontWeight: 800, lineHeight: 1.1 }}>{item.value}</div>
                            <div style={{ fontSize: 11.5, fontWeight: 700, marginTop: 3 }}>{item.label}</div>
                        </div>
                    ))}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    {([
                        { id: 'semua' as const, label: `Semua (${data.rows.length})` },
                        { id: 'tidak_hadir' as const, label: 'Ada I/S/A/C' },
                        { id: 'belum' as const, label: 'Belum diabsen' },
                    ]).map((opt) => (
                        <button
                            key={opt.id}
                            type="button"
                            onClick={() => setRowFilter(opt.id)}
                            className="btn btn-secondary btn-sm"
                            style={{
                                minHeight: 36,
                                background: rowFilter === opt.id ? 'var(--primary-glow)' : undefined,
                                color: rowFilter === opt.id ? 'var(--primary)' : undefined,
                                borderColor: rowFilter === opt.id ? 'var(--primary)' : undefined,
                            }}
                        >
                            {opt.label}
                        </button>
                    ))}
                </div>
            </div>

            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <div style={{ overflowX: 'auto', maxHeight: '68vh' }}>
                    <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0, fontSize: 13, fontVariantNumeric: 'tabular-nums' }}>
                        <thead>
                            <tr style={{ background: 'var(--surface-hover)' }}>
                                <th style={{ position: 'sticky', left: 0, top: 0, zIndex: 3, background: 'var(--surface-hover)', padding: '10px 14px', textAlign: 'left', borderBottom: '1px solid var(--border)', minWidth: 175 }}>
                                    Santri
                                </th>
                                {sesiList.map((s) => {
                                    const scheduled = isSesiScheduledOnDate(s, tanggal);
                                    return (
                                        <th key={s.id} style={{ position: 'sticky', top: 0, zIndex: 2, background: 'var(--surface-hover)', padding: '10px 8px', textAlign: 'center', borderBottom: '1px solid var(--border)', minWidth: 82 }}>
                                            <div style={{ fontWeight: 700, color: scheduled ? 'var(--text-primary)' : 'var(--text-muted)' }}>{s.nama_sesi}</div>
                                            <div style={{ fontSize: 10.5, fontWeight: 500, color: 'var(--text-muted)' }}>
                                                {scheduled ? `${s.jam_mulai}` : 'Tidak terjadwal'}
                                            </div>
                                        </th>
                                    );
                                })}
                                <th style={{ position: 'sticky', top: 0, zIndex: 2, background: 'var(--surface-hover)', padding: '10px 12px', textAlign: 'center', borderBottom: '1px solid var(--border)', minWidth: 74 }}>
                                    Hadir
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredRows.length === 0 ? (
                                <tr>
                                    <td colSpan={sesiList.length + 2} style={{ textAlign: 'center', padding: 28, color: 'var(--text-muted)' }}>
                                        Tidak ada santri yang cocok dengan filter ini.
                                    </td>
                                </tr>
                            ) : (
                                filteredRows.map((r) => (
                                    <tr key={r.id}>
                                        <td style={{ position: 'sticky', left: 0, zIndex: 1, background: 'var(--surface)', padding: '9px 14px', borderBottom: '1px solid var(--border-light)' }}>
                                            <div style={{ fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.25 }}>{r.nama}</div>
                                        </td>
                                        {sesiList.map((s) => {
                                            const cell = r.by_sesi[s.id];
                                            if (!cell) {
                                                return (
                                                    <td key={s.id} style={{ padding: '8px', textAlign: 'center', borderBottom: '1px solid var(--border-light)', color: 'var(--text-muted)' }}>
                                                        -
                                                    </td>
                                                );
                                            }
                                            const isLate = cell.status === 'hadir' && cell.keterangan_waktu === 'terlambat';
                                            const meta = isLate
                                                ? { code: 'T', label: `Hadir (Terlambat${cell.menit_terlambat ? ` ${cell.menit_terlambat} mnt` : ''})`, bg: '#fef3c7', fg: '#92400e' }
                                                : STATUS_BADGE[cell.status];
                                            return (
                                                <td key={s.id} style={{ padding: '6px 8px', textAlign: 'center', borderBottom: '1px solid var(--border-light)' }}>
                                                    <span
                                                        title={`${meta.label}${cell.waktu_absen ? ` · ${cell.waktu_absen} WIB` : ''}`}
                                                        style={{
                                                            display: 'inline-flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'center',
                                                            minWidth: 30,
                                                            height: 28,
                                                            padding: '0 6px',
                                                            borderRadius: 8,
                                                            fontWeight: 800,
                                                            fontSize: 12,
                                                            background: meta.bg,
                                                            color: meta.fg,
                                                        }}
                                                    >
                                                        {meta.code}
                                                    </span>
                                                </td>
                                            );
                                        })}
                                        <td style={{ padding: '8px 12px', textAlign: 'center', fontWeight: 800, borderBottom: '1px solid var(--border-light)', color: r.total > 0 ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                                            {r.total > 0 ? `${r.hadir}/${r.total}` : '-'}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                        <tfoot>
                            <tr style={{ background: 'var(--surface-hover)' }}>
                                <td style={{ position: 'sticky', left: 0, zIndex: 1, background: 'var(--surface-hover)', padding: '9px 14px', fontWeight: 800, borderTop: '1px solid var(--border)' }}>
                                    Total hadir
                                </td>
                                {sesiList.map((s) => {
                                    const c = data.summary.per_sesi[s.id] || { hadir: 0, total: 0 };
                                    return (
                                        <td key={s.id} style={{ padding: '9px 8px', textAlign: 'center', fontWeight: 800, borderTop: '1px solid var(--border)', color: c.total > 0 ? STATUS_BADGE.hadir.fg : 'var(--text-muted)' }}>
                                            {c.total > 0 ? `${c.hadir}/${c.total}` : '-'}
                                        </td>
                                    );
                                })}
                                <td style={{ padding: '9px 12px', textAlign: 'center', fontWeight: 800, borderTop: '1px solid var(--border)', color: 'var(--primary)' }}>
                                    {data.summary.total_terisi > 0 ? `${data.summary.hadir}/${data.summary.total_terisi}` : '-'}
                                </td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            </div>
        </div>
    );
}
