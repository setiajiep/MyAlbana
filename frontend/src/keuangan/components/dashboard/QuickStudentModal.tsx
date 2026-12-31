import React from 'react';
import { Users, X } from 'lucide-react';

interface QuickStudentModalProps {
  isOpen: boolean;
  dateLabel: string;
  count: number;
  note: string;
  saving: boolean;
  onClose: () => void;
  onChangeCount: (updater: (prev: number) => number) => void;
  onSetCount: (val: number) => void;
  onChangeNote: (val: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export default function QuickStudentModal({
  isOpen,
  dateLabel,
  count,
  note,
  saving,
  onClose,
  onChangeCount,
  onSetCount,
  onChangeNote,
  onSubmit,
}: QuickStudentModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm motion-safe:animate-in fade-in">
      <div className="bg-white w-full max-w-md rounded-[32px] p-6 sm:p-8 shadow-2xl motion-safe:animate-in zoom-in-95 duration-200">
        <div className="flex justify-between items-center mb-5 pb-3 border-b border-slate-100">
          <div>
            <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <Users className="text-emerald-600" size={20} /> Update Jumlah Santri
            </h3>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              {dateLabel || 'Hari ini'} • Basis hitung HPP kas dapur
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:bg-slate-100 p-2 rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">
              Jumlah Santri Aktif
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onChangeCount(prev => Math.max(1, prev - 10))}
                className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs active:scale-95 transition-colors"
              >
                -10
              </button>
              <button
                type="button"
                onClick={() => onChangeCount(prev => Math.max(1, prev - 1))}
                className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs active:scale-95 transition-colors"
              >
                -1
              </button>
              <input
                type="number"
                required
                min="1"
                value={count || ''}
                onChange={(e) => onSetCount(parseInt(e.target.value) || 0)}
                className="w-full text-center text-2xl font-black bg-slate-50 border border-slate-200 rounded-2xl py-2 px-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
              <button
                type="button"
                onClick={() => onChangeCount(prev => prev + 1)}
                className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs active:scale-95 transition-colors"
              >
                +1
              </button>
              <button
                type="button"
                onClick={() => onChangeCount(prev => prev + 10)}
                className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs active:scale-95 transition-colors"
              >
                +10
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Catatan (Opsional)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => onChangeNote(e.target.value)}
              placeholder="Contoh: 5 santri izin pulang / sakit"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 px-4 rounded-xl border border-slate-200 font-bold text-xs text-slate-600 hover:bg-slate-50 active:scale-98 transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs active:scale-98 transition-colors shadow-md shadow-emerald-200 disabled:opacity-50"
            >
              {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
