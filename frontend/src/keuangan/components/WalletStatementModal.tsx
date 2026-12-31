import { useState, useEffect, useMemo } from 'react';
import { 
  X, 
  Printer, 
  Download, 
  TrendingUp, 
  TrendingDown, 
  ArrowLeftRight, 
  Search, 
  Wallet, 
  User, 
  ArrowUpDown,
  FileSpreadsheet,
  Clock
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { API_URL } from '../lib/config';
import { generateWalletStatementPdf } from '../lib/walletPdfGenerator';
import { saveOrDownloadPdf, saveOrDownloadExcel } from '../lib/downloadHelper';

type WalletType = {
  id: string;
  name: string;
  holderName: string | null;
  balance: number;
  isActive: boolean;
};

type MutationItem = {
  id: number;
  date: string;
  categoryId?: string | null;
  categoryName?: string;
  categoryGroup?: string | null;
  amount: number;
  isIncome: boolean;
  type: 'INCOME' | 'EXPENSE';
  isTransfer?: boolean;
  note?: string | null;
  source?: string | null;
  createdBy?: string;
  createdAt?: string | null;
  receiptKey?: string | null;
  foodLogs?: any[];
  runningBalance: number;
};

type StatementSummary = {
  openingBalance: number;
  totalInflow: number;
  totalOutflow: number;
  netChange: number;
  closingBalance: number;
  transactionCount: number;
};

interface WalletStatementModalProps {
  wallet: WalletType;
  isOpen: boolean;
  onClose: () => void;
}

export default function WalletStatementModal({ wallet, isOpen, onClose }: WalletStatementModalProps) {
  const [periodPreset, setPeriodPreset] = useState<'this_month' | 'last_month' | 'last_3_months' | 'all' | 'custom'>('this_month');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [selectedType, setSelectedType] = useState<'ALL' | 'INCOME' | 'EXPENSE'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc'); // desc: terbaru diatas
  const [loading, setLoading] = useState(true);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const [summary, setSummary] = useState<StatementSummary>({
    openingBalance: 0,
    totalInflow: 0,
    totalOutflow: 0,
    netChange: 0,
    closingBalance: wallet.balance || 0,
    transactionCount: 0,
  });

  const [mutations, setMutations] = useState<MutationItem[]>([]);

  // Format currency IDR
  const formatIDR = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  // Helper date range
  const getDateRange = () => {
    const now = new Date();
    let startStr = '';
    let endStr = '';

    if (periodPreset === 'this_month') {
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      startStr = start.toLocaleDateString('sv').split(' ')[0];
      endStr = end.toLocaleDateString('sv').split(' ')[0];
    } else if (periodPreset === 'last_month') {
      const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const end = new Date(now.getFullYear(), now.getMonth(), 0);
      startStr = start.toLocaleDateString('sv').split(' ')[0];
      endStr = end.toLocaleDateString('sv').split(' ')[0];
    } else if (periodPreset === 'last_3_months') {
      const start = new Date(now.getFullYear(), now.getMonth() - 2, 1);
      const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      startStr = start.toLocaleDateString('sv').split(' ')[0];
      endStr = end.toLocaleDateString('sv').split(' ')[0];
    } else if (periodPreset === 'custom') {
      startStr = customStartDate;
      endStr = customEndDate;
    }

    return { startDate: startStr, endDate: endStr };
  };

  const fetchStatement = async () => {
    setLoading(true);
    const { startDate, endDate } = getDateRange();

    // If custom and dates not filled yet, wait
    if (periodPreset === 'custom' && (!startDate || !endDate)) {
      setLoading(false);
      return;
    }

    const token = localStorage.getItem('myalbana_token');
    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      // 1. Try dedicated backend endpoint
      let url = `${API_URL}/api/keuangan/wallets/${wallet.id}/statement?`;
      if (startDate) url += `startDate=${startDate}&`;
      if (endDate) url += `endDate=${endDate}&`;
      if (selectedType !== 'ALL') url += `type=${selectedType}&`;

      const res = await fetch(url, { headers });
      if (res.ok) {
        const data = await res.json();
        setSummary(data.summary);
        setMutations(data.mutations || []);
        setLoading(false);
        return;
      }
    } catch (err) {
      console.warn('Dedicated statement endpoint failed, attempting fallback calculation:', err);
    }

    // 2. Fallback: Query transactions and compute statement client-side
    try {
      let txUrl = `${API_URL}/api/keuangan/transactions?limit=1000`;
      const txRes = await fetch(txUrl, { headers });
      if (txRes.ok) {
        const allTransactions = await txRes.json();
        // Filter strictly for this wallet
        const walletTxs = allTransactions.filter((tx: any) => 
          (tx.walletId === wallet.id || (tx.wallet && tx.wallet.id === wallet.id)) && !tx.deletedAt
        );

        // Sort chronologically (oldest first)
        walletTxs.sort((a: any, b: any) => {
          if (a.date !== b.date) return a.date.localeCompare(b.date);
          return (a.id || 0) - (b.id || 0);
        });

        // Calculate base balance (initial before any recorded transactions)
        let totalDelta = 0;
        for (const tx of walletTxs) {
          const isIncome = tx.category?.type === 'INCOME' || tx.categoryId === 'MUTASI_MASUK';
          totalDelta += isIncome ? Number(tx.amount || 0) : -Number(tx.amount || 0);
        }
        const baseBalance = (wallet.balance || 0) - totalDelta;

        // Compute running balance chronologically
        let currentRunning = baseBalance;
        const enriched: MutationItem[] = walletTxs.map((tx: any) => {
          const isIncome = tx.category?.type === 'INCOME' || tx.categoryId === 'MUTASI_MASUK';
          const amt = Number(tx.amount || 0);
          currentRunning += isIncome ? amt : -amt;
          const isTransfer = tx.categoryId === 'MUTASI_MASUK' || tx.categoryId === 'MUTASI_KELUAR' || tx.source === 'transfer';
          return {
            id: tx.id,
            date: tx.date,
            categoryId: tx.categoryId,
            categoryName: tx.category?.name || (tx.categoryId === 'MUTASI_MASUK' ? 'Mutasi Masuk' : tx.categoryId === 'MUTASI_KELUAR' ? 'Mutasi Keluar' : 'Lainnya'),
            categoryGroup: tx.category?.group || null,
            amount: amt,
            isIncome,
            type: isIncome ? 'INCOME' : 'EXPENSE',
            isTransfer,
            note: tx.note,
            source: tx.source,
            createdBy: tx.createdBy,
            createdAt: tx.createdAt,
            receiptKey: tx.receiptKey,
            foodLogs: tx.foodLogs || [],
            runningBalance: currentRunning,
          };
        });

        // Filter by date range
        let opening = baseBalance;
        let periodItems = enriched;

        if (startDate) {
          const txsBefore = enriched.filter(t => t.date < startDate);
          if (txsBefore.length > 0) {
            opening = txsBefore[txsBefore.length - 1].runningBalance;
          }
          periodItems = periodItems.filter(t => t.date >= startDate);
        }

        if (endDate) {
          periodItems = periodItems.filter(t => t.date <= endDate);
        }

        const totalIn = periodItems.filter(t => t.isIncome).reduce((sum, t) => sum + t.amount, 0);
        const totalOut = periodItems.filter(t => !t.isIncome).reduce((sum, t) => sum + t.amount, 0);
        const net = totalIn - totalOut;
        const closing = opening + net;

        let filtered = periodItems;
        if (selectedType === 'INCOME') filtered = periodItems.filter(t => t.isIncome);
        if (selectedType === 'EXPENSE') filtered = periodItems.filter(t => !t.isIncome);

        setSummary({
          openingBalance: opening,
          totalInflow: totalIn,
          totalOutflow: totalOut,
          netChange: net,
          closingBalance: closing,
          transactionCount: periodItems.length,
        });

        // Default newest first
        setMutations([...filtered].reverse());
      }
    } catch (err) {
      console.error('Failed to compute client-side wallet statement:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchStatement();
    }
  }, [isOpen, periodPreset, customStartDate, customEndDate, selectedType]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Client search & sorting
  const displayedMutations = useMemo(() => {
    let result = [...mutations];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(item => {
        const catMatch = item.categoryName?.toLowerCase().includes(q);
        const noteMatch = item.note?.toLowerCase().includes(q);
        const creatorMatch = item.createdBy?.toLowerCase().includes(q);
        const itemMatch = item.foodLogs?.some(fl => fl.foodItem?.name?.toLowerCase().includes(q));
        return catMatch || noteMatch || creatorMatch || itemMatch;
      });
    }

    if (sortOrder === 'asc') {
      result.reverse();
    }

    return result;
  }, [mutations, searchQuery, sortOrder]);

  // Export to Excel
  const handleExportExcel = () => {
    const { startDate, endDate } = getDateRange();
    const periodLabel = startDate && endDate ? `${startDate}_sd_${endDate}` : 'Semua_Periode';

    // Header info rows
    const dataRows = [
      ['YAYASAN PONDOK PESANTREN BURHAN ALBANA'],
      ['REKENING KORAN / MUTASI KAS & DOMPET OPERASIONAL'],
      [''],
      ['Nama Dompet', wallet.name],
      ['Penanggung Jawab', wallet.holderName || '-'],
      ['Periode Mutasi', `${startDate || 'Awal'} s/d ${endDate || 'Sekarang'}`],
      ['Tanggal Unduh', new Date().toLocaleDateString('id-ID', { dateStyle: 'full' })],
      [''],
      ['RINGKASAN MUTASI'],
      ['Saldo Awal', summary.openingBalance],
      ['Total Mutasi Masuk (Kredit)', summary.totalInflow],
      ['Total Mutasi Keluar (Debit)', summary.totalOutflow],
      ['Perubahan Bersih (Net)', summary.netChange],
      ['Saldo Akhir', summary.closingBalance],
      [''],
      ['DAFTAR TRANSAKSI MUTASI'],
      ['No', 'Tanggal', 'Kategori', 'Tipe', 'Keterangan / Catatan', 'Rincian Belanja', 'Masuk (Kredit)', 'Keluar (Debit)', 'Saldo Berjalan']
    ];

    // Transaction rows in chronological order for spreadsheet
    const chronoSorted = [...displayedMutations].sort((a, b) => a.id - b.id);
    chronoSorted.forEach((m, idx) => {
      const itemsDetail = m.foodLogs?.map(f => `${f.foodItem?.name || 'Item'} (${f.qty} ${f.unit})`).join(', ') || '-';
      dataRows.push([
        idx + 1,
        m.date,
        m.categoryName || '-',
        m.isIncome ? 'KREDIT (MASUK)' : 'DEBIT (KELUAR)',
        m.note || '-',
        itemsDetail,
        m.isIncome ? m.amount : 0,
        !m.isIncome ? m.amount : 0,
        m.runningBalance
      ]);
    });

    const ws = XLSX.utils.aoa_to_sheet(dataRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Rekening Koran');

    // Generate filename
    const safeName = wallet.name.replace(/[^a-zA-Z0-9_-]/g, '_');
    saveOrDownloadExcel(wb, `Rekening_Koran_${safeName}_${periodLabel}.xlsx`);
  };

  // Generate & Unduh Berkas PDF Resmi
  const handleDownloadPdf = () => {
    setDownloadingPdf(true);
    try {
      const { startDate, endDate } = getDateRange();
      let periodLabel = 'Semua Riwayat';
      if (periodPreset === 'this_month') {
        const now = new Date();
        periodLabel = `Bulan Ini (${now.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })})`;
      } else if (periodPreset === 'last_month') {
        const d = new Date();
        d.setMonth(d.getMonth() - 1);
        periodLabel = `Bulan Lalu (${d.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })})`;
      } else if (periodPreset === 'last_3_months') {
        periodLabel = `3 Bulan Terakhir (${startDate} s/d ${endDate})`;
      } else if (periodPreset === 'custom' && startDate && endDate) {
        periodLabel = `${startDate} s/d ${endDate}`;
      }

      const doc = generateWalletStatementPdf({
        wallet,
        summary,
        mutations: displayedMutations,
        periodLabel,
        startDate,
        endDate,
      });

      const safeName = wallet.name.replace(/[^a-zA-Z0-9_-]/g, '_');
      const safePeriod = (startDate && endDate ? `${startDate}_sd_${endDate}` : periodPreset).replace(/[^a-zA-Z0-9_-]/g, '_');
      saveOrDownloadPdf(doc, `Laporan_Mutasi_${safeName}_${safePeriod}.pdf`);
    } catch (err) {
      console.error('Gagal membuat PDF mutasi:', err);
      alert('Terjadi kesalahan saat memproses unduh PDF.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  // Formal Print Window / Android PrintManager Bridge
  const handlePrint = () => {
    if (typeof window !== 'undefined' && (window as any).AlbanaNative?.printPage) {
      (window as any).AlbanaNative.printPage(`Rekening_Koran_${wallet.name}`);
      return;
    }

    const { startDate, endDate } = getDateRange();
    const periodLabel = startDate && endDate ? `${startDate} s/d ${endDate}` : 'Semua Riwayat';
    const printDate = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

    const printWin = window.open('', '_blank');
    if (!printWin) {
      alert('Gagal membuka jendela cetak. Mohon izinkan popup di peramban Anda.');
      return;
    }

    const rowsHtml = displayedMutations.map((m, idx) => {
      const itemsDetail = m.foodLogs?.length 
        ? `<div style="font-size: 8pt; color: #475569; margin-top: 2px;">Rincian: ${m.foodLogs.map(f => `${f.foodItem?.name || ''} (${f.qty} ${f.unit})`).join(', ')}</div>` 
        : '';
      return `
        <tr>
          <td style="text-align: center; font-size: 8.5pt;">${idx + 1}</td>
          <td style="font-size: 8.5pt; white-space: nowrap;">${m.date}</td>
          <td style="font-size: 8.5pt;">
            <strong>${m.categoryName || '-'}</strong>
            <div style="font-size: 8pt; color: #334155;">${m.note || '-'}</div>
            ${itemsDetail}
          </td>
          <td style="text-align: right; font-size: 8.5pt; color: #047857; font-weight: bold;">
            ${m.isIncome ? formatIDR(m.amount) : '-'}
          </td>
          <td style="text-align: right; font-size: 8.5pt; color: #b91c1c; font-weight: bold;">
            ${!m.isIncome ? formatIDR(m.amount) : '-'}
          </td>
          <td style="text-align: right; font-size: 8.5pt; font-weight: bold;">
            ${formatIDR(m.runningBalance)}
          </td>
        </tr>
      `;
    }).join('');

    const htmlContent = `
      <!DOCTYPE html>
      <html lang="id">
      <head>
        <meta charset="utf-8" />
        <title>Rekening Koran - ${wallet.name}</title>
        <style>
          @page {
            size: A4 portrait;
            margin: 12mm 15mm;
          }
          body {
            font-family: Arial, sans-serif;
            color: #0f172a;
            margin: 0;
            padding: 0;
            font-size: 9pt;
            line-height: 1.3;
          }
          .header {
            text-align: center;
            border-bottom: 2px solid #0f172a;
            padding-bottom: 8px;
            margin-bottom: 12px;
          }
          .header h1 {
            font-size: 13pt;
            margin: 0 0 2px 0;
            text-transform: uppercase;
            font-weight: 900;
            letter-spacing: 0.5px;
          }
          .header h2 {
            font-size: 11pt;
            margin: 0 0 3px 0;
            font-weight: 800;
            color: #047857;
          }
          .header p {
            font-size: 8pt;
            margin: 0;
            color: #475569;
          }
          .info-table, .summary-table, .mutation-table {
            width: 100%;
            border-collapse: collapse;
          }
          .info-table td {
            padding: 2px 4px;
            font-size: 8.5pt;
          }
          .summary-box {
            margin: 12px 0;
            border: 1px solid #cbd5e1;
            border-radius: 6px;
            padding: 8px;
            background: #f8fafc;
          }
          .summary-table td {
            padding: 4px 8px;
            font-size: 8.5pt;
          }
          .mutation-table {
            margin-top: 10px;
          }
          .mutation-table th {
            background-color: #0f172a;
            color: #ffffff;
            font-size: 8pt;
            text-transform: uppercase;
            padding: 6px 8px;
            font-weight: 800;
            border: 1px solid #0f172a;
          }
          .mutation-table td {
            border: 1px solid #e2e8f0;
            padding: 5px 8px;
          }
          .mutation-table tr:nth-child(even) {
            background-color: #f8fafc;
          }
          .signatures {
            margin-top: 30px;
            width: 100%;
            page-break-inside: avoid;
          }
          .signatures td {
            text-align: center;
            font-size: 8.5pt;
            width: 50%;
            padding: 10px 20px;
          }
          .sig-line {
            margin-top: 50px;
            border-bottom: 1px solid #0f172a;
            display: inline-block;
            width: 180px;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>YAYASAN PONDOK PESANTREN BURHAN ALBANA</h1>
          <h2>LAPORAN REKENING KORAN & MUTASI KAS DOMPET</h2>
          <p>Sistem Pengelolaan Kas Santri &amp; Pondok | Albana Cash Flow</p>
        </div>

        <table class="info-table">
          <tr>
            <td style="width: 18%;"><strong>Nama Dompet</strong></td>
            <td style="width: 2%;">:</td>
            <td style="width: 40%; font-weight: bold; font-size: 9.5pt;">${wallet.name}</td>
            <td style="width: 18%;"><strong>Periode Cetak</strong></td>
            <td style="width: 2%;">:</td>
            <td style="width: 20%; font-weight: bold;">${periodLabel}</td>
          </tr>
          <tr>
            <td><strong>Penanggung Jawab</strong></td>
            <td>:</td>
            <td>${wallet.holderName || 'Belum Ditentukan'}</td>
            <td><strong>Tanggal Cetak</strong></td>
            <td>:</td>
            <td>${printDate}</td>
          </tr>
          <tr>
            <td><strong>Status Dompet</strong></td>
            <td>:</td>
            <td>${wallet.isActive ? 'Aktif' : 'Non-Aktif'}</td>
            <td><strong>Jumlah Transaksi</strong></td>
            <td>:</td>
            <td><strong>${displayedMutations.length} Transaksi</strong></td>
          </tr>
        </table>

        <div class="summary-box">
          <table class="summary-table">
            <tr>
              <td style="width: 25%;">Saldo Awal Periode:<br><strong style="font-size: 10pt;">${formatIDR(summary.openingBalance)}</strong></td>
              <td style="width: 25%; color: #047857;">Total Masuk (Kredit):<br><strong style="font-size: 10pt;">${formatIDR(summary.totalInflow)}</strong></td>
              <td style="width: 25%; color: #b91c1c;">Total Keluar (Debit):<br><strong style="font-size: 10pt;">${formatIDR(summary.totalOutflow)}</strong></td>
              <td style="width: 25%; color: #0f172a;">Saldo Akhir Periode:<br><strong style="font-size: 11pt;">${formatIDR(summary.closingBalance)}</strong></td>
            </tr>
          </table>
        </div>

        <table class="mutation-table">
          <thead>
            <tr>
              <th style="width: 4%;">No</th>
              <th style="width: 11%;">Tanggal</th>
              <th style="width: 40%;">Uraian / Keterangan</th>
              <th style="width: 15%; text-align: right;">Masuk (Kredit)</th>
              <th style="width: 15%; text-align: right;">Keluar (Debit)</th>
              <th style="width: 15%; text-align: right;">Saldo Berjalan</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml || '<tr><td colspan="6" style="text-align: center; padding: 20px; color: #64748b;">Tidak ada data mutasi pada periode ini.</td></tr>'}
          </tbody>
        </table>

        <table class="signatures">
          <tr>
            <td>
              Mengetahui,<br><strong>Penanggung Jawab (Dapukan)</strong>
              <div class="sig-line"></div>
              <br><strong>${wallet.holderName || wallet.name}</strong>
            </td>
            <td>
              Memeriksa & Menyetujui,<br><strong>Bendahara Pondok Pesantren</strong>
              <div class="sig-line"></div>
              <br><strong>Ust. Setiaji / Pengurus Kas</strong>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;

    printWin.document.open();
    printWin.document.write(htmlContent);
    printWin.document.close();
    printWin.focus();

    setTimeout(() => {
      printWin.print();
    }, 400);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex flex-col md:items-center md:justify-center p-0 md:p-6 bg-slate-900/40"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wallet-statement-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[var(--surface-card)] w-full h-full md:h-auto md:max-h-[92vh] md:max-w-5xl rounded-none md:rounded-3xl shadow-2xl shadow-slate-900/15 flex flex-col overflow-hidden border-0 md:border border-[var(--border-subtle)]">

        {/* Light Emerald-Ledger Header */}
        <div className="px-4 py-3.5 md:px-7 md:py-5 bg-white border-b border-[var(--border-subtle)] flex items-center justify-between gap-3 flex-shrink-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 md:w-11 md:h-11 bg-emerald-50 text-emerald-700 border border-emerald-200/80 rounded-2xl flex items-center justify-center flex-shrink-0">
              <Wallet size={20} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2
                  id="wallet-statement-title"
                  className="text-base md:text-xl font-bold tracking-tight text-[var(--text-primary)] truncate"
                >
                  {wallet.name}
                </h2>
                <span className="bg-emerald-50 text-emerald-700 border border-emerald-200/80 px-2 py-0.5 rounded-full text-[11px] font-medium whitespace-nowrap">
                  Rekening koran
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)] truncate flex items-center gap-1.5 mt-0.5">
                <User size={12} className="text-emerald-600 flex-shrink-0" aria-hidden="true" />
                <span className="truncate">{wallet.holderName || 'Belum ditentukan'}</span>
                <span aria-hidden="true">•</span>
                <span>{summary.transactionCount} transaksi pada periode ini</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 md:gap-2 flex-shrink-0">
            <button
              onClick={handleDownloadPdf}
              disabled={downloadingPdf}
              type="button"
              aria-label="Unduh laporan PDF mutasi dompet"
              className="min-h-[44px] md:min-h-[38px] px-3 md:px-3.5 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white rounded-xl font-semibold text-xs flex items-center gap-1.5 transition-colors disabled:opacity-60 cursor-pointer"
            >
              {downloadingPdf ? (
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full motion-safe:animate-spin" />
              ) : (
                <Download size={15} aria-hidden="true" />
              )}
              <span className="hidden sm:inline">Unduh PDF</span>
            </button>
            <button
              onClick={handlePrint}
              type="button"
              aria-label="Cetak rekening koran"
              className="min-h-[44px] md:min-h-[38px] px-2.5 md:px-3 bg-white hover:bg-slate-50 active:bg-slate-100 text-[var(--text-secondary)] border border-[var(--border-strong)] rounded-xl font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Printer size={15} aria-hidden="true" />
              <span className="hidden sm:inline">Cetak</span>
            </button>
            <button
              onClick={handleExportExcel}
              type="button"
              aria-label="Unduh berkas Excel mutasi"
              className="min-h-[44px] md:min-h-[38px] px-2.5 md:px-3 bg-white hover:bg-slate-50 active:bg-slate-100 text-[var(--text-secondary)] border border-[var(--border-strong)] rounded-xl font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <FileSpreadsheet size={15} aria-hidden="true" />
              <span className="hidden sm:inline">Excel</span>
            </button>
            <button
              onClick={onClose}
              type="button"
              aria-label="Tutup detail dompet"
              className="min-h-[44px] min-w-[44px] md:min-h-[38px] md:min-w-[38px] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] rounded-xl transition-colors cursor-pointer"
            >
              <X size={19} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain bg-[var(--bg-canvas)]">

          {/* Financial Summary Strip */}
          <div className="px-4 md:px-7 py-4 grid grid-cols-2 lg:grid-cols-4 gap-3 bg-white border-b border-[var(--border-subtle)]">
            <div className="p-3.5 md:p-4 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-2xl">
              <p className="text-xs font-medium text-[var(--text-muted)]">Saldo awal</p>
              <p className="text-base md:text-lg font-bold text-[var(--text-primary)] mt-1 tabular-nums break-words">
                {formatIDR(summary.openingBalance)}
              </p>
            </div>

            <div className="p-3.5 md:p-4 bg-emerald-50/50 border border-emerald-200/70 rounded-2xl">
              <div className="flex items-center justify-between gap-1">
                <p className="text-xs font-medium text-emerald-800">Masuk (kredit)</p>
                <TrendingUp size={14} className="text-emerald-600 flex-shrink-0" aria-hidden="true" />
              </div>
              <p className="text-base md:text-lg font-bold text-emerald-700 mt-1 tabular-nums break-words">
                +{formatIDR(summary.totalInflow)}
              </p>
            </div>

            <div className="p-3.5 md:p-4 bg-rose-50/50 border border-rose-200/70 rounded-2xl">
              <div className="flex items-center justify-between gap-1">
                <p className="text-xs font-medium text-rose-800">Keluar (debit)</p>
                <TrendingDown size={14} className="text-rose-600 flex-shrink-0" aria-hidden="true" />
              </div>
              <p className="text-base md:text-lg font-bold text-rose-700 mt-1 tabular-nums break-words">
                -{formatIDR(summary.totalOutflow)}
              </p>
            </div>

            <div className="p-3.5 md:p-4 bg-emerald-50 border border-emerald-300/70 rounded-2xl">
              <div className="flex items-center justify-between gap-1.5 flex-wrap">
                <p className="text-xs font-semibold text-emerald-900">Saldo akhir</p>
                <span className={`text-[11px] font-semibold tabular-nums ${
                  summary.netChange >= 0 ? 'text-emerald-700' : 'text-rose-700'
                }`}>
                  {summary.netChange >= 0 ? '+' : ''}{formatIDR(summary.netChange)}
                </span>
              </div>
              <p className="text-base md:text-lg font-bold text-emerald-950 mt-1 tabular-nums break-words">
                {formatIDR(summary.closingBalance)}
              </p>
            </div>
          </div>

          {/* Filter Toolbar */}
          <div className="px-4 md:px-7 py-3.5 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              {/* Period presets */}
              <div className="flex items-center gap-1 p-1 bg-white border border-[var(--border-subtle)] rounded-xl overflow-x-auto no-scrollbar flex-nowrap">
                {([
                  ['this_month', 'Bulan ini'],
                  ['last_month', 'Bulan lalu'],
                  ['last_3_months', '3 bulan'],
                  ['all', 'Semua'],
                  ['custom', 'Kustom'],
                ] as const).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setPeriodPreset(key)}
                    className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      periodPreset === key
                        ? 'bg-emerald-600 text-white'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Type selector */}
              <div className="flex items-center gap-1 p-1 bg-white border border-[var(--border-subtle)] rounded-xl self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setSelectedType('ALL')}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    selectedType === 'ALL'
                      ? 'bg-[var(--surface-subtle)] text-[var(--text-primary)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Semua
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedType('INCOME')}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1 cursor-pointer ${
                    selectedType === 'INCOME'
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/80'
                      : 'text-[var(--text-muted)] hover:text-emerald-700'
                  }`}
                >
                  <TrendingUp size={13} aria-hidden="true" /> Masuk
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedType('EXPENSE')}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1 cursor-pointer ${
                    selectedType === 'EXPENSE'
                      ? 'bg-rose-50 text-rose-800 border border-rose-200/80'
                      : 'text-[var(--text-muted)] hover:text-rose-700'
                  }`}
                >
                  <TrendingDown size={13} aria-hidden="true" /> Keluar
                </button>
              </div>
            </div>

            {periodPreset === 'custom' && (
              <div className="flex flex-wrap items-center gap-2 p-2.5 bg-white border border-[var(--border-subtle)] rounded-xl">
                <span className="text-xs font-medium text-[var(--text-muted)]">Rentang tanggal:</span>
                <input
                  type="date"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className="min-h-[38px] px-2.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-lg text-xs font-medium text-[var(--text-primary)] outline-none focus:border-emerald-500"
                />
                <span className="text-[var(--text-muted)] text-xs">sampai</span>
                <input
                  type="date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="min-h-[38px] px-2.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-lg text-xs font-medium text-[var(--text-primary)] outline-none focus:border-emerald-500"
                />
              </div>
            )}

            <div className="flex items-center justify-between gap-2">
              <div className="relative flex-1">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" aria-hidden="true" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari kategori, catatan, atau rincian bahan..."
                  aria-label="Cari transaksi mutasi"
                  className="w-full min-h-[40px] pl-9 pr-3 bg-white border border-[var(--border-subtle)] rounded-xl text-xs font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 transition-colors"
                />
              </div>

              <button
                type="button"
                onClick={() => setSortOrder(prev => prev === 'desc' ? 'asc' : 'desc')}
                className="min-h-[40px] px-3 bg-white border border-[var(--border-subtle)] rounded-xl text-xs font-semibold text-[var(--text-secondary)] flex items-center gap-1.5 hover:bg-[var(--surface-subtle)] transition-colors flex-shrink-0 cursor-pointer"
                aria-label="Ubah urutan tanggal mutasi"
              >
                <ArrowUpDown size={14} aria-hidden="true" />
                <span>{sortOrder === 'desc' ? 'Terbaru' : 'Terlama'}</span>
              </button>
            </div>
          </div>

          {/* Mutations List / Ledger Table */}
          <div className="p-4 md:p-7">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-20 text-[var(--text-muted)] gap-3">
                <div className="w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full motion-safe:animate-spin" />
                <p className="text-xs font-medium">Memuat mutasi rekening koran…</p>
              </div>
            ) : displayedMutations.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center gap-2.5 bg-white border border-[var(--border-subtle)] rounded-2xl">
                <div className="w-12 h-12 bg-[var(--surface-subtle)] rounded-2xl flex items-center justify-center text-[var(--text-muted)]">
                  <ArrowLeftRight size={22} aria-hidden="true" />
                </div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">Belum ada mutasi pada periode ini</p>
                <p className="text-xs text-[var(--text-muted)] max-w-sm">
                  Ubah filter periode atau kata kunci pencarian untuk melihat transaksi lainnya.
                </p>
              </div>
            ) : (
              <>
                {/* Desktop Ledger Table */}
                <div className="hidden md:block bg-white rounded-2xl border border-[var(--border-subtle)] overflow-hidden">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[var(--surface-subtle)] text-[var(--text-secondary)] text-xs font-semibold border-b border-[var(--border-subtle)]">
                        <th className="py-3 px-4 w-12 text-center">No</th>
                        <th className="py-3 px-4 w-28">Tanggal</th>
                        <th className="py-3 px-4">Keterangan</th>
                        <th className="py-3 px-4 w-36 text-right">Masuk</th>
                        <th className="py-3 px-4 w-36 text-right">Keluar</th>
                        <th className="py-3 px-4 w-40 text-right">Saldo berjalan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
                      {displayedMutations.map((m, idx) => (
                        <tr key={m.id} className="hover:bg-[var(--bg-canvas)] transition-colors">
                          <td className="py-3.5 px-4 text-center text-[var(--text-muted)] tabular-nums">
                            {idx + 1}
                          </td>
                          <td className="py-3.5 px-4 font-medium text-[var(--text-primary)] whitespace-nowrap tabular-nums">
                            {m.date}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-semibold text-[var(--text-primary)]">{m.categoryName || '-'}</span>
                              {m.isTransfer && (
                                <span className="bg-slate-100 text-slate-700 border border-slate-200 px-2 py-0.5 rounded-full text-[11px] font-medium">
                                  Transfer
                                </span>
                              )}
                            </div>
                            {m.note && (
                              <p className="text-[var(--text-muted)] text-xs mt-0.5 line-clamp-2">{m.note}</p>
                            )}
                            {m.foodLogs && m.foodLogs.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 mt-1.5">
                                {m.foodLogs.map((fl: any, fi: number) => (
                                  <span key={fi} className="inline-flex items-center bg-amber-50 text-amber-800 border border-amber-200/70 px-2 py-0.5 rounded-md text-[11px] font-medium">
                                    {fl.foodItem?.name || 'Item'}: {fl.qty} {fl.unit}
                                  </span>
                                ))}
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-right font-semibold text-emerald-700 whitespace-nowrap tabular-nums">
                            {m.isIncome ? `+${formatIDR(m.amount)}` : '-'}
                          </td>
                          <td className="py-3.5 px-4 text-right font-semibold text-rose-700 whitespace-nowrap tabular-nums">
                            {!m.isIncome ? `-${formatIDR(m.amount)}` : '-'}
                          </td>
                          <td className="py-3.5 px-4 text-right font-bold text-[var(--text-primary)] whitespace-nowrap tabular-nums bg-[var(--bg-canvas)]/70">
                            {formatIDR(m.runningBalance)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards */}
                <div className="md:hidden space-y-2.5">
                  {displayedMutations.map((m) => (
                    <div key={m.id} className="p-3.5 bg-white rounded-2xl border border-[var(--border-subtle)] space-y-2">
                      <div className="flex items-center justify-between text-xs gap-2">
                        <span className="font-medium text-[var(--text-muted)] tabular-nums flex items-center gap-1">
                          <Clock size={12} aria-hidden="true" /> {m.date}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                          m.isIncome
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80'
                            : 'bg-rose-50 text-rose-700 border border-rose-200/80'
                        }`}>
                          {m.isTransfer ? (m.isIncome ? 'Transfer masuk' : 'Transfer keluar') : (m.isIncome ? 'Masuk' : 'Keluar')}
                        </span>
                      </div>

                      <div>
                        <p className="font-semibold text-[var(--text-primary)] text-sm">{m.categoryName || '-'}</p>
                        {m.note && (
                          <p className="text-[var(--text-muted)] text-xs mt-0.5 line-clamp-2">{m.note}</p>
                        )}
                        {m.foodLogs && m.foodLogs.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mt-1.5">
                            {m.foodLogs.map((fl: any, fi: number) => (
                              <span key={fi} className="bg-amber-50 text-amber-800 border border-amber-200/70 px-2 py-0.5 rounded-md text-[11px] font-medium">
                                {fl.foodItem?.name}: {fl.qty} {fl.unit}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2 text-xs">
                        <div>
                          <span className="text-[11px] text-[var(--text-muted)] block">Mutasi</span>
                          <span className={`font-bold tabular-nums ${m.isIncome ? 'text-emerald-700' : 'text-rose-700'}`}>
                            {m.isIncome ? `+${formatIDR(m.amount)}` : `-${formatIDR(m.amount)}`}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="text-[11px] text-[var(--text-muted)] block">Saldo berjalan</span>
                          <span className="font-bold text-[var(--text-primary)] tabular-nums">
                            {formatIDR(m.runningBalance)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            {/* Footer */}
            <div className="mt-4 pt-4 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
              <p className="text-[var(--text-muted)] text-center sm:text-left">
                Menampilkan <strong className="text-[var(--text-primary)] font-semibold tabular-nums">{displayedMutations.length}</strong> transaksi mutasi
              </p>
              <button
                type="button"
                onClick={onClose}
                className="w-full sm:w-auto min-h-[44px] md:min-h-[38px] px-5 bg-white hover:bg-[var(--surface-subtle)] active:bg-slate-200/70 text-[var(--text-primary)] border border-[var(--border-strong)] rounded-xl font-semibold transition-colors text-xs cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
