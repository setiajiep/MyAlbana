import { useState, useEffect } from 'react';
import { 
  X, 
  Download, 
  FileText, 
  CheckCircle2, 
  Wallet, 
} from 'lucide-react';
import { type KwitansiData, downloadKwitansiPdf, angkaTerbilang, formatRupiah } from '../lib/kwitansiPdfGenerator';

interface KwitansiModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: KwitansiData | null;
}

export default function KwitansiModal({ isOpen, onClose, data }: KwitansiModalProps) {
  const [sourceName, setSourceName] = useState(
    data?.source && data.source !== 'web' ? data.source : 'Donatur / Pihak Penyetor'
  );
  const [customNote, setCustomNote] = useState(data?.note || '');
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (data) {
      setSourceName(data.source && data.source !== 'web' ? data.source : 'Donatur / Pihak Penyetor');
      setCustomNote(data.note || '');
    }
  }, [data]);

  if (!isOpen || !data) return null;

  const txDate = new Date(data.date);
  const dateFormatted = isNaN(txDate.getTime()) 
    ? data.date 
    : txDate.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  const rawDateStr = isNaN(txDate.getTime()) 
    ? '00000000' 
    : txDate.toISOString().slice(0, 10).replace(/-/g, '');
  const noKwitansi = `KW/ALB/${rawDateStr}/${String(data.id).padStart(4, '0')}`;

  const handleDownload = () => {
    try {
      setDownloading(true);
      downloadKwitansiPdf({
        ...data,
        source: sourceName,
        note: customNote,
      });
    } catch (e) {
      console.error('Failed to download kwitansi:', e);
      alert('Gagal membuat kwitansi PDF. Silakan coba kembali.');
    } finally {
      setTimeout(() => setDownloading(false), 500);
    }
  };

  const terbilangText = angkaTerbilang(data.amount);

  return (
    <div className="fixed inset-0 z-[70] flex flex-col md:items-center md:justify-center p-0 md:p-6 bg-slate-900/60 backdrop-blur-sm motion-safe:animate-in fade-in duration-200">
      <div className="bg-white w-full h-full md:h-auto md:max-h-[92vh] md:max-w-2xl rounded-none md:rounded-[32px] shadow-2xl flex flex-col overflow-hidden border-0 md:border border-slate-100">
        {/* Header Modal */}
        <div className="px-5 py-4 md:px-6 md:py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/80 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shadow-md shadow-emerald-500/20 flex-shrink-0">
              <FileText size={20} />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-extrabold text-slate-800 truncate">Kwitansi Tanda Terima Setoran</h2>
              <p className="text-xs text-slate-400 font-medium truncate">Bukti setor sah Pondok Pesantren Burhan Albana</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 text-slate-400 hover:text-slate-700 hover:bg-slate-200 flex items-center justify-center transition-colors flex-shrink-0 cursor-pointer"
            aria-label="Tutup Kwitansi"
          >
            <X size={16} />
          </button>
        </div>

        {/* Kwitansi Paper Preview */}
        <div className="p-4 md:p-6 flex-1 overflow-y-auto min-h-0 space-y-4 bg-slate-50/40">
          {/* Card Kwitansi */}
          <div className="bg-white border-2 border-emerald-500/40 rounded-2xl p-5 shadow-sm space-y-4 relative overflow-hidden">
            {/* Kop Yayasan */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 pb-3 gap-2">
              <div>
                <p className="text-xs font-black text-slate-800">YAYASAN PONDOK PESANTREN BURHAN ALBANA</p>
                <p className="text-[11px] font-bold text-emerald-600">UNIT BENDAHARA & KAS PONDOK</p>
                <p className="text-[10px] text-slate-400 font-medium">Kota Metro, Lampung</p>
              </div>
              <div className="sm:text-right bg-emerald-50/60 p-2 sm:p-0 rounded-xl">
                <span className="text-[10px] font-bold text-slate-500 block">No. Kwitansi</span>
                <span className="text-xs font-extrabold text-slate-900 font-mono">{noKwitansi}</span>
                <span className="text-[10px] text-slate-400 block">{dateFormatted}</span>
              </div>
            </div>

            {/* Title */}
            <div className="text-center py-1">
              <span className="inline-block bg-emerald-50 text-emerald-800 text-[11px] font-black px-3 py-1 rounded-full border border-emerald-200">
                Tanda Terima Setoran Kas Masuk
              </span>
            </div>

            {/* Field Rows */}
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-2">
                <span className="text-slate-400 font-bold">Telah Diterima Dari</span>
                <div className="sm:col-span-2">
                  <input
                    type="text"
                    value={sourceName}
                    onChange={(e) => setSourceName(e.target.value)}
                    placeholder="Contoh: Bpk. H. Ahmad (Donatur) / Pimpinan Pusat"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-900 focus:bg-white focus:border-emerald-500 outline-none transition-colors"
                  />
                  <span className="text-[10px] text-slate-400 italic block mt-0.5">*Nama penyetor dapat diedit langsung sebelum dicetak</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-2 items-center">
                <span className="text-slate-400 font-bold">Uang Sejumlah</span>
                <div className="sm:col-span-2 bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2">
                  <p className="text-xs font-bold italic text-slate-700">
                    # {terbilangText} #
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-2">
                <span className="text-slate-400 font-bold">Untuk Pembayaran</span>
                <div className="sm:col-span-2 space-y-1">
                  <div className="text-xs font-bold text-emerald-700 bg-emerald-50/50 border border-emerald-100 rounded-lg px-2.5 py-1">
                    {data.categoryName || 'Setoran Kas Masuk'}
                  </div>
                  <input
                    type="text"
                    value={customNote}
                    onChange={(e) => setCustomNote(e.target.value)}
                    placeholder="Keterangan tambahan..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-700 focus:bg-white focus:border-emerald-500 outline-none transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-2 items-center">
                <span className="text-slate-400 font-bold">Akun Dompet</span>
                <div className="sm:col-span-2 flex items-center gap-1.5 text-slate-700 font-bold">
                  <Wallet size={14} className="text-emerald-600" />
                  <span>{data.walletName || 'Kas Utama Pondok'}</span>
                </div>
              </div>
            </div>

            {/* Bottom Box Nominal & Pengesahan */}
            <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="bg-emerald-50 border-2 border-emerald-500 rounded-xl px-4 py-2">
                <span className="text-[10px] font-black text-emerald-700 block">JUMLAH NOMINAL</span>
                <span className="text-lg font-black text-emerald-900 tracking-tight">{formatRupiah(data.amount)}</span>
              </div>

              <div className="text-right text-[11px] text-slate-500 font-medium">
                <span className="inline-flex items-center gap-1 text-emerald-600 font-extrabold text-xs">
                  <CheckCircle2 size={13} /> Sah & Terverifikasi
                </span>
                <p className="text-[10px] text-slate-400">Penerima: {data.createdBy || 'Bendahara Pondok'}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 pb-8 md:pb-4 border-t border-slate-100 bg-slate-50 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 sm:gap-3 flex-shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-200/80 rounded-xl transition-colors cursor-pointer active:scale-95 text-center"
          >
            Tutup
          </button>
          <button
            type="button"
            onClick={handleDownload}
            disabled={downloading}
            className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 active:scale-95 transition-colors disabled:opacity-50 cursor-pointer"
          >
            {downloading ? (
              <span>Membuat Dokumen...</span>
            ) : (
              <>
                <Download size={15} />
                <span>Unduh / Cetak Kwitansi PDF</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
