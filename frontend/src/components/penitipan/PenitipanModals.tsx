import { useEffect, useState, type FormEvent } from 'react';
import { ArrowDownLeft, ArrowUpRight, Plus } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Badge } from '../ui/Badge';
import { SantriAvatar } from '../ui/SantriAvatar';
import type { Santri } from '../../types/models';
import {
    defaultEstimasiKembali,
    type BarangKategori,
    type BarangTitipanItem,
    type PenitipanLogItem,
    type RfidLookupResult,
} from '../../services/penitipanService';

interface RfidConfirmModalProps {
    isOpen: boolean;
    lookup: RfidLookupResult | null;
    submitting: boolean;
    onClose: () => void;
    onConfirmAmbil: (payload: { barang_id: number; keperluan: string; estimasi_kembali: string }) => void;
    onConfirmKembali: (payload: { barang_id: number; catatan_kembali: string }) => void;
    onAddBarangForSantri: (santriId: number) => void;
}

export function RfidConfirmModal({
    isOpen,
    lookup,
    submitting,
    onClose,
    onConfirmAmbil,
    onConfirmKembali,
    onAddBarangForSantri,
}: RfidConfirmModalProps) {
    const [selectedBarang, setSelectedBarang] = useState<BarangTitipanItem | null>(null);
    const [keperluan, setKeperluan] = useState('');
    const [estimasiKembali, setEstimasiKembali] = useState(defaultEstimasiKembali);
    const [catatanKembali, setCatatanKembali] = useState('');
    const [prevState, setPrevState] = useState<{ isOpen: boolean; lookup: RfidLookupResult | null }>({ isOpen, lookup });

    if (prevState.isOpen !== isOpen || prevState.lookup !== lookup) {
        setPrevState({ isOpen, lookup });
        if (!isOpen || !lookup) {
            setSelectedBarang(null);
        } else {
            setKeperluan('');
            setCatatanKembali('');
            setEstimasiKembali(defaultEstimasiKembali());
            setSelectedBarang(lookup.barang.length === 1 ? lookup.barang[0] : null);
        }
    }

    if (!lookup) return null;

    const isItemBorrowed = (item: BarangTitipanItem) => item.status === 'diambil' || Boolean(item.active_log_id);
    const selectedBorrowed = selectedBarang ? isItemBorrowed(selectedBarang) : false;

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (!selectedBarang) return;
        if (selectedBorrowed) {
            onConfirmKembali({ barang_id: selectedBarang.id, catatan_kembali: catatanKembali });
        } else {
            onConfirmAmbil({ barang_id: selectedBarang.id, keperluan, estimasi_kembali: estimasiKembali });
        }
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title="Konfirmasi Tap RFID"
            size="md"
            footer={
                selectedBarang ? (
                    <>
                        <button type="button" className="btn btn-ghost penitipan-modal-btn" onClick={() => setSelectedBarang(null)} disabled={submitting}>
                            Ganti barang
                        </button>
                        <button
                            type="button"
                            className="btn btn-primary penitipan-modal-btn"
                            disabled={submitting}
                            onClick={() => {
                                if (selectedBorrowed) {
                                    onConfirmKembali({ barang_id: selectedBarang.id, catatan_kembali: catatanKembali });
                                } else {
                                    onConfirmAmbil({ barang_id: selectedBarang.id, keperluan, estimasi_kembali: estimasiKembali });
                                }
                            }}
                        >
                            {submitting ? 'Menyimpan...' : selectedBorrowed ? 'Konfirmasi pengembalian' : 'Konfirmasi pengambilan'}
                        </button>
                    </>
                ) : (
                    <>
                        <button type="button" className="btn btn-ghost penitipan-modal-btn" onClick={onClose}>Tutup</button>
                        <button type="button" className="btn btn-primary penitipan-modal-btn" onClick={() => onAddBarangForSantri(lookup.santri.id)}>
                            <Plus size={16} /> Tambah barang
                        </button>
                    </>
                )
            }
        >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 12, borderRadius: 12, background: 'var(--surface-hover)' }}>
                    <SantriAvatar santri={lookup.santri} size={44} />
                    <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--text-primary)' }}>{lookup.santri.nama}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                            {[lookup.santri.desa, lookup.santri.daerah].filter(Boolean).join(' · ') || 'Santri aktif'}
                        </div>
                    </div>
                </div>

                {lookup.barang.length === 0 ? (
                    <div style={{ padding: 16, borderRadius: 12, border: '1px dashed var(--border)', textAlign: 'center', fontSize: 14, color: 'var(--text-secondary)' }}>
                        Santri ini belum memiliki barang terdaftar. Klik <strong>Tambah barang</strong> untuk mendaftarkan HP atau elektronik lainnya.
                    </div>
                ) : !selectedBarang ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>
                            Pilih barang yang akan diproses:
                        </div>
                        {lookup.barang.map((item) => (
                            <button
                                key={item.id}
                                type="button"
                                onClick={() => setSelectedBarang(item)}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    gap: 10,
                                    width: '100%',
                                    minHeight: 56,
                                    padding: '10px 14px',
                                    borderRadius: 12,
                                    border: '1px solid var(--border)',
                                    background: 'var(--surface)',
                                    cursor: 'pointer',
                                    textAlign: 'left',
                                }}
                            >
                                <div style={{ minWidth: 0 }}>
                                    <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text-primary)' }}>
                                        {item.label_barang}
                                    </div>
                                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                                        {item.kategori_nama}{item.kode_loker ? ` · Loker ${item.kode_loker}` : ''}
                                    </div>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                                    <Badge variant={isItemBorrowed(item) ? 'warning' : 'success'}>
                                        {isItemBorrowed(item) ? 'Belum kembali' : 'Dititipkan'}
                                    </Badge>
                                    {isItemBorrowed(item) ? <ArrowDownLeft size={16} color="var(--primary)" /> : <ArrowUpRight size={16} color="var(--primary)" />}
                                </div>
                            </button>
                        ))}
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border)' }}>
                            <div>
                                <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{selectedBarang.label_barang}</div>
                                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                                    {selectedBarang.kategori_nama}{selectedBarang.kode_loker ? ` · Loker ${selectedBarang.kode_loker}` : ''}
                                </div>
                            </div>
                            <Badge variant={selectedBorrowed ? 'warning' : 'success'}>
                                {selectedBorrowed ? 'Proses kembali' : 'Proses ambil'}
                            </Badge>
                        </div>

                        {!selectedBorrowed ? (
                            <>
                                <div>
                                    <label className="form-label">Keperluan / alasan ambil</label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        placeholder="Contoh: Hubungi wali, tugas sekolah, izin pulang"
                                        value={keperluan}
                                        onChange={e => setKeperluan(e.target.value)}
                                        style={{ minHeight: 44 }}
                                    />
                                </div>
                                <div>
                                    <label className="form-label">Estimasi kembali (opsional)</label>
                                    <input
                                        type="datetime-local"
                                        className="form-input"
                                        value={estimasiKembali}
                                        onChange={e => setEstimasiKembali(e.target.value)}
                                        style={{ minHeight: 44 }}
                                    />
                                </div>
                            </>
                        ) : (
                            <>
                                <div style={{ fontSize: 13, color: 'var(--text-secondary)', padding: '8px 12px', borderRadius: 10, background: 'var(--surface-hover)' }}>
                                    Diambil: <strong>{selectedBarang.active_waktu_ambil || '-'}</strong> WIB
                                    {selectedBarang.active_estimasi_kembali && (
                                        <div>Batas kembali: <strong>{selectedBarang.active_estimasi_kembali}</strong> WIB</div>
                                    )}
                                    {selectedBarang.active_keperluan && (
                                        <div>Keperluan: {selectedBarang.active_keperluan}</div>
                                    )}
                                </div>
                                <div>
                                    <label className="form-label">Catatan pengembalian (opsional)</label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        placeholder="Mis. Kondisi baik, lengkap charger"
                                        value={catatanKembali}
                                        onChange={e => setCatatanKembali(e.target.value)}
                                        style={{ minHeight: 44 }}
                                    />
                                </div>
                            </>
                        )}
                    </form>
                )}
            </div>
        </Modal>
    );
}

