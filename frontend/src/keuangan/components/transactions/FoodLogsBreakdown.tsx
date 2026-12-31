import { ShoppingBag } from 'lucide-react';
import { cn, formatIDR } from '../../lib/utils';
import type { FoodLogItem } from '../../types/transactions';

interface FoodLogsBreakdownProps {
  logs: FoodLogItem[];
  compact?: boolean;
}

const CATEGORY_META: Record<string, { label: string; badgeClass: string }> = {
  LAUK: { label: 'Lauk', badgeClass: 'bg-amber-50 text-amber-800 border-amber-200' },
  SAYUR: { label: 'Sayur', badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  BUMBU: { label: 'Bumbu', badgeClass: 'bg-orange-50 text-orange-800 border-orange-200' },
  LAINNYA: { label: 'Lainnya', badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200' },
};

export default function FoodLogsBreakdown({ logs, compact = false }: FoodLogsBreakdownProps) {
  if (!logs || logs.length === 0) return null;

  const totalCost = logs.reduce((acc, curr) => acc + (Number(curr.cost) || 0), 0);

  if (compact) {
    return (
      <div className="mt-2 pt-2 border-t border-slate-100 space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
          <span className="inline-flex items-center gap-1 text-emerald-700">
            <ShoppingBag size={12} /> {logs.length} Item Belanja
          </span>
          <span className="font-bold text-emerald-700">{formatIDR(totalCost)}</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {logs.map((log, idx) => {
            const cat = log.foodItem?.category || 'LAINNYA';
            const meta = CATEGORY_META[cat] || CATEGORY_META.LAINNYA;
            return (
              <div
                key={log.id || idx}
                className="inline-flex items-center gap-1.5 bg-slate-50 border border-slate-200/70 rounded-lg px-2 py-1 text-[11px]"
              >
                <span className={cn('text-[10px] font-bold px-1.5 py-0.2 rounded border', meta.badgeClass)}>
                  {meta.label}
                </span>
                <span className="font-semibold text-slate-800">{log.foodItem?.name || log.note || 'Item'}</span>
                <span className="text-slate-400">({log.qty} {log.unit})</span>
                <span className="font-bold text-emerald-700">{formatIDR(Number(log.cost))}</span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="pt-2 border-t border-slate-100">
      <div className="bg-slate-50/80 border border-slate-200/80 rounded-2xl p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
            <ShoppingBag size={13} className="text-emerald-600" />
            Rincian Belanja ({logs.length} item)
          </span>
          <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100/70 px-2.5 py-0.5 rounded-lg">
            Total {formatIDR(totalCost)}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {logs.map((log, idx) => {
            const cat = log.foodItem?.category || 'LAINNYA';
            const meta = CATEGORY_META[cat] || CATEGORY_META.LAINNYA;

            return (
              <div
                key={log.id || idx}
                className="bg-white border border-slate-200/80 p-2.5 rounded-xl shadow-2xs flex justify-between items-center gap-2 text-xs"
              >
                <div className="min-w-0">
                  <span className={cn('text-[10px] font-bold px-1.5 py-0.2 rounded border inline-block mb-1', meta.badgeClass)}>
                    {meta.label}
                  </span>
                  <span className="font-bold text-slate-800 block truncate">
                    {log.foodItem?.name || log.note || 'Item'}
                  </span>
                  <span className="text-[11px] text-slate-500 font-medium">
                    {log.qty} {log.unit}
                  </span>
                </div>
                <span className="font-bold text-emerald-700 whitespace-nowrap">
                  {formatIDR(Number(log.cost))}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
