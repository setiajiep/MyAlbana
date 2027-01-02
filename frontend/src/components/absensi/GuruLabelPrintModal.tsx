import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Printer, X, Check } from 'lucide-react';
import { Modal } from '../ui/Modal';

export interface GuruLabelItem {
    id: number;
    nama: string;
    nomor_whatsapp?: string | null;
    rfid_uid: string | null;
}

type LabelFormat = 'cr80' | 'mini';

interface GuruLabelPrintModalProps {
    isOpen: boolean;
    onClose: () => void;
    items: GuruLabelItem[];
    initialSelectedIds?: number[];
}

export function GuruLabelPrintModal({
    isOpen,
    onClose,
    items,
    initialSelectedIds,
}: GuruLabelPrintModalProps) {
    const [format, setFormat] = useState<LabelFormat>('cr80');
    const [selectedIds, setSelectedIds] = useState<number[]>([]);
    const [showPhone, setShowPhone] = useState(true);
    const [showUid, setShowUid] = useState(true);

    useEffect(() => {
        if (!isOpen) return;
        if (initialSelectedIds && initialSelectedIds.length > 0) {
            setSelectedIds(initialSelectedIds);
        } else {
            setSelectedIds(items.map((g) => g.id));
        }
    }, [isOpen, items, initialSelectedIds]);

    const toggleId = (id: number) => {
        setSelectedIds((prev) =>
            prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
        );
    };

    const selectedItems = items.filter((g) => selectedIds.includes(g.id));

    const handlePrint = () => {
        if (selectedItems.length === 0) return;
        window.print();
    };

    const renderLabels = (forPrint: boolean) => (
        <div className={`rfid-label-grid ${format} ${forPrint ? 'is-print' : ''}`}>
            {selectedItems.map((g) =>
                format === 'cr80' ? (
                    <div key={g.id} className="rfid-card-cr80">
                        <div className="rfid-card-band">
                            <img src="/LOGO.png" alt="Logo" className="rfid-card-logo" />
                            <div className="rfid-card-org">
                                <div className="rfid-card-org-title">PP BURHAN ALBANA</div>
                                <div className="rfid-card-org-sub">Kartu Kehadiran Pengajar</div>
                            </div>
                            <span className="rfid-card-role">GURU</span>
                        </div>
                        <div className="rfid-card-body">
                            <div className="rfid-card-name">{g.nama}</div>
                            {showPhone && g.nomor_whatsapp && (
                                <div className="rfid-card-meta">WA: {g.nomor_whatsapp}</div>
                            )}
                            {showUid && (
                                <div className="rfid-card-uid">
                                    UID: {g.rfid_uid || 'Belum dipasang'}
                                </div>
                            )}
                        </div>
                    </div>
                ) : (
                    <div key={g.id} className="rfid-card-mini">
                        <div className="rfid-mini-top">
                            <span className="rfid-mini-role">GURU · ALBANA</span>
                        </div>
                        <div className="rfid-mini-name">{g.nama}</div>
                        {showUid && (
                            <div className="rfid-mini-uid">{g.rfid_uid || 'Belum dipasang'}</div>
                        )}
                    </div>
                )
            )}
        </div>
    );

    return (
        <>
            <Modal
                isOpen={isOpen}
                onClose={onClose}
                title="Cetak label kartu RFID guru"
                size="lg"
                footer={
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', gap: 10, flexWrap: 'wrap' }}>
                        <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                            {selectedItems.length} label dipilih · ukuran {format === 'cr80' ? '85,6 × 54 mm (CR80)' : '50 × 25 mm (Stiker mini)'}
                        </span>
                        <div style={{ display: 'flex', gap: 8 }}>
                            <button type="button" className="btn btn-ghost btn-md" onClick={onClose}>
                                <X size={16} /> Tutup
                            </button>
                            <button
                                type="button"
                                className="btn btn-primary btn-md"
                                disabled={selectedItems.length === 0}
                                onClick={handlePrint}
                            >
                                <Printer size={16} /> Cetak label
                            </button>
                        </div>
                    </div>
                }
            >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    {/* Format & options */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                            <button
                                type="button"
                                onClick={() => setFormat('cr80')}
                                className={`btn btn-sm ${format === 'cr80' ? 'btn-primary' : 'btn-ghost'}`}
                                style={{ minHeight: 38, borderRadius: 10, border: format === 'cr80' ? 'none' : '1px solid var(--border)' }}
                            >
                                Kartu CR80 (85,6 × 54 mm)
                            </button>
                            <button
                                type="button"
                                onClick={() => setFormat('mini')}
                                className={`btn btn-sm ${format === 'mini' ? 'btn-primary' : 'btn-ghost'}`}
                                style={{ minHeight: 38, borderRadius: 10, border: format === 'mini' ? 'none' : '1px solid var(--border)' }}
                            >
                                Stiker mini (50 × 25 mm)
                            </button>
                        </div>
                        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: 13 }}>
                            {format === 'cr80' && (
                                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                                    <input type="checkbox" checked={showPhone} onChange={(e) => setShowPhone(e.target.checked)} style={{ accentColor: 'var(--primary)' }} />
                                    <span>No. WA</span>
                                </label>
                            )}
                            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                                <input type="checkbox" checked={showUid} onChange={(e) => setShowUid(e.target.checked)} style={{ accentColor: 'var(--primary)' }} />
                                <span>UID Kartu</span>
                            </label>
                        </div>
                    </div>

                    {/* Guru selector chips */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                        <button
                            type="button"
                            onClick={() =>
                                setSelectedIds(
                                    selectedIds.length === items.length ? [] : items.map((g) => g.id)
                                )
                            }
                            style={{
                                minHeight: 34,
                                padding: '4px 10px',
                                borderRadius: 8,
                                border: '1px solid var(--border)',
                                background: 'var(--surface-hover)',
                                fontSize: 12,
                                fontWeight: 600,
                                cursor: 'pointer',
                                color: 'var(--text-primary)',
                            }}
                        >
                            {selectedIds.length === items.length ? 'Hapus semua' : 'Pilih semua'}
                        </button>
                        {items.map((g) => {
                            const active = selectedIds.includes(g.id);
                            return (
                                <button
                                    key={g.id}
                                    type="button"
                                    onClick={() => toggleId(g.id)}
                                    style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: 6,
                                        minHeight: 34,
                                        padding: '4px 12px',
                                        borderRadius: 999,
                                        border: `1px solid ${active ? 'var(--primary)' : 'var(--border)'}`,
                                        background: active ? 'var(--primary-glow)' : 'var(--surface)',
                                        color: active ? 'var(--primary)' : 'var(--text-secondary)',
                                        fontSize: 12.5,
                                        fontWeight: 600,
                                        cursor: 'pointer',
                                    }}
                                >
                                    {active && <Check size={13} />}
                                    <span>{g.nama}</span>
                                </button>
                            );
                        })}
                    </div>

                    {/* Preview */}
                    <div style={{ padding: 16, borderRadius: 12, background: 'var(--bg)', border: '1px solid var(--border)', maxHeight: 360, overflowY: 'auto' }}>
                        {selectedItems.length === 0 ? (
                            <div style={{ textAlign: 'center', padding: 24, fontSize: 13, color: 'var(--text-muted)' }}>
                                Pilih minimal 1 guru untuk melihat pratinjau label.
                            </div>
                        ) : (
                            renderLabels(false)
                        )}
                    </div>
                </div>
            </Modal>

            {/* Isolated print layer so window.print() only prints the labels */}
            {isOpen && selectedItems.length > 0 && createPortal(
                <div className="rfid-label-print-root" aria-hidden="true">
                    {renderLabels(true)}
                </div>,
                document.body
            )}

            <style>{`
                .rfid-label-print-root {
                    display: none;
                }
                .rfid-label-grid {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 10px;
                    justify-content: flex-start;
                }
                .rfid-card-cr80 {
                    width: 85.6mm;
                    height: 54mm;
                    border: 1px dashed #94a3b8;
                    border-radius: 3mm;
                    overflow: hidden;
                    background: #ffffff;
                    display: flex;
                    flex-direction: column;
                    box-sizing: border-box;
                    break-inside: avoid;
                    page-break-inside: avoid;
                }
                .rfid-card-band {
                    background: #0f4c3a;
                    color: #ffffff;
                    padding: 3.5mm 4mm;
                    display: flex;
                    align-items: center;
                    gap: 2.5mm;
                    -webkit-print-color-adjust: exact;
                    print-color-adjust: exact;
                }
                .rfid-card-logo {
                    width: 9mm;
                    height: 9mm;
                    border-radius: 2mm;
                    background: #ffffff;
                    padding: 0.6mm;
                    object-fit: contain;
                    flex-shrink: 0;
                }
                .rfid-card-org {
                    flex: 1;
                    min-width: 0;
                    line-height: 1.15;
                }
                .rfid-card-org-title {
                    font-size: 9pt;
                    font-weight: 800;
                    letter-spacing: 0.04em;
                }
                .rfid-card-org-sub {
                    font-size: 6.5pt;
                    opacity: 0.85;
                    margin-top: 0.5mm;
                }
                .rfid-card-role {
                    background: #d9f99d;
                    color: #0f4c3a;
                    font-size: 7pt;
                    font-weight: 800;
                    padding: 1mm 2.4mm;
                    border-radius: 999px;
                    letter-spacing: 0.06em;
                    -webkit-print-color-adjust: exact;
                    print-color-adjust: exact;
                }
                .rfid-card-body {
                    flex: 1;
                    padding: 4mm 4.5mm;
                    display: flex;
                    flex-direction: column;
                    justify-content: center;
                    gap: 1.6mm;
                    color: #0f172a;
                }
                .rfid-card-name {
                    font-size: 13pt;
                    font-weight: 800;
                    line-height: 1.2;
                }
                .rfid-card-meta {
                    font-size: 8pt;
                    color: #475569;
                    font-weight: 500;
                }
                .rfid-card-uid {
                    margin-top: 1.5mm;
                    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
                    font-size: 7.5pt;
                    color: #0f4c3a;
                    background: #ecfdf5;
                    border: 1px solid #a7f3d0;
                    border-radius: 1.5mm;
                    padding: 1mm 2.2mm;
                    align-self: flex-start;
                    font-weight: 700;
                    -webkit-print-color-adjust: exact;
                    print-color-adjust: exact;
                }
                .rfid-card-mini {
                    width: 50mm;
                    height: 25mm;
                    border: 1px dashed #94a3b8;
                    border-radius: 2mm;
                    background: #ffffff;
                    padding: 2.5mm 3mm;
                    box-sizing: border-box;
                    display: flex;
                    flex-direction: column;
                    justify-content: center;
                    gap: 0.8mm;
                    color: #0f172a;
                    break-inside: avoid;
                    page-break-inside: avoid;
                }
                .rfid-mini-top {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                }
                .rfid-mini-role {
                    font-size: 6pt;
                    font-weight: 800;
                    color: #0f4c3a;
                    letter-spacing: 0.06em;
                }
                .rfid-mini-name {
                    font-size: 10pt;
                    font-weight: 800;
                    line-height: 1.15;
                    overflow: hidden;
                    text-overflow: ellipsis;
                    white-space: nowrap;
                }
                .rfid-mini-uid {
                    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
                    font-size: 6.5pt;
                    color: #475569;
                }
                @media print {
                    @page {
                        size: A4 portrait;
                        margin: 10mm;
                    }
                    body > *:not(.rfid-label-print-root) {
                        display: none !important;
                    }
                    .rfid-label-print-root {
                        display: block !important;
                        width: 100%;
                        background: #ffffff;
                    }
                    .rfid-label-grid.is-print {
                        display: flex;
                        flex-wrap: wrap;
                        gap: 5mm;
                        justify-content: flex-start;
                    }
                }
            `}</style>
        </>
    );
}
