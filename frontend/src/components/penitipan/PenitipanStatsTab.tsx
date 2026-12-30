import { useCallback, useEffect, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { Badge } from '../ui/Badge';
import { SantriAvatar } from '../ui/SantriAvatar';
import { EmptyState, LoadingSpinner } from '../ui/LoadingSpinner';
import {
    formatDurasi,
    penitipanService,
    type BarangKategori,
    type PenitipanAnalyticsResponse,
} from '../../services/penitipanService';

interface PenitipanStatsTabProps {
    kategoriList: BarangKategori[];
    onError: (msg: string) => void;
}

export function PenitipanStatsTab({ kategoriList, onError }: PenitipanStatsTabProps) {
    const defaultKat = kategoriList.find(k => k.is_default === 1)?.id;
    const [periode, setPeriode] = useState<'7d' | '30d' | '90d' | 'all'>('30d');
    const [kategoriId, setKategoriId] = useState<string>(defaultKat ? String(defaultKat) : '');
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState<PenitipanAnalyticsResponse | null>(null);

    useEffect(() => {
        if (!kategoriId && defaultKat) {
            setKategoriId(String(defaultKat));
        }
    }, [defaultKat, kategoriId]);

    const fetchAnalytics = useCallback(async () => {
        setLoading(true);
        try {
            const res = await penitipanService.getAnalytics({
                periode,
                kategori_id: kategoriId ? Number(kategoriId) : undefined,
            });
            setData(res);
        } catch {
            onError('Gagal memuat statistik peminjaman');
        } finally {
            setLoading(false);
        }
    }, [periode, kategoriId, onError]);

    useEffect(() => {
        fetchAnalytics();
    }, [fetchAnalytics]);

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="card" style={{ padding: '14px 16px', display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 14, color: 'var(--text-primary)' }}>
                    <BarChart3 size={18} color="var(--primary)" />
                    Rekap santri paling sering pinjam
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <select className="form-input" value={kategoriId} onChange={e => setKategoriId(e.target.value)} style={{ width: 'auto', minHeight: 44 }}>
                        <option value="">Semua barang</option>
                        {kategoriList.map(k => (
                            <option key={k.id} value={String(k.id)}>{k.nama}</option>
                        ))}
                    </select>
                    <select className="form-input" value={periode} onChange={e => setPeriode(e.target.value as '7d' | '30d' | '90d' | 'all')} style={{ width: 'auto', minHeight: 44 }}>
                        <option value="7d">7 hari terakhir</option>
                        <option value="30d">30 hari terakhir</option>
                        <option value="90d">90 hari terakhir</option>
                        <option value="all">Semua waktu</option>
                    </select>
                </div>
            </div>

            {data && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12 }}>
                    <div className="card" style={{ padding: '14px 16px' }}>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>Total pengambilan</div>
                        <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--primary)', marginTop: 4 }}>{data.summary.total_transaksi}</div>
                    </div>
                    <div className="card" style={{ padding: '14px 16px' }}>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>Santri meminjam</div>
                        <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)', marginTop: 4 }}>{data.summary.total_santri_unik}</div>
                    </div>
                    <div className="card" style={{ padding: '14px 16px' }}>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>Total durasi pegang</div>
                        <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)', marginTop: 4 }}>{formatDurasi(data.summary.total_durasi_menit)}</div>
                    </div>
                    <div className="card" style={{ padding: '14px 16px' }}>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>Kejadian terlambat</div>
                        <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--danger-fg)', marginTop: 4 }}>{data.summary.total_terlambat}</div>
                    </div>
                </div>
            )}

            {loading ? (
                <LoadingSpinner message="Menghitung statistik..." />
            ) : !data || data.ranking.length === 0 ? (
                <div className="card" style={{ padding: 24 }}>
                    <EmptyState message="Belum ada riwayat peminjaman pada periode ini." />
                </div>
            ) : (
                <div className="card" style={{ overflowX: 'auto' }}>
                    <table className="data-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                            <tr>
                                <th style={{ textAlign: 'center', width: 52 }}>No</th>
                                <th>Santri</th>
                                <th style={{ textAlign: 'right' }}>Kali pinjam</th>
                                <th style={{ textAlign: 'right' }}>Total durasi</th>
                                <th style={{ textAlign: 'right' }}>Telat</th>
                                <th>Terakhir ambil</th>
                            </tr>
                        </thead>
                        <tbody>
                            {data.ranking.map((row, idx) => (
                                <tr key={row.santri_id}>
                                    <td style={{ textAlign: 'center', fontWeight: 700, color: 'var(--text-muted)' }}>{idx + 1}</td>
                                    <td>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                            <SantriAvatar santri={{ nama: row.santri_nama, profil_lengkap: row.profil_lengkap }} size={36} />
                                            <div>
                                                <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{row.santri_nama}</div>
                                                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                                                    {[row.desa, row.daerah].filter(Boolean).join(' · ') || '-'}
                                                </div>
                                            </div>
                                        </div>
                                    </td>
                                    <td style={{ textAlign: 'right', fontWeight: 700 }}>
                                        {row.jumlah_ambil}x
                                        {row.masih_diambil > 0 && (
                                            <div style={{ marginTop: 2 }}>
                                                <Badge variant="warning">Belum kembali</Badge>
                                            </div>
                                        )}
                                    </td>
                                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>{formatDurasi(row.total_durasi_menit)}</td>
                                    <td style={{ textAlign: 'right' }}>
                                        {row.jumlah_terlambat > 0 ? (
                                            <Badge variant="error">{row.jumlah_terlambat}x</Badge>
                                        ) : (
                                            <span style={{ color: 'var(--text-muted)' }}>0</span>
                                        )}
                                    </td>
                                    <td style={{ whiteSpace: 'nowrap', fontSize: 13, color: 'var(--text-secondary)' }}>{row.terakhir_ambil} WIB</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
