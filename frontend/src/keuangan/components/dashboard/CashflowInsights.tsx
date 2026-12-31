import { Link } from 'react-router-dom';
import { useMemo, useState } from 'react';
import { ArrowRight, BarChart3, ChevronRight, PieChart } from 'lucide-react';
import { cn, formatIDR } from '../../lib/utils';

export type MonthlyCategoryRow = {
  month: string;
  categoryId: string | number;
  categoryName: string;
  categoryType: 'INCOME' | 'EXPENSE';
  total: number;
};

export type DashboardTransactionRow = {
  id: string | number;
  date: string;
  amount: number;
  note?: string;
  categoryId?: string;
  category?: {
    id?: string;
    name?: string;
    type?: 'INCOME' | 'EXPENSE';
  };
  wallet?: {
    id?: string;
    name?: string;
  };
};

const EXCLUDED_CATEGORIES = new Set([
  'MUTASI_KELUAR',
  'MUTASI_MASUK',
  'IN_TRANSFER',
  'OUT_TRANSFER',
  'PENYESUAIAN_MASUK',
  'PENYESUAIAN_KELUAR',
]);

function formatShortIDR(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) {
    return `${(value / 1_000_000_000).toFixed(1).replace('.', ',')}M`;
  }
  if (abs >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(abs >= 10_000_000 ? 0 : 1).replace('.', ',')}jt`;
  }
  if (abs >= 1_000) {
    return `${Math.round(value / 1_000)}rb`;
  }
  return String(Math.round(value));
}

function getLastSixMonths(): { key: string; label: string; fullLabel: string }[] {
  const items: { key: string; label: string; fullLabel: string }[] = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString('id-ID', { month: 'short' }).replace('.', '');
    const fullLabel = d.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    items.push({ key, label, fullLabel });
  }
  return items;
}

const EXPENSE_BAR_COLORS = [
  'bg-emerald-700',
  'bg-teal-600',
  'bg-amber-600',
  'bg-slate-600',
  'bg-sky-600',
  'bg-rose-600',
];

const INCOME_BAR_COLORS = [
  'bg-emerald-600',
  'bg-teal-600',
  'bg-sky-600',
  'bg-emerald-800',
  'bg-slate-600',
  'bg-amber-600',
];

type CashflowInsightsProps = {
  monthlyCategories: MonthlyCategoryRow[];
  periodTransactions: DashboardTransactionRow[];
  periodIncome: number;
  periodExpense: number;
  onSelectCategoryType: (type: 'INCOME' | 'EXPENSE') => void;
};

export default function CashflowInsights({
  monthlyCategories,
  periodTransactions,
  periodIncome,
  periodExpense,
  onSelectCategoryType,
}: CashflowInsightsProps) {
  const [categoryTab, setCategoryTab] = useState<'EXPENSE' | 'INCOME'>('EXPENSE');
  const [activeMonthKey, setActiveMonthKey] = useState<string | null>(null);

  const months = useMemo(() => {
    const list = getLastSixMonths();
    const totals: Record<string, { income: number; expense: number }> = {};
    list.forEach((m) => {
      totals[m.key] = { income: 0, expense: 0 };
    });

    monthlyCategories.forEach((row) => {
      if (EXCLUDED_CATEGORIES.has(String(row.categoryId))) return;
      if (!totals[row.month]) return;
      const amt = Number(row.total) || 0;
      if (row.categoryType === 'INCOME') totals[row.month].income += amt;
      if (row.categoryType === 'EXPENSE') totals[row.month].expense += amt;
    });

    return list.map((m) => ({
      ...m,
      income: totals[m.key].income,
      expense: totals[m.key].expense,
      net: totals[m.key].income - totals[m.key].expense,
    }));
  }, [monthlyCategories]);

  const maxMonthlyValue = useMemo(() => {
    const maxVal = Math.max(
      ...months.map((m) => Math.max(m.income, m.expense)),
      1
    );
    return maxVal;
  }, [months]);

  const hasMonthlyData = useMemo(
    () => months.some((m) => m.income > 0 || m.expense > 0),
    [months]
  );

  const selectedMonth = useMemo(() => {
    if (activeMonthKey) {
      return months.find((m) => m.key === activeMonthKey) ?? months[months.length - 1];
    }
    return months[months.length - 1];
  }, [months, activeMonthKey]);

  const categorySummary = useMemo(() => {
    const map: Record<
      string,
      { id: string; name: string; total: number; count: number }
    > = {};
    let grandTotal = 0;

    periodTransactions.forEach((tx) => {
      const catId = String(tx.categoryId || tx.category?.id || 'UNRESOLVED');
      if (EXCLUDED_CATEGORIES.has(catId)) return;
      if (tx.category?.type !== categoryTab) return;

      const amt = Number(tx.amount) || 0;
      if (amt <= 0) return;

      grandTotal += amt;
      if (!map[catId]) {
        map[catId] = {
          id: catId,
          name: tx.category?.name || 'Lain-lain',
          total: 0,
          count: 0,
        };
      }
      map[catId].total += amt;
      map[catId].count += 1;
    });

    const sorted = Object.values(map).sort((a, b) => b.total - a.total);
    return {
      rows: sorted.slice(0, 6),
      otherCount: Math.max(sorted.length - 6, 0),
      otherTotal: sorted.slice(6).reduce((acc, item) => acc + item.total, 0),
      grandTotal,
      totalCategories: sorted.length,
    };
  }, [periodTransactions, categoryTab]);

  const netPeriod = periodIncome - periodExpense;
  const barColors = categoryTab === 'EXPENSE' ? EXPENSE_BAR_COLORS : INCOME_BAR_COLORS;

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
      {/* Left: 6-Month Cashflow Bar Chart */}
      <div className="lg:col-span-7 bg-surface border border-line rounded-2xl p-6 flex flex-col justify-between">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-line">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <BarChart3 size={16} aria-hidden="true" className="text-brand-solid flex-shrink-0" />
              <h3 className="text-base font-bold text-ink tracking-tight">
                Tren Arus Kas 6 Bulan
              </h3>
            </div>
            <p className="text-xs text-ink-secondary mt-0.5">
              Perbandingan pemasukan dan pengeluaran per bulan (non-mutasi).
            </p>
          </div>

          <div className="flex items-center gap-3 flex-shrink-0 text-xs">
            <span className="inline-flex items-center gap-1.5 text-ink-secondary font-medium">
              <span className="w-2.5 h-2.5 rounded-xs bg-brand-solid" aria-hidden="true" />
              Masuk
            </span>
            <span className="inline-flex items-center gap-1.5 text-ink-secondary font-medium">
              <span className="w-2.5 h-2.5 rounded-xs bg-rose-600" aria-hidden="true" />
              Keluar
            </span>
          </div>
        </div>

        {/* Selected Month Summary Strip */}
        <div className="grid grid-cols-3 gap-3 py-3.5 border-b border-line/70 text-xs">
          <div>
            <p className="text-[11px] text-ink-muted font-medium truncate">
              {selectedMonth?.fullLabel}
            </p>
            <p className="font-bold text-emerald-700 tabular-nums mt-0.5 truncate">
              +{formatIDR(selectedMonth?.income || 0)}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-ink-muted font-medium">Pengeluaran</p>
            <p className="font-bold text-rose-700 tabular-nums mt-0.5 truncate">
              -{formatIDR(selectedMonth?.expense || 0)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] text-ink-muted font-medium">Selisih bulan</p>
            <p
              className={cn(
                'font-bold tabular-nums mt-0.5 truncate',
                (selectedMonth?.net || 0) >= 0 ? 'text-ink' : 'text-rose-700'
              )}
            >
              {(selectedMonth?.net || 0) >= 0 ? '+' : ''}
              {formatIDR(selectedMonth?.net || 0)}
            </p>
          </div>
        </div>

        {/* Grouped Vertical Bars */}
        {!hasMonthlyData ? (
          <div className="h-[210px] flex items-center justify-center text-xs text-ink-muted">
            Belum ada data transaksi pada 6 bulan terakhir.
          </div>
        ) : (
          <div className="pt-5 pb-1">
            <div className="relative h-[196px] flex items-end gap-2 sm:gap-4">
              {/* Quiet horizontal baseline grid */}
              <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
                {[1, 0.5, 0].map((ratio) => (
                  <div key={ratio} className="flex items-center gap-2 w-full">
                    <span className="w-10 text-[10px] text-ink-muted tabular-nums text-right flex-shrink-0">
                      {ratio === 0 ? '0' : formatShortIDR(maxMonthlyValue * ratio)}
                    </span>
                    <div className="flex-1 border-b border-dashed border-line" />
                  </div>
                ))}
              </div>

              {/* Bars */}
              <div className="relative z-10 flex-1 pl-12 h-full flex items-end justify-between gap-2 sm:gap-3">
                {months.map((m) => {
                  const incPct = m.income > 0 ? Math.max((m.income / maxMonthlyValue) * 100, 3) : 0;
                  const expPct = m.expense > 0 ? Math.max((m.expense / maxMonthlyValue) * 100, 3) : 0;
                  const isSelected = selectedMonth?.key === m.key;

                  return (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => setActiveMonthKey(m.key)}
                      onMouseEnter={() => setActiveMonthKey(m.key)}
                      onFocus={() => setActiveMonthKey(m.key)}
                      className={cn(
                        'flex-1 h-full flex flex-col items-center justify-end rounded-lg px-1 pt-2 pb-1 transition-colors cursor-pointer group focus-visible:outline-2 focus-visible:outline-brand',
                        isSelected ? 'bg-surface-subtle/80' : 'hover:bg-surface-subtle/40'
                      )}
                      aria-label={`${m.fullLabel}: pemasukan ${formatIDR(m.income)}, pengeluaran ${formatIDR(m.expense)}`}
                    >
                      <div className="w-full max-w-[44px] flex-1 flex items-end justify-center gap-1">
                        <div
                          className="flex-1 max-w-[16px] rounded-t-sm bg-brand-solid transition-colors group-hover:bg-brand-hover"
                          style={{ height: `${incPct}%` }}
                        />
                        <div
                          className="flex-1 max-w-[16px] rounded-t-sm bg-rose-600/90 transition-colors group-hover:bg-rose-700"
                          style={{ height: `${expPct}%` }}
                        />
                      </div>
                      <span
                        className={cn(
                          'mt-2 text-[11px] font-medium capitalize',
                          isSelected ? 'text-ink font-semibold' : 'text-ink-muted'
                        )}
                      >
                        {m.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        <div className="pt-4 mt-3 border-t border-line flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-ink-secondary">
            Selisih periode aktif:{' '}
            <strong
              className={cn(
                'tabular-nums font-semibold',
                netPeriod >= 0 ? 'text-emerald-700' : 'text-rose-700'
              )}
            >
              {netPeriod >= 0 ? '+' : ''}
              {formatIDR(netPeriod)}
            </strong>
          </span>
          <Link
            to="/dashboard/keuangan/grafik"
            className="inline-flex items-center gap-1 font-semibold text-brand-solid hover:text-brand-hover hover:underline whitespace-nowrap"
          >
            Analitik Lengkap
            <ArrowRight size={13} aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Right: Period Category Breakdown */}
      <div className="lg:col-span-5 bg-surface border border-line rounded-2xl p-6 flex flex-col justify-between">
        <div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-line">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <PieChart size={16} aria-hidden="true" className="text-brand-solid flex-shrink-0" />
                <h3 className="text-base font-bold text-ink tracking-tight">
                  Detail per Kategori
                </h3>
              </div>
              <p className="text-xs text-ink-secondary mt-0.5">
                {categorySummary.totalCategories} kategori aktif pada periode terpilih.
              </p>
            </div>

            <div className="inline-flex items-center gap-1 bg-surface-subtle p-0.5 rounded-lg border border-line flex-shrink-0 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setCategoryTab('EXPENSE')}
                className={cn(
                  'px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap',
                  categoryTab === 'EXPENSE'
                    ? 'bg-surface text-ink shadow-2xs border border-line'
                    : 'text-ink-secondary hover:text-ink border border-transparent'
                )}
              >
                Keluar
              </button>
              <button
                type="button"
                onClick={() => setCategoryTab('INCOME')}
                className={cn(
                  'px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap',
                  categoryTab === 'INCOME'
                    ? 'bg-surface text-ink shadow-2xs border border-line'
                    : 'text-ink-secondary hover:text-ink border border-transparent'
                )}
              >
                Masuk
              </button>
            </div>
          </div>

          {/* Total header */}
          <div className="flex items-baseline justify-between gap-2 py-3.5 border-b border-line/70">
            <span className="text-xs text-ink-secondary font-medium">
              Total {categoryTab === 'EXPENSE' ? 'pengeluaran' : 'pemasukan'} terkategori
            </span>
            <span className="text-sm font-bold text-ink tabular-nums">
              {formatIDR(categorySummary.grandTotal)}
            </span>
          </div>

          {/* Category rows */}
          <div className="divide-y divide-line/60 mt-1">
            {categorySummary.rows.length === 0 ? (
              <div className="py-12 text-center text-xs text-ink-muted">
                Tidak ada transaksi {categoryTab === 'EXPENSE' ? 'pengeluaran' : 'pemasukan'} pada periode ini.
              </div>
            ) : (
              categorySummary.rows.map((cat, idx) => {
                const pct =
                  categorySummary.grandTotal > 0
                    ? (cat.total / categorySummary.grandTotal) * 100
                    : 0;
                const barClass = barColors[idx % barColors.length];

                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => onSelectCategoryType(categoryTab)}
                    className="w-full text-left py-3 hover:bg-surface-subtle/50 -mx-2 px-2 rounded-lg transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                      <span className="font-medium text-ink truncate">
                        {cat.name}
                        <span className="ml-1.5 text-[10px] text-ink-muted font-normal tabular-nums">
                          {cat.count}x
                        </span>
                      </span>
                      <span className="flex-shrink-0 text-right tabular-nums">
                        <strong className="font-semibold text-ink">{formatIDR(cat.total)}</strong>
                        <span className="ml-1.5 text-[11px] text-ink-muted">
                          {pct.toFixed(1)}%
                        </span>
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-surface-subtle rounded-full overflow-hidden">
                      <div
                        className={cn('h-full rounded-full', barClass)}
                        style={{ width: `${Math.max(pct, 2)}%` }}
                      />
                    </div>
                  </button>
                );
              })
            )}

            {categorySummary.otherCount > 0 && (
              <div className="py-2.5 flex items-center justify-between text-xs text-ink-muted">
                <span>+ {categorySummary.otherCount} kategori lainnya</span>
                <span className="font-medium tabular-nums">
                  {formatIDR(categorySummary.otherTotal)}
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="pt-4 mt-2 border-t border-line flex items-center justify-end">
          <button
            type="button"
            onClick={() => onSelectCategoryType(categoryTab)}
            className="inline-flex items-center gap-0.5 text-xs font-semibold text-brand-solid hover:text-brand-hover hover:underline cursor-pointer whitespace-nowrap"
          >
            Buka rincian semua transaksi
            <ChevronRight size={14} aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
