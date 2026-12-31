import { useState, useEffect } from 'react';
import { ArrowLeftRight, X } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { WalletItem } from './WalletFormModal';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

type WalletTransferModalProps = {
  isOpen: boolean;
  wallets: WalletItem[];
  onClose: () => void;
  onTransfer: (payload: {
    sourceWalletId: string;
    targetWalletId: string;
    amount: string;
    note: string;
    date: string;
  }) => Promise<boolean>;
};

export default function WalletTransferModal({
  isOpen,
  wallets,
  onClose,
  onTransfer,
}: WalletTransferModalProps) {
  const [sourceWalletId, setSourceWalletId] = useState('');
  const [targetWalletId, setTargetWalletId] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setSourceWalletId('');
      setTargetWalletId('');
      setAmount('');
      setNote('');
      setDate(new Date().toISOString().split('T')[0]);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const sourceWallet = wallets.find((w) => w.id === sourceWalletId);
  const amountNum = Number(amount || 0);
  const remaining = (sourceWallet?.balance ?? 0) - amountNum;
  const isOver = Boolean(sourceWallet && amountNum > (sourceWallet.balance ?? 0));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sourceWalletId || !targetWalletId || !amount) {
      alert('Mohon isi semua data transfer');
      return;
    }
    if (sourceWalletId === targetWalletId) {
      alert('Dompet asal dan tujuan tidak boleh sama');
      return;
    }
    setLoading(true);
    try {
      const ok = await onTransfer({
        sourceWalletId,
        targetWalletId,
        amount,
        note,
        date,
      });
      if (ok) onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex flex-col md:items-center md:justify-center p-0 md:p-6 bg-slate-900/60 backdrop-blur-sm">
      <div className="bg-white w-full h-full md:h-auto md:max-h-[92vh] md:max-w-xl rounded-none md:rounded-3xl shadow-2xl flex flex-col overflow-hidden border-0 md:border border-slate-200">
        <div className="px-5 py-4 md:px-7 md:py-5 bg-white border-b border-slate-100 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <ArrowLeftRight size={20} />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-slate-900 truncate">
                Transfer Saldo Antar Dompet
              </h2>
              <p className="text-xs text-slate-500 truncate">
                Pindahkan saldo antar akun kas pesantren
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal transfer"
            className="w-11 h-11 rounded-2xl hover:bg-slate-100 bg-slate-50 flex items-center justify-center transition-colors text-slate-500 shrink-0"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <div className="flex-1 overflow-y-auto p-5 md:p-7 overscroll-contain space-y-5">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-600 ml-1">
                Tanggal Transfer
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-colors font-semibold text-sm text-slate-900"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-600 ml-1">
                Dompet Asal (Sumber Dana)
              </label>
              <select
                value={sourceWalletId}
                onChange={(e) => setSourceWalletId(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-colors font-semibold text-sm text-slate-900"
                required
              >
                <option value="">Pilih Dompet Sumber...</option>
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} (Rp {(w.balance ?? 0).toLocaleString('id-ID')})
                  </option>
                ))}
              </select>

              {sourceWallet && (
                <div
                  className={cn(
                    'p-3 rounded-2xl border text-xs flex flex-wrap items-center justify-between gap-2 transition-colors',
                    isOver
                      ? 'bg-rose-50 border-rose-200 text-rose-700'
                      : 'bg-emerald-50/70 border-emerald-200/70 text-emerald-800'
                  )}
                >
                  <span className="tabular-nums">
                    Saldo Tersedia:{' '}
                    <strong>Rp {(sourceWallet.balance ?? 0).toLocaleString('id-ID')}</strong>
                  </span>
                  {amountNum > 0 && (
                    <span className={cn('font-bold tabular-nums', isOver ? 'text-rose-700' : 'text-emerald-700')}>
                      {isOver ? 'Saldo Tidak Cukup' : `Sisa: Rp ${remaining.toLocaleString('id-ID')}`}
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-600 ml-1">
                Dompet Tujuan (Penerima Dana)
              </label>
              <select
                value={targetWalletId}
                onChange={(e) => setTargetWalletId(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-colors font-semibold text-sm text-slate-900"
                required
              >
                <option value="">Pilih Dompet Penerima...</option>
                {wallets
                  .filter((w) => w.id !== sourceWalletId)
                  .map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} (Rp {(w.balance ?? 0).toLocaleString('id-ID')})
                    </option>
                  ))}
              </select>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center gap-2 ml-1">
                <label className="text-xs font-semibold text-slate-600">
                  Nominal Transfer (Rp)
                </label>
                {amountNum > 0 && (
                  <span className="text-xs font-bold text-emerald-700 tabular-nums">
                    Rp {amountNum.toLocaleString('id-ID')}
                  </span>
                )}
              </div>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Contoh: 500000"
                min="1"
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-colors font-bold text-xl sm:text-2xl text-emerald-700 placeholder:text-slate-300 tabular-nums"
                required
              />

              <div className="flex flex-wrap gap-2 pt-1">
                {[50000, 100000, 250000, 500000, 1000000].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setAmount(String(val))}
                    className={cn(
                      'min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors tabular-nums',
                      amountNum === val
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/50'
                    )}
                  >
                    Rp {val.toLocaleString('id-ID')}
                  </button>
                ))}
                {sourceWallet && (sourceWallet.balance ?? 0) > 0 && (
                  <button
                    type="button"
                    onClick={() => setAmount(String(sourceWallet.balance))}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold border border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors"
                  >
                    Semua Saldo
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-600 ml-1">
                Keterangan Catatan
              </label>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Contoh: Alokasi uang operasional dapur santri"
                rows={3}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-colors font-medium text-sm text-slate-900 resize-none placeholder:text-slate-400"
              />
            </div>
          </div>

          <div className="p-4 md:p-6 bg-slate-50 border-t border-slate-100 flex gap-3 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[44px] py-3 bg-white border border-slate-200 text-slate-700 rounded-2xl font-semibold transition-colors text-sm hover:bg-slate-100"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 min-h-[44px] py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-semibold transition-colors shadow-sm text-sm disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full motion-safe:animate-spin" />
                  <span>Memproses...</span>
                </>
              ) : (
                <>
                  <ArrowLeftRight size={16} />
                  <span>Kirim Transfer</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
