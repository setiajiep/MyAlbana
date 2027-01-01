import { useState, useEffect, useMemo } from 'react';
import {
  Wallet,
  Plus,
  User,
  Pencil,
  Trash2,
  CheckCircle2,
  ArrowLeftRight,
  ArrowRight,
  FileText,
  Download,
  Search,
  ShieldCheck,
  PieChart,
  FileDown,
} from 'lucide-react';
import WalletStatementModal from '../components/WalletStatementModal';
import WalletFormModal, { type WalletItem } from '../components/wallets/WalletFormModal';
import WalletTransferModal from '../components/wallets/WalletTransferModal';
import WalletBudgetModal from '../components/wallets/WalletBudgetModal';
import { downloadWalletStatementPdfDirectly } from '../lib/walletPdfGenerator';
import {
  downloadRabPlanPdf,
  downloadSpjPdf,
  type WalletBudgetSummary,
} from '../lib/budgetPdfGenerator';
import { API_URL } from '../lib/config';
import { useAuth } from '../../contexts/AuthContext';
import { hasKeuanganWrite } from '../../utils/permissions';

function getCurrentWibMonth() {
  const wib = new Date(Date.now() + 7 * 60 * 60 * 1000);
  return wib.toISOString().slice(0, 7);
}

const PRIMARY_WALLET_IDS = new Set([
  'petugas_dapur_1779030069109',
  'bendahara_pondok_1779032698655',
]);

