import { useState, useEffect, useCallback } from 'react';
import {
  FileDown,
  Plus,
  RefreshCw,
  Calendar,
  Wallet,
  Pencil,
  Trash2,
} from 'lucide-react';
import { API_URL } from '../lib/config';
import { useAuth } from '../../contexts/AuthContext';
import { hasKeuanganWrite } from '../../utils/permissions';
import WalletBudgetModal from '../components/wallets/WalletBudgetModal';
import type { WalletItem } from '../components/wallets/WalletFormModal';
import {
  downloadRabPlanPdf,
  downloadSpjPdf,
  sortWalletsForRab,
  WALLET_RAB_META,
  type BudgetLineItem,
  type WalletBudgetSummary,
} from '../lib/budgetPdfGenerator';

function getWibMonthOffset(offsetMonths = 0) {
  const now = new Date(Date.now() + 7 * 60 * 60 * 1000);
  const y = now.getUTCFullYear();
  const m = now.getUTCMonth() + offsetMonths;
  const target = new Date(Date.UTC(y, m, 1));
  return `${target.getUTCFullYear()}-${String(target.getUTCMonth() + 1).padStart(2, '0')}`;
}

const formatIDR = (amount: number) =>
  `${amount < 0 ? '-' : ''}` +
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(Math.abs(amount));