interface BarangFormModalProps {
    isOpen: boolean;
    santriList: Santri[];
    kategoriList: BarangKategori[];
    initialSantriId?: number;
    editingItem?: BarangTitipanItem | null;
    submitting: boolean;
    onClose: () => void;
    onSubmit: (payload: { santri_id: number; kategori_id: number; label_barang: string; kode_loker: string; catatan: string }) => void;
    onCreateKategori: (nama: string) => Promise<BarangKategori | null>;
}

export function BarangFormModal({
    isOpen,
    santriList,
    kategoriList,
    initialSantriId,
    editingItem,
    submitting,
    onClose,
    onSubmit,
    onCreateKategori,
}: BarangFormModalProps) {
    const defaultKatId = kategoriList.find(k => k.is_default === 1)?.id || kategoriList[0]?.id || 0;
    const [santriId, setSantriId] = useState(0);
    const [kategoriId, setKategoriId] = useState(defaultKatId);
    const [labelBarang, setLabelBarang] = useState('');
    const [kodeLoker, setKodeLoker] = useState('');
    const [catatan, setCatatan] = useState('');
    const [showAddKat, setShowAddKat] = useState(false);
    const [newKatNama, setNewKatNama] = useState('');
    const [addingKat, setAddingKat] = useState(false);

    useEffect(() => {
        if (!isOpen) return;
        setShowAddKat(false);
        setNewKatNama('');
        if (editingItem) {
            setSantriId(editingItem.santri_id);
            setKategoriId(editingItem.kategori_id);
            setLabelBarang(editingItem.label_barang);
            setKodeLoker(editingItem.kode_loker || '');
            setCatatan(editingItem.catatan || '');
        } else {
            setSantriId(initialSantriId || santriList[0]?.id || 0);
            setKategoriId(defaultKatId);
            setLabelBarang('');
            setKodeLoker('');
            setCatatan('');
        }
    }, [isOpen, editingItem, initialSantriId, santriList, defaultKatId]);

    const handleAddKategori = async () => {
        if (!newKatNama.trim() || addingKat) return;
        setAddingKat(true);
        try {
            const created = await onCreateKategori(newKatNama.trim());
            if (created?.id) {
                setKategoriId(created.id);
                setNewKatNama('');
                setShowAddKat(false);
            }
        } finally {
            setAddingKat(false);
        }
    };

    const submitForm = () => {
        if (!santriId || !kategoriId) return;
        onSubmit({ santri_id: santriId, kategori_id: kategoriId, label_barang: labelBarang, kode_loker: kodeLoker, catatan });
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={editingItem ? 'Edit barang santri' : 'Daftarkan barang titipan'}
            size="md"
            footer={
                <>
                    <button type="button" className="btn btn-ghost penitipan-modal-btn" onClick={onClose}>Batal</button>
                    <button type="button" className="btn btn-primary penitipan-modal-btn" disabled={submitting || !santriId || !kategoriId} onClick={submitForm}>
                        {submitting ? 'Menyimpan...' : editingItem ? 'Simpan perubahan' : 'Simpan barang'}
                    </button>
                </>
            }
        >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {(() => {
                    const selectedSantri = santriList.find(s => s.id === Number(santriId));
                    if (!selectedSantri) return null;
                    return (
                        <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 12,
                            padding: 12,
                            borderRadius: 12,
                            background: 'var(--surface-hover)',
                            border: '1px solid var(--border-light)',
                        }}>
                            <SantriAvatar
                                santri={{ nama: selectedSantri.nama, profil_lengkap: selectedSantri.profil_lengkap }}
                                size={56}
                                borderRadius={12}
                                objectFit="contain"
                                objectPosition="center"
                            />
                            <div style={{ minWidth: 0 }}>
                                <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>{selectedSantri.nama}</div>
                                <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                                    {[selectedSantri.desa !== '-' ? selectedSantri.desa : '', selectedSantri.daerah !== '-' ? selectedSantri.daerah : ''].filter(Boolean).join(' · ') || 'Santri aktif'}
                                </div>
                            </div>
                        </div>
                    );
                })()}
                <div>
                    <label className="form-label">Santri</label>
                    <select className="form-input" value={santriId} onChange={e => setSantriId(Number(e.target.value))} disabled={Boolean(editingItem)} style={{ minHeight: 44 }}>
                        {santriList.map(s => (
                            <option key={s.id} value={s.id}>{s.nama}</option>
                        ))}
                    </select>
                </div>

                <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                        <label className="form-label" style={{ marginBottom: 0 }}>Jenis barang</label>
                        <button type="button" className="btn-ghost" onClick={() => setShowAddKat(v => !v)} style={{ fontSize: 12, fontWeight: 600, color: 'var(--primary)', padding: '4px 8px', minHeight: 32, borderRadius: 8 }}>
                            + Tambah jenis
                        </button>
                    </div>
                    <select className="form-input" value={kategoriId} onChange={e => setKategoriId(Number(e.target.value))} style={{ minHeight: 44 }}>
                        {kategoriList.map(k => (
                            <option key={k.id} value={k.id}>{k.nama}</option>
                        ))}
                    </select>
                    {showAddKat && (
                        <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                            <input
                                type="text"
                                className="form-input"
                                placeholder="Mis. Powerbank, Headset, Smartwatch"
                                value={newKatNama}
                                onChange={e => setNewKatNama(e.target.value)}
                                style={{ minHeight: 44, flex: 1 }}
                            />
                            <button type="button" className="btn btn-primary" style={{ minHeight: 44 }} onClick={handleAddKategori} disabled={addingKat || !newKatNama.trim()}>
                                {addingKat ? '...' : 'Tambah'}
                            </button>
                        </div>
                    )}
                </div>

                <div>
                    <label className="form-label">Merk / deskripsi barang</label>
                    <input
                        type="text"
                        className="form-input"
                        placeholder="Kosongkan untuk pakai nama jenis (mis. Samsung A15 hitam)"
                        value={labelBarang}
                        onChange={e => setLabelBarang(e.target.value)}
                        style={{ minHeight: 44 }}
                    />
                </div>

                <div>
                    <label className="form-label">Kode loker / rak (opsional)</label>
                    <input
                        type="text"
                        className="form-input"
                        placeholder="Mis. A-12"
                        value={kodeLoker}
                        onChange={e => setKodeLoker(e.target.value)}
                        style={{ minHeight: 44 }}
                    />
                </div>

                <div>
                    <label className="form-label">Catatan (opsional)</label>
                    <input
                        type="text"
                        className="form-input"
                        placeholder="Mis. Termasuk charger type-C"
                        value={catatan}
                        onChange={e => setCatatan(e.target.value)}
                        style={{ minHeight: 44 }}
                    />
                </div>
            </div>
        </Modal>
    );
}

