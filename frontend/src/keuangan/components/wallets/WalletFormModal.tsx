import { useState, useEffect } from 'react';
import { Pencil, Plus, X } from 'lucide-react';

export type WalletItem = {
  id: string;
  name: string;
  holderName: string;
  balance: number;
  isActive: boolean;
};

type WalletFormModalProps = {
  isOpen: boolean;
  editingWallet: WalletItem | null;
  onClose: () => void;
  onSubmit: (data: { name: string; holderName: string; balance: number }) => Promise<void>;
};

export default function WalletFormModal({
  isOpen,
  editingWallet,
  onClose,
  onSubmit,
}: WalletFormModalProps) {
  const [name, setName] = useState('');
  const [holderName, setHolderName] = useState('');
  const [balance, setBalance] = useState(0);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editingWallet) {
      setName(editingWallet.name);
      setHolderName(editingWallet.holderName || '');
      setBalance(editingWallet.balance ?? 0);
    } else {
      setName('');
      setHolderName('');
      setBalance(0);
    }
  }, [editingWallet, isOpen]);

  if (!isOpen) return null;

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSubmit({ name, holderName, balance });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex flex-col md:items-center md:justify-center p-0 md:p-6 bg-slate-900/60 backdrop-blur-sm">
      <div className="bg-white w-full h-full md:h-auto md:max-h-[92vh] md:max-w-lg rounded-none md:rounded-3xl shadow-2xl flex flex-col overflow-hidden border-0 md:border border-slate-200">
        <div className="px-5 py-4 md:px-7 md:py-5 bg-white border-b border-slate-100 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              {editingWallet ? <Pencil size={20} /> : <Plus size={20} />}
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-slate-900 truncate">
                {editingWallet ? 'Edit Dompet' : 'Dompet Baru'}
              </h2>
              <p className="text-xs text-slate-500 truncate">
                Pengaturan akun kas &amp; penanggung jawab
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="w-11 h-11 rounded-2xl hover:bg-slate-100 bg-slate-50 flex items-center justify-center transition-colors text-slate-500 shrink-0"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <div className="flex-1 overflow-y-auto p-5 md:p-7 overscroll-contain space-y-5">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-600 ml-1">
                Nama Dompet / Akun
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Kas Bendahara Utama"
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-colors font-semibold text-sm text-slate-900"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-600 ml-1">
                Penanggung Jawab (Dapukan)
              </label>
              <input
                type="text"
                value={holderName}
                onChange={(e) => setHolderName(e.target.value)}
                placeholder="Contoh: Ust. Ahmad"
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-colors font-semibold text-sm text-slate-900"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 ml-1">
                <label className="block text-xs font-semibold text-slate-600">
                  Saldo Awal (Rp)
                </label>
                <span className="text-xs font-semibold text-emerald-700 tabular-nums">
                  Rp {(Number(balance) || 0).toLocaleString('id-ID')}
                </span>
              </div>
              <input
                type="number"
                value={balance}
                onChange={(e) => setBalance(Number(e.target.value))}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-colors font-bold text-xl sm:text-2xl text-emerald-700 tabular-nums"
                required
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
              disabled={saving}
              className="flex-1 min-h-[44px] py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-semibold transition-colors shadow-sm text-sm disabled:opacity-50"
            >
              {saving ? 'Menyimpan...' : 'Simpan Dompet'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
