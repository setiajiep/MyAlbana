import { useState, useEffect } from 'react';
import * as XLSX from 'xlsx';
import { saveOrDownloadExcel } from '../lib/downloadHelper';
import { 
  TrendingUp, 
  TrendingDown, 
  Wallet, 
  Download,
  FileText,
  Activity,
  Receipt
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

type Summary = { type: string; total: number };
type HPPStat = { date: string; totalAmount: number; hppPerSantri: number; studentCount: number };
import { API_URL } from '../lib/config';

export default function ReportsPage() {
  const [summary, setSummary] = useState<Summary[]>([]);
  const [, setHppStats] = useState<HPPStat[]>([]);
  const [studentCount, setStudentCount] = useState(200);
  const [loading, setLoading] = useState(true);
  const [totalWalletBalance, setTotalWalletBalance] = useState(0);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [showDownloadMenu, setShowDownloadMenu] = useState(false);

  // Date Filter States
  const [filterType, setFilterType] = useState('this_month'); // 'this_month', 'last_month', 'custom'
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');

  const getFilterDates = () => {
    const now = new Date();
    let startStr = '';
    let endStr = '';

    if (filterType === 'this_month') {
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      startStr = start.toLocaleDateString('sv').split(' ')[0];
      endStr = end.toLocaleDateString('sv').split(' ')[0];
    } else if (filterType === 'last_month') {
      const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const end = new Date(now.getFullYear(), now.getMonth(), 0);
      startStr = start.toLocaleDateString('sv').split(' ')[0];
      endStr = end.toLocaleDateString('sv').split(' ')[0];
    } else if (filterType === 'custom') {
      startStr = customStartDate;
      endStr = customEndDate;
    }

    return { startDate: startStr, endDate: endStr };
  };

  const getCategorySummaries = () => {
    const incomeSummaries: Record<string, { name: string, total: number }> = {};
    const expenseSummaries: Record<string, { name: string, total: number }> = {};
    
    // Exclude mutations/transfers from reports to keep it clean
    const filtered = transactions.filter(t => !['OUT_TRANSFER', 'IN_TRANSFER', 'MUTASI_KELUAR', 'MUTASI_MASUK'].includes(t.categoryId));
    
    filtered.forEach(t => {
      const catId = t.categoryId || 'UNRESOLVED';
      const catName = t.category?.name || 'Lain-lain';
      const amount = Number(t.amount) || 0;
      
      if (t.category?.type === 'INCOME') {
        if (!incomeSummaries[catId]) {
          incomeSummaries[catId] = { name: catName, total: 0 };
        }
        incomeSummaries[catId].total += amount;
      } else {
        if (!expenseSummaries[catId]) {
          expenseSummaries[catId] = { name: catName, total: 0 };
        }
        expenseSummaries[catId].total += amount;
      }
    });
    
    return {
      incomes: Object.values(incomeSummaries).sort((a, b) => b.total - a.total),
      expenses: Object.values(expenseSummaries).sort((a, b) => b.total - a.total)
    };
  };

  const fetchData = async () => {
    // For custom filter, wait until both dates are entered
    if (filterType === 'custom' && (!customStartDate || !customEndDate)) {
      return;
    }

    setLoading(true);
    try {
      const headers = { Authorization: `Bearer ${localStorage.getItem('myalbana_token')}` };
      const { startDate, endDate } = getFilterDates();
      const params = (startDate && endDate) ? `?startDate=${startDate}&endDate=${endDate}` : '';

      const [summaryRes, hppRes, walletsRes, transactionsRes] = await Promise.all([
        fetch(`${API_URL}/api/keuangan/reports/cash-flow${params}`, { headers }),
        fetch(`${API_URL}/api/keuangan/reports/daily-consumption${params}`, { headers }),
        fetch(`${API_URL}/api/keuangan/wallets`, { headers }),
        fetch(`${API_URL}/api/keuangan/transactions${params}`, { headers }),
      ]);
      
      const summaryData = await summaryRes.json();
      const hppData = await hppRes.json();
      setSummary(summaryData);
      setHppStats(hppData);
      if (hppData.length > 0) setStudentCount(hppData[0].studentCount);

      if (walletsRes.ok) {
        const walletsData = await walletsRes.json();
        const sum = walletsData.reduce((acc: number, w: any) => acc + (w.balance || 0), 0);
        setTotalWalletBalance(sum);
      }

      if (transactionsRes.ok) {
        const transactionsData = await transactionsRes.json();
        setTransactions(transactionsData);
      }
    } catch (err) {
      console.error('Failed to fetch reports', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [filterType, customStartDate, customEndDate]);

  const [downloading, setDownloading] = useState(false);

  const handleDownloadReport = async () => {
    setDownloading(true);
    try {
      const { startDate, endDate } = getFilterDates();
      const { incomes, expenses } = getCategorySummaries();
      
      // Create a new workbook
      const wb = XLSX.utils.book_new();
      
      // 1. Sheet 1: RINGKASAN UTAMA
      const totalIncome = summary.find(s => s.type === 'INCOME')?.total || 0;
      const totalExpense = summary.find(s => s.type === 'EXPENSE')?.total || 0;
      const netBalance = totalIncome - totalExpense;
      
      const formattedSummaryData: any[][] = [
        ["LAPORAN KEUANGAN RESMI PONDOK PESANTREN BURHAN ALBANA"],
        ["Periode Laporan:", getPeriodeLabel()],
        ["Tanggal Cetak:", `${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })} WIB`],
        [],
        ["RINGKASAN UTAMA KEUANGAN"],
        ["Total Pemasukan", { v: totalIncome, t: 'n', z: '"Rp"#,##0' }],
        ["Total Pengeluaran", { v: totalExpense, t: 'n', z: '"Rp"#,##0' }],
        ["Saldo Netto", { v: netBalance, t: 'n', z: '"Rp"#,##0' }],
        ["Jumlah Santri Aktif", `${studentCount} Santri`],
      ];
      
      const wsSummary = XLSX.utils.aoa_to_sheet(formattedSummaryData);
      XLSX.utils.book_append_sheet(wb, wsSummary, "Ringkasan");
      
      // 2. Sheet 2: PEMASUKAN
      const incomeRows: any[][] = [
        ["RINCIAN PEMASUKAN PER KATEGORI"],
        [],
        ["Kategori Pemasukan", "Total Jumlah"]
      ];
      incomes.forEach(c => {
        incomeRows.push([c.name, { v: c.total, t: 'n', z: '"Rp"#,##0' }]);
      });
      const wsIncome = XLSX.utils.aoa_to_sheet(incomeRows);
      XLSX.utils.book_append_sheet(wb, wsIncome, "Pemasukan");
      
      // 3. Sheet 3: PENGELUARAN
      const expenseRows: any[][] = [
        ["RINCIAN PENGELUARAN PER KATEGORI"],
        [],
        ["Kategori Pengeluaran", "Total Jumlah"]
      ];
      expenses.forEach(c => {
        expenseRows.push([c.name, { v: c.total, t: 'n', z: '"Rp"#,##0' }]);
      });
      const wsExpense = XLSX.utils.aoa_to_sheet(expenseRows);
      XLSX.utils.book_append_sheet(wb, wsExpense, "Pengeluaran");
      
      // 4. Sheet 4: JURNAL TRANSAKSI KAS
      const txRows: any[][] = [
        ["BUKU JURNAL TRANSAKSI KAS"],
        [],
        ["No", "Tanggal", "Keterangan", "Dompet / Akun", "Kategori", "Tipe", "Nominal"]
      ];
      transactions.forEach((t, idx) => {
        const dateStr = new Date(t.date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
        const typeStr = t.category?.type === 'INCOME' ? 'Pemasukan' : 'Pengeluaran';
        txRows.push([
          idx + 1,
          dateStr,
          t.note || t.description || '-',
          t.wallet?.name || '-',
          t.category?.name || '-',
          typeStr,
          { v: Number(t.amount) || 0, t: 'n', z: '"Rp"#,##0' }
        ]);
      });
      const wsTx = XLSX.utils.aoa_to_sheet(txRows);
      XLSX.utils.book_append_sheet(wb, wsTx, "Jurnal Transaksi");

      // Generate filename
      let filename = 'laporan_keuangan';
      if (filterType === 'this_month') {
        const date = new Date();
        const monthStr = date.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }).replace(/\s+/g, '_');
        filename = `Laporan_Keuangan_${monthStr}`;
      } else if (filterType === 'last_month') {
        const date = new Date();
        date.setMonth(date.getMonth() - 1);
        const monthStr = date.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }).replace(/\s+/g, '_');
        filename = `Laporan_Keuangan_${monthStr}`;
      } else if (filterType === 'custom') {
        filename = `Laporan_Keuangan_${startDate}_sd_${endDate}`;
      }
      
      saveOrDownloadExcel(wb, `${filename}.xlsx`);
    } catch (err) {
      console.error('Error downloading report:', err);
      alert('Gagal mengunduh laporan keuangan.');
    } finally {
      setDownloading(false);
    }
  };

  const getPeriodeLabel = () => {
    const now = new Date();
    if (filterType === 'this_month') {
      return now.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    } else if (filterType === 'last_month') {
      const last = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      return last.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    } else if (filterType === 'custom') {
      const { startDate, endDate } = getFilterDates();
      if (!startDate || !endDate) return '';
      const start = new Date(startDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
      const end = new Date(endDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
      return `${start} s/d ${end}`;
    }
    return '';
  };

  const formatIDR = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const income = summary.find(s => s.type === 'INCOME')?.total || 0;
  const expense = summary.find(s => s.type === 'EXPENSE')?.total || 0;
  const { incomes: incomeCategories, expenses: expenseCategories } = getCategorySummaries();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 sm:p-6 md:p-8 lg:p-10">
      <div className="max-w-[1600px] mx-auto space-y-6">
        {/* Kop Surat Resmi - Hanya muncul saat cetak PDF */}
        <div className="hidden print:block border-b-4 border-double border-slate-950 pb-6 mb-8">
          <div className="flex items-center gap-6">
            <div className="w-16 h-16 overflow-hidden rounded-xl border border-slate-200 p-1 flex-shrink-0">
              <img src="/LOGO.png" alt="Logo Ponpes" className="w-full h-full object-contain bg-white" />
            </div>
            <div className="flex-1 text-center">
              <h2 className="text-lg font-bold text-slate-900">Pondok Pesantren Burhan Albana</h2>
              <p className="text-[10px] text-slate-500 font-bold mt-1">Yogyakarta, Indonesia | Telp: +62 812-3456-789 | Email: info@ponpesburhanalbana.web.id</p>
              <p className="text-[10px] text-slate-500 font-medium mt-0.5">Laporan Keuangan Resmi Pondok Pesantren</p>
            </div>
          </div>
        </div>

        <div className="mb-4">
          <h1 className="text-2xl md:text-3xl font-black tracking-tight text-slate-900">Laporan Keuangan Resmi</h1>
          <p className="text-slate-500 text-xs md:text-sm mt-1 font-medium no-print">Monitoring arus kas, ringkasan kategorial & ekspor buku laporan.</p>
          <p className="hidden print:block text-slate-600 text-xs font-bold mt-1">Periode: {getPeriodeLabel()}</p>
        </div>

      {/* Date Filter Bar */}
      <div className="bg-white border border-slate-200 p-4 rounded-[24px] mb-8 flex flex-col lg:flex-row justify-between items-slate-stretch lg:items-center gap-4 shadow-sm no-print">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 flex-1">
          <div className="flex items-center gap-2 bg-slate-50 p-1.5 rounded-2xl w-full sm:w-auto">
            <button
              onClick={() => setFilterType('this_month')}
              className={cn(
                "flex-1 sm:flex-none px-5 py-2.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap",
                filterType === 'this_month' ? 'bg-emerald-600 text-white shadow-md shadow-emerald-100' : 'text-slate-600 hover:bg-slate-100'
              )}
            >
              Bulan Ini
            </button>
            <button
              onClick={() => setFilterType('last_month')}
              className={cn(
                "flex-1 sm:flex-none px-5 py-2.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap",
                filterType === 'last_month' ? 'bg-emerald-600 text-white shadow-md shadow-emerald-100' : 'text-slate-600 hover:bg-slate-100'
              )}
            >
              Bulan Lalu
            </button>
            <button
              onClick={() => setFilterType('custom')}
              className={cn(
                "flex-1 sm:flex-none px-5 py-2.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap",
                filterType === 'custom' ? 'bg-emerald-600 text-white shadow-md shadow-emerald-100' : 'text-slate-600 hover:bg-slate-100'
              )}
            >
              Custom
            </button>
          </div>

          {filterType === 'custom' && (
            <div className="flex items-center gap-3 w-full sm:w-auto motion-safe:animate-in slide-in-from-top-1 duration-200">
              <input
                type="date"
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
                className="bg-slate-50 border border-slate-100 rounded-2xl px-4 py-2 text-xs font-bold outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-colors text-slate-700 w-full sm:w-auto"
              />
              <span className="text-xs font-bold text-slate-400">s/d</span>
              <input
                type="date"
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
                className="bg-slate-50 border border-slate-100 rounded-2xl px-4 py-2 text-xs font-bold outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-colors text-slate-700 w-full sm:w-auto"
              />
            </div>
          )}
        </div>

        <div className="relative self-stretch lg:self-auto no-print">
          <button
            onClick={() => setShowDownloadMenu(!showDownloadMenu)}
            className="flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white px-6 py-3 rounded-2xl text-xs font-black transition-colors shadow-md shadow-emerald-600/10 cursor-pointer w-full lg:w-auto"
          >
            <Download size={14} />
            Unduh Laporan
          </button>

          {showDownloadMenu && (
            <>
              {/* Overlay transparent to close on click outside */}
              <div 
                className="fixed inset-0 z-10" 
                onClick={() => setShowDownloadMenu(false)}
              />
              
              <div className="absolute right-0 mt-2 w-72 bg-white border border-slate-200 rounded-3xl p-3 shadow-xl z-20 motion-safe:animate-in slide-in-from-top-2 duration-150">
                <button
                  onClick={() => {
                    handleDownloadReport();
                    setShowDownloadMenu(false);
                  }}
                  disabled={downloading}
                  className="flex items-start gap-3 w-full hover:bg-slate-50 p-3 rounded-2xl transition-colors text-left disabled:opacity-50 cursor-pointer"
                >
                  <div className="w-8 h-8 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Download size={16} />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-800">Format Excel (XLSX)</p>
                    <p className="text-[10px] text-slate-400 font-medium mt-0.5 leading-relaxed">Ekspor buku laporan keuangan resmi berupa dokumen Excel dengan tab ringkasan.</p>
                  </div>
                </button>

                <button
                  onClick={() => {
                    const { startDate, endDate } = getFilterDates();
                    const label = encodeURIComponent(getPeriodeLabel());
                    const params = startDate && endDate
                      ? `?startDate=${startDate}&endDate=${endDate}&label=${label}`
                      : `?label=${label}`;
                    window.open(`/dashboard/keuangan/laporan/cetak${params}`, '_blank');
                    setShowDownloadMenu(false);
                  }}
                  className="flex items-start gap-3 w-full hover:bg-slate-50 p-3 rounded-2xl transition-colors text-left mt-1 cursor-pointer"
                >
                  <div className="w-8 h-8 bg-slate-100 text-slate-700 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5">
                    <FileText size={16} />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-800">Laporan Resmi (PDF)</p>
                    <p className="text-[10px] text-slate-400 font-medium mt-0.5 leading-relaxed">Buka dokumen A4 profesional dengan kop surat, tabel resmi, dan kolom tanda tangan.</p>
                  </div>
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-32 text-slate-400 gap-4">
           <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full motion-safe:animate-spin"></div>
           <p className="font-medium text-sm tracking-wide">Memuat laporan keuangan…</p>
        </div>
      ) : (
        <>
          {/* Executive 4-Col Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
            <div className="p-6 bg-gradient-to-br from-emerald-600 to-teal-700 rounded-[28px] shadow-lg shadow-emerald-700/15 relative overflow-hidden group text-white flex flex-col justify-between">
              <div className="absolute top-0 right-0 p-5 opacity-15 group-hover:scale-110 transition-transform duration-500 pointer-events-none">
                <Wallet size={72} className="text-white" />
              </div>
              <div>
                <p className="text-emerald-100 text-[10px] font-black mb-2">SALDO SAAT INI</p>
                <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">{formatIDR(totalWalletBalance)}</h2>
              </div>
              <p className="text-emerald-100/70 text-[10px] font-bold mt-4 flex items-center gap-1.5">
                <span className="w-2 h-2 bg-emerald-300 rounded-full motion-safe:animate-pulse"></span> Semua dompet aktif
              </p>
            </div>

            <div className="p-6 bg-white border border-slate-200/80 rounded-[28px] shadow-sm relative overflow-hidden group flex flex-col justify-between">
              <div className="absolute top-0 right-0 p-5 opacity-5 group-hover:opacity-10 transition-opacity pointer-events-none">
                <TrendingUp size={72} className="text-emerald-600" />
              </div>
              <div>
                <p className="text-slate-400 text-[10px] font-black mb-2">TOTAL PEMASUKAN</p>
                <h2 className="text-2xl sm:text-3xl font-black text-emerald-600 tracking-tight">{formatIDR(income)}</h2>
              </div>
              <p className="text-[10px] text-slate-400 font-semibold mt-4">Periode {getPeriodeLabel()}</p>
            </div>
            
            <div className="p-6 bg-white border border-slate-200/80 rounded-[28px] shadow-sm relative overflow-hidden group flex flex-col justify-between">
              <div className="absolute top-0 right-0 p-5 opacity-5 group-hover:opacity-10 transition-opacity pointer-events-none">
                <TrendingDown size={72} className="text-rose-600" />
              </div>
              <div>
                <p className="text-slate-400 text-[10px] font-black mb-2">TOTAL PENGELUARAN</p>
                <h2 className="text-2xl sm:text-3xl font-black text-rose-600 tracking-tight">{formatIDR(expense)}</h2>
              </div>
              <p className="text-[10px] text-slate-400 font-semibold mt-4">Periode {getPeriodeLabel()}</p>
            </div>

            <div className={`p-6 bg-white border rounded-[28px] shadow-sm relative overflow-hidden group flex flex-col justify-between ${
              (income - expense) >= 0 ? 'border-emerald-200 bg-gradient-to-br from-white to-emerald-50/30' : 'border-rose-200 bg-gradient-to-br from-white to-rose-50/30'
            }`}>
              <div className="absolute top-0 right-0 p-5 opacity-5 group-hover:opacity-10 transition-opacity pointer-events-none">
                <Activity size={72} className={(income - expense) >= 0 ? 'text-emerald-600' : 'text-rose-600'} />
              </div>
              <div>
                <p className="text-slate-400 text-[10px] font-black mb-2">
                  {(income - expense) >= 0 ? 'SURPLUS BERSIH' : 'DEFISIT BERSIH'}
                </p>
                <h2 className={`text-2xl sm:text-3xl font-black tracking-tight ${
                  (income - expense) >= 0 ? 'text-emerald-600' : 'text-rose-600'
                }`}>
                  {formatIDR(income - expense)}
                </h2>
              </div>
              <p className="text-[10px] text-slate-400 font-semibold mt-4">
                {(income - expense) >= 0 ? 'Kas Bertumbuh Positif' : 'Perlu Penghematan Kas'}
              </p>
            </div>
          </div>

          {/* Laporan Kategorial Resmi */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-8 mb-12">

            {/* Tabel Pemasukan per Kategori */}
            <div className="bg-white border border-slate-200 rounded-[32px] overflow-hidden shadow-sm flex flex-col">
              <div className="px-8 py-6 border-b border-slate-50 bg-emerald-50/10 flex items-center gap-2">
                <div className="w-2.5 h-6 bg-emerald-500 rounded-full"></div>
                <h3 className="font-bold text-slate-900 text-sm sm:text-base">Rincian Pemasukan per Kategori</h3>
              </div>
              <div className="overflow-x-auto flex-1">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-slate-50 text-[10px] text-slate-400 font-black bg-slate-50/20">
                      <th className="px-8 py-4">Kategori Pemasukan</th>
                      <th className="px-8 py-4 text-right">Total Jumlah</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 text-xs sm:text-sm font-semibold">
                    {incomeCategories.length > 0 ? incomeCategories.map((c) => (
                      <tr key={c.name} className="hover:bg-slate-50/50">
                        <td className="px-8 py-4 text-slate-700">{c.name}</td>
                        <td className="px-8 py-4 text-right text-emerald-600 font-bold">{formatIDR(c.total)}</td>
                      </tr>
                    )) : (
                      <tr>
                        <td colSpan={2} className="px-8 py-6 text-center text-slate-400 italic">Tidak ada pemasukan</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Tabel Pengeluaran per Kategori */}
            <div className="bg-white border border-slate-200 rounded-[32px] overflow-hidden shadow-sm flex flex-col">
              <div className="px-8 py-6 border-b border-slate-50 bg-rose-50/10 flex items-center gap-2">
                <div className="w-2.5 h-6 bg-rose-500 rounded-full"></div>
                <h3 className="font-bold text-slate-900 text-sm sm:text-base">Rincian Pengeluaran per Kategori</h3>
              </div>
              <div className="overflow-x-auto flex-1">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-slate-50 text-[10px] text-slate-400 font-black bg-slate-50/20">
                      <th className="px-8 py-4">Kategori Pengeluaran</th>
                      <th className="px-8 py-4 text-right">Total Jumlah</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 text-xs sm:text-sm font-semibold">
                    {expenseCategories.length > 0 ? expenseCategories.map((c) => (
                      <tr key={c.name} className="hover:bg-slate-50/50">
                        <td className="px-8 py-4 text-slate-700">{c.name}</td>
                        <td className="px-8 py-4 text-right text-slate-900 font-bold">{formatIDR(c.total)}</td>
                      </tr>
                    )) : (
                      <tr>
                        <td colSpan={2} className="px-8 py-6 text-center text-slate-400 italic">Tidak ada pengeluaran</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Buku Transaksi Kas Periode Ini (Jurnal Keuangan) */}
          <div className="bg-white border border-slate-200 rounded-[32px] overflow-hidden shadow-sm mb-12">
            <div className="px-8 py-6 border-b border-slate-50 bg-slate-50/30 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center">
                  <Receipt size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm sm:text-base">Buku Transaksi Kas Periode Ini</h3>
                  <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Catatan mutasi pemasukan & pengeluaran kas resmi</p>
                </div>
              </div>
              <div className="bg-white border border-slate-200 px-4 py-1.5 rounded-2xl shadow-sm text-xs font-bold text-slate-600">
                Total: <span className="font-black text-slate-900">{transactions.length}</span> Transaksi
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-50 text-[10px] text-slate-400 font-black bg-slate-50/20">
                    <th className="px-6 py-4">Tanggal</th>
                    <th className="px-6 py-4">Keterangan / Catatan</th>
                    <th className="px-6 py-4">Dompet / Akun</th>
                    <th className="px-6 py-4">Kategori</th>
                    <th className="px-6 py-4 text-right">Nominal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 text-xs sm:text-sm font-semibold">
                  {transactions.length > 0 ? (
                    transactions.map((tx) => {
                      const isIncome = tx.category?.type === 'INCOME';
                      return (
                        <tr key={tx.id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="px-6 py-4 text-slate-500 font-bold whitespace-nowrap text-xs">
                            {new Date(tx.date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                          </td>
                          <td className="px-6 py-4 text-slate-800 font-bold max-w-xs truncate">
                            {tx.note || tx.description || '-'}
                          </td>
                          <td className="px-6 py-4 text-slate-600 text-xs whitespace-nowrap">
                            <span className="bg-slate-100 px-2.5 py-1 rounded-lg font-bold">
                              {tx.wallet?.name || '-'}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-slate-600 text-xs whitespace-nowrap">
                            {tx.category?.name || '-'}
                          </td>
                          <td className={`px-6 py-4 text-right font-black whitespace-nowrap ${
                            isIncome ? 'text-emerald-600' : 'text-rose-600'
                          }`}>
                            <span className="inline-flex items-center gap-1">
                              {isIncome ? '+' : '-'}{formatIDR(Number(tx.amount) || 0)}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={5} className="px-8 py-10 text-center text-slate-400 italic text-xs">
                        Tidak ada transaksi pada periode yang dipilih.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Tanda Tangan Laporan - Hanya muncul saat cetak PDF */}
          <div className="hidden print:grid grid-cols-2 gap-12 mt-16 text-center text-xs">
            <div>
              <p className="text-slate-400 font-bold mb-16">Yogyakarta, {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
              <p className="font-black text-slate-800 underline">Bendahara Pondok</p>
              <p className="text-slate-400 font-medium mt-1">Keuangan Ponpes Burhan Albana</p>
            </div>
            <div>
              <p className="text-slate-400 font-bold mb-16">Mengetahui,</p>
              <p className="font-black text-slate-800 underline">Pimpinan Pondok Pesantren</p>
              <p className="text-slate-400 font-medium mt-1">Pondok Pesantren Burhan Albana</p>
            </div>
          </div>
        </>
      )}
      </div>
    </div>
  );
}