export default function BudgetsPage() {
  const { user } = useAuth();
  const canWrite = hasKeuanganWrite(user);
  const thisMonth = getWibMonthOffset(0);
  const nextMonth = getWibMonthOffset(1);
  const [month, setMonth] = useState(thisMonth);
  const [walletSummaries, setWalletSummaries] = useState<WalletBudgetSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeWallet, setActiveWallet] = useState<WalletItem | null>(null);
  const [editingItem, setEditingItem] = useState<BudgetLineItem | null>(null);
  const [showModal, setShowModal] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('myalbana_token');
      const res = await fetch(`${API_URL}/api/keuangan/wallets/budgets/summary?month=${month}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        const raw: WalletBudgetSummary[] = Array.isArray(data?.wallets) ? data.wallets : [];
        setWalletSummaries(sortWalletsForRab(raw));
      }
    } catch (err) {
      console.error('Failed to load budget summary:', err);
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const totalPlan = walletSummaries.reduce((s, w) => s + w.totalBudget, 0);
  const totalPos = walletSummaries.reduce((s, w) => s + w.budgetedCount, 0);

  const openManage = (w: WalletBudgetSummary, item?: BudgetLineItem) => {
    setActiveWallet({
      id: w.walletId,
      name: w.walletName,
      holderName: w.holderName || '',
      balance: w.balance,
      isActive: true,
    });
    setEditingItem(item ?? null);
    setShowModal(true);
  };

  const handleDeleteItem = async (w: WalletBudgetSummary, item: BudgetLineItem) => {
    if (!item.id) return;
    if (!confirm(`Hapus pos "${item.uraian || item.categoryName}" dari ${w.walletName} (${month})?`)) {
      return;
    }
    try {
      const token = localStorage.getItem('myalbana_token');
      const res = await fetch(`${API_URL}/api/keuangan/wallets/${w.walletId}/budgets/${item.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        await loadData();
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err.error || 'Gagal menghapus pos anggaran.');
      }
    } catch (err) {
      console.error('Delete budget item failed:', err);
      alert('Terjadi kesalahan saat menghapus pos anggaran.');
    }
  };

  return (
    <div className="min-h-full bg-canvas text-ink p-4 pb-24 sm:p-6 md:p-7 md:pb-10">
      <div className="max-w-[1440px] mx-auto space-y-5">
        {/* Header */}
        <header className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div className="min-w-0 space-y-1">
            <h1 className="text-xl sm:text-2xl font-bold text-ink tracking-tight">
              Anggaran (RAB)
            </h1>
            <p className="text-ink-secondary text-xs sm:text-sm">
              Susun rencana anggaran bulanan per dompet, lalu cetak PDF RAB atau laporan SPJ.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2 w-full lg:flex lg:w-auto shrink-0">
            <button
              type="button"
              onClick={() => downloadRabPlanPdf(walletSummaries, month)}
              disabled={loading || totalPos === 0}
              className="min-h-[44px] px-3 sm:px-4 py-2.5 bg-brand-solid hover:bg-brand-hover active:bg-brand-active text-brand-ink rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50 whitespace-nowrap transition-colors cursor-pointer"
            >
              <FileDown size={16} />
              <span className="sm:hidden">PDF RAB</span>
              <span className="hidden sm:inline">Download PDF RAB</span>
            </button>
            <button
              type="button"
              onClick={() => downloadSpjPdf(walletSummaries, month)}
              disabled={loading || walletSummaries.length === 0}
              className="min-h-[44px] px-3 sm:px-4 py-2.5 bg-surface hover:bg-surface-subtle text-ink border border-line rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50 whitespace-nowrap transition-colors cursor-pointer"
            >
              <FileDown size={16} />
              <span className="sm:hidden">PDF SPJ</span>
              <span className="hidden sm:inline">Download PDF SPJ</span>
            </button>
          </div>
        </header>

        {/* Month Selector & Summary */}
        <section className="bg-surface border border-line rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full lg:w-auto">
            <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
              <button
                type="button"
                onClick={() => setMonth(thisMonth)}
                className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                  month === thisMonth
                    ? 'bg-brand-solid text-brand-ink border-brand-solid'
                    : 'bg-canvas text-ink-secondary border-line hover:bg-surface-subtle'
                }`}
              >
                <span className="sm:hidden">Bulan ini</span>
                <span className="hidden sm:inline">Bulan ini ({thisMonth})</span>
              </button>
              <button
                type="button"
                onClick={() => setMonth(nextMonth)}
                className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                  month === nextMonth
                    ? 'bg-brand-solid text-brand-ink border-brand-solid'
                    : 'bg-canvas text-ink-secondary border-line hover:bg-surface-subtle'
                }`}
              >
                <span className="sm:hidden">Bulan depan</span>
                <span className="hidden sm:inline">Bulan depan ({nextMonth})</span>
              </button>
            </div>
            <div className="relative flex items-center w-full sm:w-auto">
              <Calendar size={15} className="text-ink-muted absolute left-3 pointer-events-none" />
              <input
                type="month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                aria-label="Pilih bulan RAB"
                className="w-full sm:w-auto min-h-[42px] bg-canvas border border-line rounded-xl pl-9 pr-3 py-2 text-xs font-semibold text-ink outline-none focus:border-brand"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-3 lg:pt-0 border-t lg:border-t-0 border-line tabular-nums lg:flex lg:items-center lg:gap-7 shrink-0">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-ink-muted">Total rencana RAB</p>
              <p className="text-base sm:text-lg font-bold text-brand-solid truncate">{formatIDR(totalPlan)}</p>
            </div>
            <div className="min-w-0 text-right lg:text-left">
              <p className="text-[11px] font-medium text-ink-muted">Pos dianggarkan</p>
              <p className="text-base sm:text-lg font-bold text-ink">{totalPos} pos</p>
            </div>
          </div>
        </section>

        {/* RAB List grouped by Wallet */}
        {loading ? (
          <div className="bg-surface border border-line rounded-2xl p-8 flex items-center justify-center gap-2 text-sm text-ink-muted">
            <RefreshCw size={16} className="motion-safe:animate-spin" />
            <span>Memuat data RAB…</span>
          </div>
        ) : (
          <div className="space-y-4">
            {walletSummaries.map((w) => {
              const planItems = w.items.filter((i) => !i.isUnbudgeted && i.budget !== null);
              return (
                <section
                  key={w.walletId}
                  className="bg-surface border border-line rounded-2xl overflow-hidden shadow-xs"
                >
                  {/* Wallet Card Header */}
                  <div className="p-4 sm:px-5 sm:py-3.5 bg-surface-subtle border-b border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200/70 text-brand-solid flex items-center justify-center shrink-0">
                        <Wallet size={17} />
                      </div>
                      <div className="min-w-0">
                        <h2 className="text-sm sm:text-base font-bold text-ink truncate">
                          {WALLET_RAB_META[w.walletId]?.shortLabel || w.walletName}
                        </h2>
                        <p className="text-xs text-ink-muted truncate">
                          {w.walletName}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2.5 sm:pt-0 border-t sm:border-t-0 border-line/70">
                      <div className="text-left sm:text-right tabular-nums">
                        <p className="text-[11px] text-ink-muted">Subtotal RAB</p>
                        <p className="text-sm font-bold text-brand-solid">
                          {formatIDR(w.totalBudget)}
                        </p>
                      </div>
                      {canWrite && (
                        <button
                          type="button"
                          onClick={() => openManage(w)}
                          className="min-h-[40px] px-3.5 py-2 rounded-xl bg-surface border border-emerald-200 text-brand-solid hover:bg-emerald-50 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
                        >
                          <Plus size={14} />
                          <span>Atur pos</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {planItems.length === 0 ? (
                    <div className="px-4 sm:px-5 py-4 text-xs text-ink-muted">
                      Belum ada pos anggaran pada bulan {month}. Klik <strong>Atur pos</strong> untuk menambahkan.
                    </div>
                  ) : (
                    <>
                      {/* Mobile Card List (zero horizontal scroll!) */}
                      <div className="md:hidden divide-y divide-line">
                        {planItems.map((item, idx) => {
                          const hasMeta =
                            (item.qty !== null && item.qty !== undefined) ||
                            Boolean(item.satuan) ||
                            (item.unitPrice !== null && item.unitPrice !== undefined);
                          const attachmentUrl = item.attachmentKey
                            ? `${API_URL}/api/keuangan/wallets/budgets/attachment/${encodeURIComponent(item.attachmentKey)}`
                            : null;

                          return (
                            <div
                              key={item.id ?? `${item.categoryId}-${idx}`}
                              className="p-4 space-y-2.5"
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0 flex-1">
                                  <p className="text-sm font-semibold text-ink leading-snug break-words">
                                    <span className="text-ink-muted font-medium tabular-nums mr-1.5">
                                      {idx + 1}.
                                    </span>
                                    {item.uraian || item.categoryName}
                                  </p>
                                  {item.uraian && item.uraian.toLowerCase() !== item.categoryName.toLowerCase() && (
                                    <p className="text-[11px] text-ink-muted mt-0.5 truncate">
                                      {item.categoryName}
                                    </p>
                                  )}
                                </div>
                                <p className="text-sm font-bold text-ink tabular-nums shrink-0">
                                  {formatIDR(item.budget || 0)}
                                </p>
                              </div>

                              {hasMeta && (
                                <p className="text-xs text-ink-secondary tabular-nums">
                                  {item.qty !== null && item.qty !== undefined ? item.qty : '-'}
                                  {item.satuan ? ` ${item.satuan}` : ''}
                                  {item.unitPrice !== null && item.unitPrice !== undefined
                                    ? ` × ${formatIDR(item.unitPrice)}`
                                    : ''}
                                </p>
                              )}

                              {item.note && (
                                <p className="text-xs text-ink-secondary bg-canvas border border-line rounded-xl px-3 py-2 leading-relaxed break-words">
                                  {item.note}
                                </p>
                              )}

                              <div className="flex items-center justify-between gap-2 pt-1">
                                <div>
                                  {attachmentUrl && (
                                    <a
                                      href={attachmentUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      title="Buka gambar"
                                      className="inline-flex items-center gap-2 text-xs font-medium text-brand-solid"
                                    >
                                      <img
                                        src={attachmentUrl}
                                        alt={item.uraian || item.categoryName}
                                        className="w-11 h-11 rounded-lg object-cover border border-line"
                                      />
                                      <span>Lihat foto</span>
                                    </a>
                                  )}
                                </div>
                                {canWrite && (
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => openManage(w, item)}
                                      className="min-h-[38px] px-3 py-1.5 rounded-xl bg-surface-subtle hover:bg-emerald-50 hover:text-brand-solid text-ink-secondary text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                                    >
                                      <Pencil size={13} />
                                      <span>Edit</span>
                                    </button>
                                    {item.id && (
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteItem(w, item)}
                                        aria-label={`Hapus ${item.uraian || item.categoryName}`}
                                        className="min-h-[38px] w-10 rounded-xl bg-surface-subtle hover:bg-rose-50 text-ink-muted hover:text-rose-700 inline-flex items-center justify-center transition-colors cursor-pointer"
                                      >
                                        <Trash2 size={14} />
                                      </button>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}

                        <div className="px-4 py-3 bg-canvas border-t border-line flex items-center justify-between text-xs">
                          <span className="font-semibold text-ink-secondary">
                            Subtotal {WALLET_RAB_META[w.walletId]?.shortLabel || w.walletName}
                          </span>
                          <span className="font-bold text-brand-solid tabular-nums">
                            {formatIDR(w.totalBudget)}
                          </span>
                        </div>
                      </div>

                      {/* Desktop Table */}
                      <div className="hidden md:block overflow-x-auto">
                        <table className="w-full min-w-[970px] table-fixed text-left text-xs border-collapse">
                          <colgroup>
                            <col className="w-[44px]" />
                            <col className="w-[210px]" />
                            <col className="w-[82px]" />
                            <col className="w-[54px]" />
                            <col className="w-[108px]" />
                            <col className="w-[116px]" />
                            <col />
                            <col className="w-[70px]" />
                            <col className="w-[116px]" />
                          </colgroup>
                          <thead className="bg-canvas text-ink-secondary border-b border-line">
                            <tr>
                              <th className="py-2.5 px-2.5 font-semibold text-center border-r border-line">No</th>
                              <th className="py-2.5 px-3 font-semibold border-r border-line">Uraian</th>
                              <th className="py-2.5 px-2.5 font-semibold text-center border-r border-line">Satuan</th>
                              <th className="py-2.5 px-2 font-semibold text-center border-r border-line">Jml</th>
                              <th className="py-2.5 px-3 font-semibold text-right border-r border-line">Harga</th>
                              <th className="py-2.5 px-3 font-semibold text-right border-r border-line">Total (Rp)</th>
                              <th className="py-2.5 px-3 font-semibold border-r border-line">Keterangan</th>
                              <th className="py-2.5 px-2 font-semibold text-center border-r border-line">Gambar</th>
                              <th className="py-2.5 px-2 font-semibold text-center">Aksi</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-line">
                            {planItems.map((item, idx) => (
                              <tr key={item.id ?? `${item.categoryId}-${idx}`} className="hover:bg-emerald-50/30 transition-colors">
                                <td className="py-2.5 px-2.5 text-center text-ink-muted tabular-nums border-r border-line/60">
                                  {idx + 1}
                                </td>
                                <td className="py-2.5 px-3 border-r border-line/60">
                                  <p className="font-semibold text-ink leading-snug">
                                    {item.uraian || item.categoryName}
                                  </p>
                                  {item.uraian && item.uraian.toLowerCase() !== item.categoryName.toLowerCase() && (
                                    <p className="text-[11px] text-ink-muted mt-0.5 truncate">
                                      {item.categoryName}
                                    </p>
                                  )}
                                </td>
                                <td className="py-2.5 px-2.5 text-center text-ink-secondary border-r border-line/60 whitespace-nowrap">
                                  {item.satuan || '-'}
                                </td>
                                <td className="py-2.5 px-2 text-center text-ink tabular-nums border-r border-line/60 whitespace-nowrap">
                                  {item.qty !== null && item.qty !== undefined ? item.qty : '-'}
                                </td>
                                <td className="py-2.5 px-3 text-right text-ink-secondary tabular-nums border-r border-line/60 whitespace-nowrap">
                                  {item.unitPrice !== null && item.unitPrice !== undefined
                                    ? formatIDR(item.unitPrice)
                                    : '-'}
                                </td>
                                <td className="py-2.5 px-3 text-right font-bold tabular-nums text-ink border-r border-line/60 whitespace-nowrap">
                                  {formatIDR(item.budget || 0)}
                                </td>
                                <td className="py-2.5 px-3 text-ink-secondary leading-relaxed border-r border-line/60">
                                  {item.note || '-'}
                                </td>
                                <td className="py-2 px-2 text-center whitespace-nowrap border-r border-line/60">
                                  {item.attachmentKey ? (
                                    <a
                                      href={`${API_URL}/api/keuangan/wallets/budgets/attachment/${encodeURIComponent(item.attachmentKey)}`}
                                      target="_blank"
                                      rel="noreferrer"
                                      title="Buka gambar"
                                      className="inline-flex items-center justify-center rounded-lg overflow-hidden border border-line hover:border-brand"
                                    >
                                      <img
                                        src={`${API_URL}/api/keuangan/wallets/budgets/attachment/${encodeURIComponent(item.attachmentKey)}`}
                                        alt={item.uraian || item.categoryName}
                                        className="w-10 h-10 object-cover"
                                      />
                                    </a>
                                  ) : (
                                    <span className="text-ink-muted">-</span>
                                  )}
                                </td>
                                <td className="py-2 px-2 text-center whitespace-nowrap">
                                  {canWrite ? (
                                    <div className="inline-flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() => openManage(w, item)}
                                        title="Edit item ini"
                                        className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-surface-subtle hover:bg-emerald-50 hover:text-brand-solid text-ink-secondary text-[11px] font-semibold transition-colors cursor-pointer"
                                      >
                                        <Pencil size={12} />
                                        <span>Edit</span>
                                      </button>
                                      {item.id && (
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteItem(w, item)}
                                          title="Hapus item ini"
                                          aria-label={`Hapus ${item.uraian || item.categoryName}`}
                                          className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-surface-subtle hover:bg-rose-50 text-ink-muted hover:text-rose-700 transition-colors cursor-pointer"
                                        >
                                          <Trash2 size={12} />
                                        </button>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="text-[11px] text-ink-muted">Baca saja</span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                          <tfoot className="bg-canvas border-t border-line">
                            <tr>
                              <td colSpan={5} className="py-2.5 px-3 text-right font-semibold text-ink-secondary border-r border-line">
                                Subtotal {w.walletName}
                              </td>
                              <td className="py-2.5 px-3 text-right font-bold tabular-nums text-brand-solid border-r border-line whitespace-nowrap">
                                {formatIDR(w.totalBudget)}
                              </td>
                              <td colSpan={3} className="py-2.5 px-3" />
                            </tr>
                          </tfoot>
                        </table>
                      </div>
                    </>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </div>

      <WalletBudgetModal
        isOpen={showModal}
        wallet={activeWallet}
        initialMonth={month}
        initialEditItem={editingItem}
        onClose={() => {
          setShowModal(false);
          setActiveWallet(null);
          setEditingItem(null);
        }}
        onChanged={loadData}
      />
    </div>
  );
}