interface ActionConfirmModalProps {
    mode: 'ambil' | 'kembali' | null;
    barang: BarangTitipanItem | null;
    log: PenitipanLogItem | null;
    submitting: boolean;
    onClose: () => void;
    onConfirmAmbil: (payload: { barang_id: number; keperluan: string; estimasi_kembali: string }) => void;
    onConfirmKembali: (payload: { barang_id?: number; log_id?: number; catatan_kembali: string }) => void;
}

export function ActionConfirmModal({
    mode,
    barang,
    log,
    submitting,
    onClose,
    onConfirmAmbil,
    onConfirmKembali,
}: ActionConfirmModalProps) {
    const [keperluan, setKeperluan] = useState('');
    const [estimasiKembali, setEstimasiKembali] = useState(defaultEstimasiKembali);
    const [catatanKembali, setCatatanKembali] = useState('');
    const [prevAction, setPrevAction] = useState<{
        mode: 'ambil' | 'kembali' | null;
        barang: BarangTitipanItem | null;
        log: PenitipanLogItem | null;
    }>({ mode, barang, log });

    if (prevAction.mode !== mode || prevAction.barang !== barang || prevAction.log !== log) {
        setPrevAction({ mode, barang, log });
        if (mode) {
            setKeperluan('');
            setCatatanKembali('');
            setEstimasiKembali(defaultEstimasiKembali());
        }
    }

    if (!mode) return null;
    const titleLabel = mode === 'ambil' ? 'Konfirmasi pengambilan barang' : 'Konfirmasi pengembalian barang';
    const itemName = barang?.label_barang || log?.label_barang || '-';
    const santriName = barang?.santri_nama || log?.santri_nama || '-';

    return (
        <Modal
            isOpen={Boolean(mode)}
            onClose={onClose}
            title={titleLabel}
            size="sm"
            footer={
                <>
                    <button type="button" className="btn btn-ghost penitipan-modal-btn" onClick={onClose}>Batal</button>
                    <button
                        type="button"
                        className="btn btn-primary penitipan-modal-btn"
                        disabled={submitting}
                        onClick={() => {
                            if (mode === 'ambil' && barang) {
                                onConfirmAmbil({ barang_id: barang.id, keperluan, estimasi_kembali: estimasiKembali });
                            } else {
                                onConfirmKembali({ barang_id: barang?.id, log_id: log?.id, catatan_kembali: catatanKembali });
                            }
                        }}
                    >
                        {submitting ? 'Menyimpan...' : mode === 'ambil' ? 'Catat diambil' : 'Terima kembali'}
                    </button>
                </>
            }
        >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 12, borderRadius: 10, background: 'var(--surface-hover)', fontSize: 14 }}>
                    <SantriAvatar
                        santri={{
                            nama: santriName,
                            profil_lengkap: barang?.profil_lengkap ?? log?.profil_lengkap ?? null,
                        }}
                        size={48}
                        borderRadius={10}
                        objectFit="contain"
                        objectPosition="center"
                    />
                    <div style={{ minWidth: 0 }}>
                        <strong>{itemName}</strong>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{santriName}</div>
                    </div>
                </div>
                {mode === 'ambil' ? (
                    <>
                        <div>
                            <label className="form-label">Keperluan</label>
                            <input type="text" className="form-input" placeholder="Mis. Hubungi wali, tugas sekolah" value={keperluan} onChange={e => setKeperluan(e.target.value)} style={{ minHeight: 44 }} />
                        </div>
                        <div>
                            <label className="form-label">Estimasi kembali (opsional)</label>
                            <input type="datetime-local" className="form-input" value={estimasiKembali} onChange={e => setEstimasiKembali(e.target.value)} style={{ minHeight: 44 }} />
                        </div>
                    </>
                ) : (
                    <div>
                        <label className="form-label">Catatan pengembalian (opsional)</label>
                        <input type="text" className="form-input" placeholder="Mis. Kondisi lengkap" value={catatanKembali} onChange={e => setCatatanKembali(e.target.value)} style={{ minHeight: 44 }} />
                    </div>
                )}
            </div>
        </Modal>
    );
}
