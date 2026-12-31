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
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 sm:p-6 lg:p-8 pb-24 md:pb-10">
      <div className="max-w-[1600px] mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Anggaran (RAB)
            </h1>
            <p className="text-slate-500 text-xs sm:text-sm mt-1">
              Susun rencana anggaran bulanan per dompet, lalu cetak PDF RAB atau laporan SPJ.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => downloadRabPlanPdf(walletSummaries, month)}
              disabled={loading || totalPos === 0}
              className="min-h-[44px] px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs sm:text-sm font-semibold flex items-center gap-2 disabled:opacity-50 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 active:scale-[0.98]"
            >
              <FileDown size={16} />
              <span>Download PDF RAB</span>
            </button>
            <button
              type="button"
              onClick={() => downloadSpjPdf(walletSummaries, month)}
              disabled={loading || walletSummaries.length === 0}
              className="min-h-[44px] px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl text-xs sm:text-sm font-semibold flex items-center gap-2 disabled:opacity-50 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 active:scale-[0.98]"
            >
              <FileDown size={16} />
              <span>Download PDF SPJ</span>
            </button>
          </div>
        </div>

        {/* Month Selector & Summary */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <Calendar size={16} className="text-slate-400 mr-1" />
            <button
              type="button"
              onClick={() => setMonth(thisMonth)}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                month === thisMonth
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              Bulan ini ({thisMonth})
            </button>
            <button
              type="button"
              onClick={() => setMonth(nextMonth)}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                month === nextMonth
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              Bulan depan ({nextMonth})
            </button>
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              aria-label="Pilih bulan RAB"
              className="min-h-[40px] bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-800"
            />
          </div>
          <div className="flex items-center gap-6 tabular-nums">
            <div>
              <p className="text-[11px] font-medium text-slate-500">Total rencana RAB</p>
              <p className="text-lg font-bold text-emerald-700">{formatIDR(totalPlan)}</p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-500">Pos dianggarkan</p>
              <p className="text-lg font-bold text-slate-900">{totalPos} pos</p>
            </div>
          </div>
        </div>

        {/* RAB Table grouped by Wallet (NO Realisasi / Selisih here) */}
        {loading ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 flex items-center justify-center gap-2 text-sm text-slate-500">
            <RefreshCw size={16} className="motion-safe:animate-spin" />
            <span>Memuat data RAB…</span>
          </div>
        ) : (
          <div className="space-y-4">
            {walletSummaries.map((w) => {
              const planItems = w.items.filter((i) => !i.isUnbudgeted && i.budget !== null);
              return (
                <div
                  key={w.walletId}
                  className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
                >
                  <div className="px-4 sm:px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                        <Wallet size={17} />
                      </div>
                      <div className="min-w-0">
                        <h2 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                          {WALLET_RAB_META[w.walletId]?.shortLabel || w.walletName}
                        </h2>
                        <p className="text-xs text-slate-500 truncate">
                          {w.walletName}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right tabular-nums">
                        <p className="text-[11px] text-slate-500">Subtotal RAB</p>
                        <p className="text-sm font-bold text-emerald-700">
                          {formatIDR(w.totalBudget)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openManage(w)}
                        className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white border border-emerald-200 text-emerald-700 hover:bg-emerald-50 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 active:scale-[0.98]"
                      >
                        <Plus size={14} />
                        <span>Atur pos</span>
                      </button>
                    </div>
                  </div>

                  {planItems.length === 0 ? (
                    <div className="px-5 py-4 text-xs text-slate-400">
                      Belum ada pos anggaran pada bulan {month}. Klik <strong>Atur pos</strong> untuk menambahkan.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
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
                        <thead className="bg-slate-100/80 text-slate-600 border-b border-slate-200">
                          <tr>
                            <th className="py-2.5 px-2.5 font-semibold text-center border-r border-slate-200/70">NO</th>
                            <th className="py-2.5 px-3 font-semibold border-r border-slate-200/70">URAIAN</th>
                            <th className="py-2.5 px-2.5 font-semibold text-center border-r border-slate-200/70">SATUAN</th>
                            <th className="py-2.5 px-2 font-semibold text-center border-r border-slate-200/70">JML</th>
                            <th className="py-2.5 px-3 font-semibold text-right border-r border-slate-200/70">HARGA</th>
                            <th className="py-2.5 px-3 font-semibold text-right border-r border-slate-200/70">Rp</th>
                            <th className="py-2.5 px-3 font-semibold border-r border-slate-200/70">KETERANGAN</th>
                            <th className="py-2.5 px-2 font-semibold text-center border-r border-slate-200/70">GAMBAR</th>
                            <th className="py-2.5 px-2 font-semibold text-center">AKSI</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {planItems.map((item, idx) => (
                            <tr key={item.id ?? `${item.categoryId}-${idx}`} className="hover:bg-emerald-50/30 transition-colors">
                              <td className="py-2.5 px-2.5 text-center text-slate-500 tabular-nums border-r border-slate-100">
                                {idx + 1}
                              </td>
                              <td className="py-2.5 px-3 border-r border-slate-100">
                                <p className="font-semibold text-slate-900 leading-snug">
                                  {item.uraian || item.categoryName}
                                </p>
                                {item.uraian && item.uraian.toLowerCase() !== item.categoryName.toLowerCase() && (
                                  <p className="text-[10px] text-slate-400 mt-0.5 truncate">
                                    {item.categoryName}
                                  </p>
                                )}
                              </td>
                              <td className="py-2.5 px-2.5 text-center text-slate-600 border-r border-slate-100 whitespace-nowrap">
                                {item.satuan || '-'}
                              </td>
                              <td className="py-2.5 px-2 text-center text-slate-700 tabular-nums border-r border-slate-100 whitespace-nowrap">
                                {item.qty !== null && item.qty !== undefined ? item.qty : '-'}
                              </td>
                              <td className="py-2.5 px-3 text-right text-slate-700 tabular-nums border-r border-slate-100 whitespace-nowrap">
                                {item.unitPrice !== null && item.unitPrice !== undefined
                                  ? formatIDR(item.unitPrice)
                                  : '-'}
                              </td>
                              <td className="py-2.5 px-3 text-right font-bold tabular-nums text-slate-900 border-r border-slate-100 whitespace-nowrap">
                                {formatIDR(item.budget || 0)}
                              </td>
                              <td className="py-2.5 px-3 text-slate-600 leading-relaxed border-r border-slate-100">
                                {item.note || '-'}
                              </td>
                              <td className="py-2 px-2 text-center whitespace-nowrap border-r border-slate-100">
                                {item.attachmentKey ? (
                                  <a
                                    href={`${API_URL}/api/keuangan/wallets/budgets/attachment/${encodeURIComponent(item.attachmentKey)}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    title="Buka gambar"
                                    className="inline-flex items-center justify-center rounded-lg overflow-hidden border border-slate-200 hover:border-emerald-400"
                                  >
                                    <img
                                      src={`${API_URL}/api/keuangan/wallets/budgets/attachment/${encodeURIComponent(item.attachmentKey)}`}
                                      alt={item.uraian || item.categoryName}
                                      className="w-10 h-10 object-cover"
                                    />
                                  </a>
                                ) : (
                                  <span className="text-slate-300">-</span>
                                )}
                              </td>
                              <td className="py-2 px-2 text-center whitespace-nowrap">
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => openManage(w, item)}
                                    title="Edit item ini"
                                    className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 text-slate-600 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 active:scale-[0.98]"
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
                                      className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-slate-100 hover:bg-rose-50 text-slate-500 hover:text-rose-600 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 active:scale-[0.98]"
                                    >
                                      <Trash2 size={12} />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot className="bg-slate-50 border-t border-slate-200">
                          <tr>
                            <td colSpan={5} className="py-2.5 px-3 text-right font-bold text-slate-600 border-r border-slate-200/70">
                              Subtotal {w.walletName}
                            </td>
                            <td className="py-2.5 px-3 text-right font-bold tabular-nums text-emerald-700 border-r border-slate-200/70 whitespace-nowrap">
                              {formatIDR(w.totalBudget)}
                            </td>
                            <td colSpan={3} className="py-2.5 px-3" />
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  )}
                </div>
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
