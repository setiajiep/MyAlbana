import React from 'react';
import {
  ShoppingBag,
  Plus,
  X,
  Trash2,
  ChefHat,
  Leaf,
  Sparkles,
  Package,
  type LucideIcon,
} from 'lucide-react';
import { cn, formatIDR, formatThousands, stripNonDigits } from '../../lib/utils';
import type { ItemInput } from '../../types/transactions';

type ItemCategory = 'LAUK' | 'SAYUR' | 'BUMBU' | 'LAINNYA';

interface MultiCategoryItemsEditorProps {
  items: ItemInput[];
  presetFoodItems: any[];
  presetUnits: any[];
  onChangeItems: React.Dispatch<React.SetStateAction<ItemInput[]>>;
  onAddItemRow: (category: ItemCategory) => void;
  onUpdateItemRow: (index: number, field: keyof ItemInput, value: string) => void;
  onRemoveItemRow: (index: number) => void;
  onClose: () => void;
}

const CAT_META: Record<
  ItemCategory,
  { label: string; icon: LucideIcon; activePill: string; subtotalBg: string }
> = {
  LAUK: {
    label: 'Lauk',
    icon: ChefHat,
    activePill: 'bg-amber-600 text-white shadow-2xs',
    subtotalBg: 'bg-amber-50 border-amber-200/80 text-amber-900',
  },
  SAYUR: {
    label: 'Sayur',
    icon: Leaf,
    activePill: 'bg-emerald-600 text-white shadow-2xs',
    subtotalBg: 'bg-emerald-50 border-emerald-200/80 text-emerald-900',
  },
  BUMBU: {
    label: 'Bumbu',
    icon: Sparkles,
    activePill: 'bg-orange-600 text-white shadow-2xs',
    subtotalBg: 'bg-orange-50 border-orange-200/80 text-orange-900',
  },
  LAINNYA: {
    label: 'Lainnya',
    icon: Package,
    activePill: 'bg-indigo-600 text-white shadow-2xs',
    subtotalBg: 'bg-indigo-50 border-indigo-200/80 text-indigo-900',
  },
};

const FALLBACK_UNITS = [
  'Kg',
  'Ikat',
  'Ekor',
  'Papan',
  'Biji',
  'Gr',
  'Bungkus',
  'Botol',
  'Pouch',
  'Box',
  'Pcs',
  'Liter',
];

