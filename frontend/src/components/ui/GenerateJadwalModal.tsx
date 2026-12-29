import { useEffect, useState, type FormEvent } from 'react';
import { Sparkles } from 'lucide-react';
import { Modal } from './Modal';
import { kelasService } from '../../services/kelasService';
import { getErrorMessage } from '../../utils/error';

interface PeriodeSummary {
    target_sesi_id?: number;
    start_date?: string;
    target_date?: string;
    total_halaman?: number;
}

interface GuruOption {
    id: number;
    nama: string;
}

interface SesiOption {
    id: number;
    nama_sesi: string;
}

interface GenerateJadwalModalProps {
    isOpen: boolean;
    onClose: () => void;
    kelasId: number;
    periodeId?: number;
    activePeriode?: PeriodeSummary | null;
    guruList: GuruOption[];
    sesiList: SesiOption[];
    onSuccess: (message: string) => void;
    onError: (message: string) => void;
}

export function GenerateJadwalModal({
    isOpen,
    onClose,
    kelasId,
    periodeId,
    activePeriode,
    guruList,
    sesiList,
    onSuccess,
    onError
}: GenerateJadwalModalProps) {
    const [submitting, setSubmitting] = useState(false);
    const [tanggalMulai, setTanggalMulai] = useState(new Date().toISOString().split('T')[0]);
    const [tanggalSelesai, setTanggalSelesai] = useState(
        new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    );
    const [fajarGuruId, setFajarGuruId] = useState<number>(0);
    const [rotasi1, setRotasi1] = useState<number>(0);
    const [rotasi2, setRotasi2] = useState<number>(0);
    const [rotasi3, setRotasi3] = useState<number>(0);
    const [sesiAkhirId, setSesiAkhirId] = useState<number>(0);
    const [totalHalaman, setTotalHalaman] = useState<string>('');
    const [mode, setMode] = useState<'upsert' | 'replace'>('upsert');
    const [gunakanAturanPphb, setGunakanAturanPphb] = useState(true);

    useEffect(() => {
        if (!isOpen) return;
        const findGuruByName = (keyword: string) =>
            guruList.find((g: GuruOption) => String(g.nama || '').toLowerCase().includes(keyword))?.id || 0;

        const defaultFajar = findGuruByName('setiaji') || 0;
        const defaultR1 = findGuruByName('zurdan') || guruList[0]?.id || 0;
        const defaultR2 = findGuruByName('fajrin') || guruList[1]?.id || defaultR1;
        const defaultR3 = findGuruByName('saiful') || guruList[2]?.id || defaultR1;

        setFajarGuruId(defaultFajar);
        setRotasi1(defaultR1);
        setRotasi2(defaultR2);
        setRotasi3(defaultR3);
        setSesiAkhirId(activePeriode?.target_sesi_id || sesiList[sesiList.length - 1]?.id || 0);
        if (activePeriode?.start_date) setTanggalMulai(activePeriode.start_date);
        if (activePeriode?.target_date) setTanggalSelesai(activePeriode.target_date);
        if (activePeriode?.total_halaman) setTotalHalaman(String(activePeriode.total_halaman));
    }, [isOpen, guruList, sesiList, activePeriode]);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        const rotasiIds = [rotasi1, rotasi2, rotasi3].filter(id => id > 0);
        if (rotasiIds.length === 0) {
            onError('Pilih minimal 1 guru rotasi');
            return;
        }
        setSubmitting(true);
        try {
            const res = await kelasService.generateJadwalMengajar(kelasId, {
                periode_id: periodeId,
                tanggal_mulai: tanggalMulai,
                tanggal_selesai: tanggalSelesai,
                fajar_guru_id: fajarGuruId || undefined,
                rotasi_guru_ids: rotasiIds,
                sesi_akhir_id: sesiAkhirId || undefined,
                total_halaman: parseFloat(totalHalaman) || 0,
                mode,
                gunakan_aturan_pphb: gunakanAturanPphb
            });
            const count = res?.data?.generated_count ?? 0;
            const totalJam = res?.data?.total_jam ?? 0;
            onSuccess(`Berhasil generate ${count} jadwal mengajar (${totalJam} jam efektif)`);
            onClose();
        } catch (err: unknown) {
            onError(getErrorMessage(err, 'Gagal generate jadwal mengajar'));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title="Generate Jadwal & Target Harian"
            size="md"
            footer={
                <>
                    <button type="button" className="btn btn-ghost btn-md" onClick={onClose}>
                        Batal
                    </button>
                    <button
                        type="submit"
                        form="generateJadwalForm"
                        className="btn btn-primary btn-md"
                        disabled={submitting}
                    >
                        <Sparkles size={16} />
                        {submitting ? 'Memproses...' : 'Generate Jadwal'}
                    </button>
                </>
            }
        >
            <form id="generateJadwalForm" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="grid-2-cols">
                    <div className="form-group">
                        <label className="form-label">Tanggal Mulai</label>
                        <input
                            type="date"
                            className="form-input"
                            value={tanggalMulai}
                            onChange={e => setTanggalMulai(e.target.value)}
                            required
                        />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Tanggal Selesai</label>
                        <input
                            type="date"
                            className="form-input"
                            value={tanggalSelesai}
                            onChange={e => setTanggalSelesai(e.target.value)}
                            required
                        />
                    </div>
                </div>

                <div className="form-group">
                    <label className="form-label">Guru Khusus Fajar (Senin–Sabtu)</label>
                    <select
                        className="form-input"
                        value={fajarGuruId}
                        onChange={e => setFajarGuruId(Number(e.target.value))}
                    >
                        <option value={0}>Tidak ada (Ikut rotasi penuh setiap hari)</option>
                        {guruList.map((g: GuruOption) => (
                            <option key={g.id} value={g.id}>{g.nama}</option>
                        ))}
                    </select>
                </div>

                <div style={{ padding: 12, borderRadius: 12, background: 'var(--surface-hover)', border: '1px solid var(--border-light)' }}>
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8 }}>
                        Urutan Rotasi Guru (Mulai Hari-1)
                    </div>
                    <div className="grid-3-cols" style={{ gap: 8 }}>
                        <div className="form-group">
                            <label className="form-label">Rotasi 1 (Malam / Minggu Fajar)</label>
                            <select className="form-input" value={rotasi1} onChange={e => setRotasi1(Number(e.target.value))}>
                                {guruList.map((g: GuruOption) => <option key={g.id} value={g.id}>{g.nama}</option>)}
                            </select>
                        </div>
                        <div className="form-group">
                            <label className="form-label">Rotasi 2 (Siang Hari-1)</label>
                            <select className="form-input" value={rotasi2} onChange={e => setRotasi2(Number(e.target.value))}>
                                <option value={0}>-- Lewati --</option>
                                {guruList.map((g: GuruOption) => <option key={g.id} value={g.id}>{g.nama}</option>)}
                            </select>
                        </div>
                        <div className="form-group">
                            <label className="form-label">Rotasi 3 (Pagi Hari-1)</label>
                            <select className="form-input" value={rotasi3} onChange={e => setRotasi3(Number(e.target.value))}>
                                <option value={0}>-- Lewati --</option>
                                {guruList.map((g: GuruOption) => <option key={g.id} value={g.id}>{g.nama}</option>)}
                            </select>
                        </div>
                    </div>
                </div>

                <div className="grid-2-cols">
                    <div className="form-group">
                        <label className="form-label">Total Target Halaman (Opsional)</label>
                        <input
                            type="number"
                            step="1"
                            min="0"
                            className="form-input"
                            placeholder="Kosongkan jika 0"
                            value={totalHalaman}
                            onChange={e => setTotalHalaman(e.target.value)}
                        />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Sesi Terakhir (Tgl Selesai)</label>
                        <select className="form-input" value={sesiAkhirId} onChange={e => setSesiAkhirId(Number(e.target.value))}>
                            {sesiList.map((s: SesiOption) => (
                                <option key={s.id} value={s.id}>{s.nama_sesi}</option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="grid-2-cols">
                    <div className="form-group">
                        <label className="form-label">Mode Simpan</label>
                        <select className="form-input" value={mode} onChange={e => setMode(e.target.value as 'upsert' | 'replace')}>
                            <option value="upsert">Perbarui / Tambah (Pertahankan catatan)</option>
                            <option value="replace">Reset &amp; Isi Ulang Rentang Ini</option>
                        </select>
                    </div>
                    <div className="form-group" style={{ justifyContent: 'flex-end' }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 44, cursor: 'pointer', fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
                            <input
                                type="checkbox"
                                checked={gunakanAturanPphb}
                                onChange={e => setGunakanAturanPphb(e.target.checked)}
                            />
                            Pakai aturan jam efektif PPHB
                        </label>
                    </div>
                </div>
            </form>
        </Modal>
    );
}