export default function WalletsPage() {
  const { user } = useAuth();
  const canWrite = hasKeuanganWrite(user);
  const [wallets, setWallets] = useState<WalletItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingWallet, setEditingWallet] = useState<WalletItem | null>(null);
  const [selectedWalletForStatement, setSelectedWalletForStatement] =
    useState<WalletItem | null>(null);
  const [showStatementModal, setShowStatementModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [downloadingWalletId, setDownloadingWalletId] = useState<string | null>(null);
  const [budgetMonth, setBudgetMonth] = useState(getCurrentWibMonth());
  const [budgetSummaries, setBudgetSummaries] = useState<WalletBudgetSummary[]>([]);
  const [selectedWalletForBudget, setSelectedWalletForBudget] = useState<WalletItem | null>(null);
  const [showBudgetModal, setShowBudgetModal] = useState(false);

  const fetchData = async () => {
    try {
      const headers = { Authorization: `Bearer ${localStorage.getItem('myalbana_token')}` };
      const [walletRes, budgetRes] = await Promise.all([
        fetch(`${API_URL}/api/keuangan/wallets`, { headers }),
        fetch(`${API_URL}/api/keuangan/wallets/budgets/summary?month=${budgetMonth}`, { headers }),
      ]);
      const data = await walletRes.json();
      setWallets(Array.isArray(data) ? data : []);
      if (budgetRes.ok) {
        const bData = await budgetRes.json();
        setBudgetSummaries(Array.isArray(bData?.wallets) ? bData.wallets : []);
      }
    } catch (err) {
      console.error('Failed to fetch wallets', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const handleSync = () => fetchData();
    window.addEventListener('albana:sync-data', handleSync);
    return () => window.removeEventListener('albana:sync-data', handleSync);
  }, [budgetMonth]);

  const handleQuickDownloadPdf = async (wallet: WalletItem) => {
    setDownloadingWalletId(wallet.id);
    try {
      await downloadWalletStatementPdfDirectly({
        wallet,
        periodPreset: 'this_month',
      });
    } catch (err) {
      console.error('Quick PDF download failed:', err);
      alert('Gagal mengunduh laporan PDF dompet.');
    } finally {
      setDownloadingWalletId(null);
    }
  };

  const handleSaveWallet = async (formData: {
    name: string;
    holderName: string;
    balance: number;
  }) => {
    const method = editingWallet ? 'PUT' : 'POST';
    const url = editingWallet
      ? `${API_URL}/api/keuangan/wallets/${editingWallet.id}`
      : `${API_URL}/api/keuangan/wallets`;

    try {
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('myalbana_token')}`,
        },
        body: JSON.stringify(formData),
      });

      if (res.ok) {
        setShowFormModal(false);
        setEditingWallet(null);
        fetchData();
      } else {
        const errData = await res.json().catch(() => ({}));
        alert(errData.error || 'Gagal menyimpan data dompet.');
      }
    } catch (err) {
      console.error('Save failed', err);
      alert('Terjadi kesalahan saat menyimpan dompet.');
    }
  };

  const handleTransferSubmit = async (payload: {
    sourceWalletId: string;
    targetWalletId: string;
    amount: string;
    note: string;
    date: string;
  }) => {
    try {
      const res = await fetch(`${API_URL}/api/keuangan/wallets/transfer`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('myalbana_token')}`,
        },
        body: JSON.stringify({
          ...payload,
          fromWalletId: payload.sourceWalletId,
          toWalletId: payload.targetWalletId,
          notes: payload.note,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        fetchData();
        return true;
      }
      alert(data.error || 'Gagal melakukan transfer');
      return false;
    } catch (err) {
      console.error('Transfer failed', err);
      alert('Terjadi kesalahan saat memproses transfer');
      return false;
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Nonaktifkan dompet ini?')) return;
    try {
      const res = await fetch(`${API_URL}/api/keuangan/wallets/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${localStorage.getItem('myalbana_token')}` },
      });
      if (res.ok) fetchData();
    } catch (err) {
      console.error('Delete failed', err);
    }
  };

  const formatIDR = (amount: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount);

  const filteredWallets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return wallets;
    return wallets.filter(
      (w) =>
        w.name.toLowerCase().includes(q) ||
        (w.holderName || '').toLowerCase().includes(q)
    );
  }, [wallets, searchQuery]);

  const totalBalance = wallets.reduce((acc, w) => acc + (Number(w.balance) || 0), 0);
  const activeCount = wallets.filter((w) => w.isActive !== false).length;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 sm:p-6 lg:p-8 pb-24 md:pb-10">
      <div className="max-w-[1600px] mx-auto space-y-6">
        {/* Header & Primary Actions */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Dompet &amp; Akun Kas
            </h1>
            <p className="text-slate-500 text-xs sm:text-sm mt-1">
              Kelola penyimpanan dana per dapukan dan cetak rekening koran mutasi.
            </p>
          </div>
          {canWrite && (
            <div className="grid grid-cols-2 sm:flex gap-2.5 w-full lg:w-auto shrink-0">
              <button
                type="button"
                onClick={() => setShowTransferModal(true)}
                className="min-h-[44px] border border-emerald-600 text-emerald-700 bg-white hover:bg-emerald-50 px-4 sm:px-5 py-2.5 rounded-2xl font-semibold text-xs sm:text-sm transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <ArrowLeftRight size={17} />
                <span>Transfer Saldo</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingWallet(null);
                  setShowFormModal(true);
                }}
                className="min-h-[44px] bg-emerald-600 hover:bg-emerald-700 text-white px-4 sm:px-5 py-2.5 rounded-2xl font-semibold text-xs sm:text-sm transition-colors shadow-sm flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <Plus size={17} />
                <span>Tambah Dompet</span>
              </button>
            </div>
          )}
        </div>

        {/* Consolidated Stat Strip (Anti-Truncation) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200/90 p-5 rounded-2xl shadow-xs flex items-start justify-between gap-3 sm:col-span-2 lg:col-span-1">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-500">
                Total Kas Terkonsolidasi
              </p>
              <p className="text-xl sm:text-2xl font-bold text-emerald-700 tabular-nums tracking-tight mt-1 break-words">
                {formatIDR(totalBalance)}
              </p>
            </div>
            <div className="w-11 h-11 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center shrink-0">
              <Wallet size={20} />
            </div>
          </div>

          <div className="bg-white border border-slate-200/90 p-5 rounded-2xl shadow-xs flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-500">Dompet Kas Aktif</p>
              <p className="text-xl sm:text-2xl font-bold text-slate-900 tabular-nums tracking-tight mt-1">
                {activeCount} Dompet
              </p>
            </div>
            <div className="w-11 h-11 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center shrink-0">
              <CheckCircle2 size={20} />
            </div>
          </div>

          <div className="bg-white border border-slate-200/90 p-5 rounded-2xl shadow-xs flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-500">Sistem Akuntansi</p>
              <p className="text-sm font-bold text-slate-800 mt-1">
                Multi-Dompet Terpisah
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                Buku kas mandiri tiap penanggung jawab
              </p>
            </div>
            <div className="w-11 h-11 bg-slate-100 text-slate-600 rounded-xl flex items-center justify-center shrink-0">
              <ShieldCheck size={20} />
            </div>
          </div>
        </div>

        {/* Search Filter & Budget Export */}
        {!loading && wallets.length > 0 && (
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 flex-1 min-w-0">
              <div className="relative w-full sm:max-w-sm">
                <Search
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama dompet atau penanggung jawab..."
                  className="w-full min-h-[44px] bg-white border border-slate-200 rounded-2xl pl-10 pr-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-colors"
                />
              </div>
              <p className="text-xs font-medium text-slate-500 tabular-nums whitespace-nowrap">
                Menampilkan {filteredWallets.length} dari {wallets.length} dompet
              </p>
            </div>
            <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full xl:w-auto shrink-0">
              <input
                type="month"
                value={budgetMonth}
                onChange={(e) => setBudgetMonth(e.target.value)}
                aria-label="Pilih bulan anggaran"
                className="col-span-2 sm:w-auto min-h-[44px] bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700"
              />
              <button
                type="button"
                onClick={() => downloadRabPlanPdf(budgetSummaries, budgetMonth)}
                disabled={budgetSummaries.length === 0}
                className="min-h-[44px] px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50 whitespace-nowrap transition-colors active:scale-[0.98]"
              >
                <FileDown size={14} className="shrink-0" />
                <span>PDF RAB</span>
              </button>
              <button
                type="button"
                onClick={() => downloadSpjPdf(budgetSummaries, budgetMonth)}
                disabled={budgetSummaries.length === 0}
                className="min-h-[44px] px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50 whitespace-nowrap transition-colors active:scale-[0.98]"
              >
                <FileDown size={14} className="shrink-0" />
                <span>PDF SPJ</span>
              </button>
            </div>
          </div>
        )}

        {/* Wallets Grid */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-28 text-slate-400 gap-4">
            <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full motion-safe:animate-spin" />
            <p className="font-medium text-sm">Menyiapkan buku kas...</p>
          </div>
        ) : filteredWallets.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-3xl p-10 text-center text-slate-500">
            <p className="font-semibold text-sm">
              {searchQuery
                ? 'Tidak ada dompet yang cocok dengan pencarian.'
                : 'Belum ada dompet kas terdaftar.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4 sm:gap-5">
            {filteredWallets.map((wallet) => {
              const isPrimary = PRIMARY_WALLET_IDS.has(wallet.id);
              const isNegative = (Number(wallet.balance) || 0) < 0;

              return (
                <div
                  key={wallet.id}
                  onClick={() => {
                    setSelectedWalletForStatement(wallet);
                    setShowStatementModal(true);
                  }}
                  className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-xs hover:shadow-lg hover:shadow-emerald-500/10 hover:border-emerald-400 transition-shadow group relative flex flex-col cursor-pointer"
                >
                  {/* Top Row: Icon & Quick Actions */}
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="w-11 h-11 bg-emerald-600 text-white rounded-2xl flex items-center justify-center shadow-sm shrink-0">
                      <Wallet size={20} />
                    </div>

                    {canWrite && (
                      <div
                        className="flex items-center gap-1 relative z-10 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setEditingWallet(wallet);
                            setShowFormModal(true);
                          }}
                          className="w-10 h-10 text-slate-400 hover:text-emerald-700 hover:bg-slate-100 rounded-xl transition-colors flex items-center justify-center"
                          title="Edit Dompet"
                          aria-label={`Edit ${wallet.name}`}
                        >
                          <Pencil size={17} />
                        </button>
                        {!isPrimary && (
                          <button
                            type="button"
                            onClick={() => handleDelete(wallet.id)}
                            className="w-10 h-10 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors flex items-center justify-center"
                            title="Nonaktifkan Dompet"
                            aria-label={`Hapus ${wallet.name}`}
                          >
                            <Trash2 size={17} />
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Wallet Name & Holder */}
                  <div className="min-w-0 mb-5">
                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                      <h3 className="text-lg font-bold text-slate-900 group-hover:text-emerald-700 transition-colors break-words">
                        {wallet.name}
                      </h3>
                      {isPrimary && (
                        <span className="bg-indigo-50 text-indigo-700 border border-indigo-100 px-2 py-0.5 rounded-lg text-[11px] font-semibold whitespace-nowrap">
                          Dompet Utama
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-500 min-w-0">
                      <User size={14} className="text-emerald-600 shrink-0" />
                      <span className="text-xs font-medium truncate">
                        {wallet.holderName || 'Belum ditentukan'}
                      </span>
                    </div>
                  </div>

                  {/* Balance Section - Full Width, Anti-Truncation */}
                  <div className="mt-auto pt-4 border-t border-slate-100 space-y-4">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-500 mb-0.5">
                        Saldo Saat Ini
                      </p>
                      <p
                        className={`text-xl sm:text-2xl font-bold tabular-nums tracking-tight break-words ${
                          isNegative ? 'text-rose-600' : 'text-slate-900'
                        }`}
                      >
                        {formatIDR(Number(wallet.balance) || 0)}
                      </p>
                    </div>

                    {/* Budget Summary Strip (clean: never show misleading negative variance when no budget exists) */}
                    {(() => {
                      const wb = budgetSummaries.find((b) => b.walletId === wallet.id);
                      if (!wb || (wb.totalBudget === 0 && wb.totalSpent === 0)) return null;
                      if (wb.totalBudget === 0) {
                        return (
                          <div className="bg-slate-50 border border-slate-100 rounded-xl p-2.5 flex items-center justify-between gap-2 text-[11px]">
                            <span className="text-slate-500 font-medium">
                              Realisasi {budgetMonth}
                            </span>
                            <span className="font-bold text-slate-800 tabular-nums">
                              {formatIDR(wb.totalSpent)}
                            </span>
                          </div>
                        );
                      }
                      const pct = Math.round((wb.totalSpent / wb.totalBudget) * 100);
                      const barColor = pct > 100 ? 'bg-rose-500' : 'bg-emerald-500';
                      const statusText =
                        wb.totalRemaining < 0
                          ? `Melebihi ${formatIDR(wb.totalRemaining)}`
                          : wb.totalRemaining === 0
                          ? 'Pas (Rp 0)'
                          : `Sisa +${formatIDR(wb.totalRemaining)}`;
                      return (
                        <div className="bg-slate-50 border border-slate-100 rounded-xl p-2.5 space-y-1.5 text-[11px]">
                          <div className="flex items-center justify-between gap-2 tabular-nums">
                            <span className="text-slate-500 font-medium">
                              Anggaran {budgetMonth}
                            </span>
                            <span
                              className={`font-bold ${
                                wb.totalRemaining < 0 ? 'text-rose-600' : 'text-emerald-700'
                              }`}
                            >
                              {statusText}
                            </span>
                          </div>
                          <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${barColor}`}
                              style={{ width: `${Math.min(pct, 100)}%` }}
                            />
                          </div>
                          <div className="flex items-center justify-between gap-2 text-slate-600 tabular-nums">
                            <span>Realisasi: {formatIDR(wb.totalSpent)}</span>
                            <span>Pagu: {formatIDR(wb.totalBudget)}</span>
                          </div>
                        </div>
                      );
                    })()}

                    {/* Footer Action Bar (Touch-Friendly >=44px) */}
                    <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedWalletForBudget(wallet);
                            setShowBudgetModal(true);
                          }}
                          className="min-h-[40px] flex items-center gap-1.5 text-slate-700 bg-slate-100 hover:bg-slate-200 px-3 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap"
                          title="Kelola Anggaran (RAB) Dompet"
                        >
                          <PieChart size={14} />
                          <span>Anggaran</span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleQuickDownloadPdf(wallet);
                          }}
                          disabled={downloadingWalletId === wallet.id}
                          className="min-h-[40px] flex items-center gap-1.5 text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-3 py-2 rounded-xl text-xs font-semibold transition-colors border border-emerald-200/70 disabled:opacity-50 whitespace-nowrap"
                          title="Unduh PDF Laporan Mutasi Bulan Ini"
                        >
                          {downloadingWalletId === wallet.id ? (
                            <div className="w-3.5 h-3.5 border-2 border-emerald-600 border-t-transparent rounded-full motion-safe:animate-spin" />
                          ) : (
                            <Download size={14} />
                          )}
                          <span>PDF</span>
                        </button>
                      </div>

                      <span className="min-h-[40px] px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-600 group-hover:text-emerald-700 group-hover:bg-emerald-50/60 transition-colors flex items-center gap-1.5 whitespace-nowrap">
                        <FileText size={14} />
                        <span>Buka Mutasi</span>
                        <ArrowRight
                          size={14}
                          className="group-hover:translate-x-0.5 transition-transform"
                        />
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <WalletFormModal
        isOpen={showFormModal}
        editingWallet={editingWallet}
        onClose={() => {
          setShowFormModal(false);
          setEditingWallet(null);
        }}
        onSubmit={handleSaveWallet}
      />

      <WalletTransferModal
        isOpen={showTransferModal}
        wallets={wallets}
        onClose={() => setShowTransferModal(false)}
        onTransfer={handleTransferSubmit}
      />

      <WalletBudgetModal
        isOpen={showBudgetModal}
        wallet={selectedWalletForBudget}
        initialMonth={budgetMonth}
        onClose={() => {
          setShowBudgetModal(false);
          setSelectedWalletForBudget(null);
        }}
        onChanged={fetchData}
      />

      {showStatementModal && selectedWalletForStatement && (
        <WalletStatementModal
          wallet={selectedWalletForStatement}
          isOpen={showStatementModal}
          onClose={() => {
            setShowStatementModal(false);
            setSelectedWalletForStatement(null);
          }}
        />
      )}
    </div>
  );
}
