import { useState, useEffect } from 'react';
import { API_URL } from '../../lib/config';
import type { WalletBudgetSummary } from '../../lib/budgetPdfGenerator';

type BudgetRemainingHintProps = {
  walletId: string;
  date: string;
  categoryId: string;
  amount: string;
  onSelectCategory?: (categoryId: string) => void;
};

const formatIDR = (val: number) =>
  `${val < 0 ? '-' : ''}` +
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(Math.abs(val));

export default function BudgetRemainingHint({
  walletId,
  date,
  categoryId,
  amount,
  onSelectCategory,
}: BudgetRemainingHintProps) {
  const [summary, setSummary] = useState<WalletBudgetSummary | null>(null);
  const month = date && date.length >= 7 ? date.slice(0, 7) : '';

  useEffect(() => {
    if (!walletId || !month) {
      setSummary(null);
      return;
    }
    let cancelled = false;
    const token = localStorage.getItem('myalbana_token');
    fetch(`${API_URL}/api/keuangan/wallets/${walletId}/budgets?month=${month}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled) setSummary(data);
      })
      .catch(() => {
        if (!cancelled) setSummary(null);
      });
    return () => {
      cancelled = true;
    };
  }, [walletId, month]);

  if (!walletId || !month || !summary) return null;

  const budgetedItems = summary.items.filter((i) => !i.isUnbudgeted);
  if (budgetedItems.length === 0 && !categoryId) return null;

  const amountNum = Number(amount || 0);
  const matched = categoryId
    ? summary.items.find((i) => i.categoryId === categoryId)
    : null;

  if (categoryId) {
    if (matched && !matched.isUnbudgeted && matched.budget !== null) {
      const projected = matched.remaining - (Number.isFinite(amountNum) ? amountNum : 0);
      const isOver = projected < 0;
      return (
        <div
          className={`rounded-xl px-3.5 py-2.5 text-xs border ${
            isOver
              ? 'bg-amber-50 border-amber-200 text-amber-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          <p className="font-semibold">
            Sisa anggaran {matched.categoryName} ({month}):{' '}
            <span className="tabular-nums">{formatIDR(matched.remaining)}</span> dari{' '}
            <span className="tabular-nums">{formatIDR(matched.budget)}</span>
          </p>
          {amountNum > 0 && (
            <p className="mt-0.5 tabular-nums">
              {isOver
                ? `Melebihi anggaran ${formatIDR(Math.abs(projected))} — tetap bisa disimpan.`
                : `Sisa setelah transaksi ini: ${formatIDR(projected)}`}
            </p>
          )}
        </div>
      );
    }

    return (
      <div className="rounded-xl px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 text-slate-600">
        Kategori ini <strong>di luar anggaran</strong> {summary.walletName} ({month}) — tetap bisa
        disimpan (kolom Anggaran kosong, selisih minus di laporan).
      </div>
    );
  }

  // Wallet selected, category not chosen yet: show clickable quick chips
  return (
    <div className="rounded-xl px-3.5 py-2.5 bg-slate-50 border border-slate-200 space-y-1.5">
      <p className="text-[11px] font-semibold text-slate-600">
        Pos anggaran {summary.walletName} ({month}):
      </p>
      <div className="flex flex-wrap gap-1.5">
        {budgetedItems.map((item) => (
          <button
            key={item.categoryId}
            type="button"
            onClick={() => onSelectCategory?.(item.categoryId)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 active:scale-[0.98] ${
              item.remaining < 0
                ? 'bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100'
                : 'bg-white border-emerald-200 text-emerald-700 hover:bg-emerald-50'
            }`}
          >
            {item.categoryName}: sisa {formatIDR(item.remaining)}
          </button>
        ))}
      </div>
    </div>
  );
}