export default function MultiCategoryItemsEditor({
  items,
  presetFoodItems,
  presetUnits,
  onChangeItems,
  onAddItemRow,
  onUpdateItemRow,
  onRemoveItemRow,
  onClose,
}: MultiCategoryItemsEditorProps) {
  const totals: Record<ItemCategory, number> = {
    LAUK: items.filter((i) => i.category === 'LAUK').reduce((acc, c) => acc + (Number(c.cost) || 0), 0),
    SAYUR: items.filter((i) => i.category === 'SAYUR').reduce((acc, c) => acc + (Number(c.cost) || 0), 0),
    BUMBU: items.filter((i) => i.category === 'BUMBU').reduce((acc, c) => acc + (Number(c.cost) || 0), 0),
    LAINNYA: items.filter((i) => i.category === 'LAINNYA').reduce((acc, c) => acc + (Number(c.cost) || 0), 0),
  };
  const grandTotal = totals.LAUK + totals.SAYUR + totals.BUMBU + totals.LAINNYA;

  return (
    <div className="bg-slate-50/90 border border-emerald-200/80 rounded-2xl p-3.5 sm:p-4 space-y-3.5 motion-safe:animate-in fade-in duration-200">
      {/* Clean Header */}
      <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-200/80">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center flex-shrink-0 shadow-2xs">
            <ShoppingBag size={15} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-extrabold text-slate-900 truncate">
                Rincian Belanja (1 Nota)
              </h3>
              <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100/80 border border-emerald-200 px-2 py-0.5 rounded-full flex-shrink-0">
                {items.length} item
              </span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium truncate">
              Gabungkan Lauk, Sayur, Bumbu &amp; Lainnya dalam satu nota
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-rose-600 px-2 py-1 rounded-lg hover:bg-white border border-transparent hover:border-slate-200 transition-colors flex-shrink-0 cursor-pointer"
        >
          <X size={13} /> Tutup
        </button>
      </div>

      {/* Item List */}
      <div className="space-y-2.5">
        {items.map((item, idx) => {
          const selectedPresetId =
            item.foodItemId ||
            presetFoodItems.find(
              (p) => p.name.toLowerCase() === item.name.toLowerCase() && p.category === item.category
            )?.id ||
            '';
          const isCustom = !selectedPresetId && item.name !== '';
          const categoryPresets = presetFoodItems.filter((p) => p.category === item.category);

          return (
            <div
              key={idx}
              className="bg-white border border-slate-200/80 rounded-xl p-3 space-y-2.5 shadow-2xs"
            >
              {/* Item Top Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <span className="text-[11px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                  #{idx + 1}
                </span>

                <div className="flex items-center gap-1 bg-slate-100/80 p-0.5 rounded-lg">
                  {(['LAUK', 'SAYUR', 'BUMBU', 'LAINNYA'] as const).map((catKey) => {
                    const meta = CAT_META[catKey];
                    const Icon = meta.icon;
                    const active = item.category === catKey;
                    return (
                      <button
                        key={catKey}
                        type="button"
                        onClick={() => onUpdateItemRow(idx, 'category', catKey)}
                        className={cn(
                          'px-2 py-1 rounded-md text-[11px] font-bold transition-colors inline-flex items-center gap-1 cursor-pointer',
                          active ? meta.activePill : 'text-slate-600 hover:text-slate-900'
                        )}
                      >
                        <Icon size={12} />
                        <span className="hidden sm:inline">{meta.label}</span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => onRemoveItemRow(idx)}
                  className="text-slate-400 hover:text-rose-600 p-1 rounded-md hover:bg-rose-50 transition-colors ml-auto cursor-pointer"
                  title="Hapus Item"
                >
                  <Trash2 size={14} />
                </button>
              </div>

              {/* Item Fields (Compact 1-row grid on desktop) */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
                <div className="sm:col-span-5 space-y-1.5">
                  <label className="text-[11px] font-semibold text-slate-500 block">Barang ({CAT_META[item.category].label})</label>
                  <select
                    value={selectedPresetId || (isCustom ? 'CUSTOM' : '')}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === 'CUSTOM') {
                        onUpdateItemRow(idx, 'foodItemId', '');
                        onUpdateItemRow(idx, 'name', '');
                      } else if (val) {
                        const preset = presetFoodItems.find((p) => p.id === val);
                        if (preset) {
                          onChangeItems((prev) => {
                            const next = [...prev];
                            next[idx] = {
                              ...next[idx],
                              foodItemId: preset.id,
                              name: preset.name,
                              category: preset.category || item.category,
                              unit: preset.unit || next[idx].unit,
                            };
                            return next;
                          });
                        }
                      } else {
                        onUpdateItemRow(idx, 'foodItemId', '');
                        onUpdateItemRow(idx, 'name', '');
                      }
                    }}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  >
                    <option value="">Pilih {CAT_META[item.category].label}…</option>
                    {categoryPresets.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.unit})
                      </option>
                    ))}
                    <option value="CUSTOM">Tulis Manual / Barang Baru…</option>
                  </select>
                </div>

                <div className="grid grid-cols-3 sm:contents gap-2">
                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-semibold text-slate-500 block mb-1">Qty</label>
                    <input
                      type="number"
                      step="any"
                      placeholder="1"
                      value={item.qty}
                      onChange={(e) => onUpdateItemRow(idx, 'qty', e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-800 outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                      required
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-semibold text-slate-500 block mb-1">Satuan</label>
                    <select
                      value={item.unit}
                      onChange={(e) => onUpdateItemRow(idx, 'unit', e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 text-xs font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                    >
                      <option value="">Satuan…</option>
                      {presetUnits.map((u) => (
                        <option key={u.id} value={u.name}>
                          {u.name}
                        </option>
                      ))}
                      {presetUnits.length === 0 &&
                        FALLBACK_UNITS.map((u) => (
                          <option key={u} value={u}>
                            {u}
                          </option>
                        ))}
                      {item.unit && !presetUnits.some((u) => u.name === item.unit) && (
                        <option value={item.unit}>{item.unit}</option>
                      )}
                    </select>
                  </div>
                  <div className="sm:col-span-3">
                    <label className="text-[11px] font-semibold text-slate-500 block mb-1">Harga (Rp)</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      placeholder="25.000"
                      value={formatThousands(item.cost)}
                      onChange={(e) => onUpdateItemRow(idx, 'cost', stripNonDigits(e.target.value))}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-bold text-emerald-700 outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                      required
                    />
                  </div>
                </div>

                {(!selectedPresetId || selectedPresetId === 'CUSTOM') && (
                  <div className="sm:col-span-12">
                    <input
                      type="text"
                      placeholder={`Ketik nama barang ${CAT_META[item.category].label.toLowerCase()}…`}
                      value={item.name}
                      onChange={(e) => onUpdateItemRow(idx, 'name', e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-semibold outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                      required
                    />
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Add Buttons */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {(['LAUK', 'SAYUR', 'BUMBU', 'LAINNYA'] as const).map((catKey) => {
          const meta = CAT_META[catKey];
          const Icon = meta.icon;
          return (
            <button
              key={catKey}
              type="button"
              onClick={() => onAddItemRow(catKey)}
              className={cn(
                'py-2 px-2.5 rounded-xl border font-bold text-xs flex items-center justify-center gap-1.5 transition-colors active:scale-95 cursor-pointer bg-white hover:bg-slate-50',
                'border-slate-200 text-slate-700'
              )}
            >
              <Plus size={13} className="text-emerald-600" />
              <Icon size={13} />
              <span>{meta.label}</span>
            </button>
          );
        })}
      </div>

      {/* Subtotal Summary */}
      {items.length > 0 && (
        <div className="bg-white border border-emerald-200/80 rounded-xl p-3 space-y-2.5">
          <div className="flex flex-wrap gap-1.5">
            {(['LAUK', 'SAYUR', 'BUMBU', 'LAINNYA'] as const).map((catKey) => {
              if (totals[catKey] <= 0) return null;
              const meta = CAT_META[catKey];
              return (
                <span
                  key={catKey}
                  className={cn('text-[11px] font-bold px-2.5 py-1 rounded-lg border', meta.subtotalBg)}
                >
                  {meta.label}: {formatIDR(totals[catKey])}
                </span>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <span className="text-xs font-bold text-slate-700">
              Total Belanja Nota ({items.length} item)
            </span>
            <span className="text-sm font-extrabold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-lg border border-emerald-200">
              {formatIDR(grandTotal)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
