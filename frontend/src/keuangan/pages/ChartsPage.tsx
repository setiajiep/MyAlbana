import { useEffect, useState } from 'react';
import { 
  AreaChart, 
  TrendingUp, 
  TrendingDown, 
  Info,
  Layers,
  Sparkles
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

import { API_URL } from '../lib/config';

type BackendData = {
  month: string;
  categoryId: number;
  categoryName: string;
  categoryType: 'INCOME' | 'EXPENSE';
  total: number;
};

type CategoryInfo = {
  id: number;
  name: string;
  type: 'INCOME' | 'EXPENSE';
};

const PALETTE = [
  'bg-emerald-500 text-emerald-950 border-emerald-400',
  'bg-indigo-500 text-indigo-950 border-indigo-400',
  'bg-rose-500 text-rose-950 border-rose-400',
  'bg-amber-500 text-amber-950 border-amber-400',
  'bg-violet-500 text-violet-950 border-violet-400',
  'bg-teal-500 text-teal-950 border-teal-400',
  'bg-blue-500 text-blue-950 border-blue-400',
  'bg-sky-500 text-sky-950 border-sky-400',
  'bg-orange-500 text-orange-950 border-orange-400',
  'bg-fuchsia-500 text-fuchsia-950 border-fuchsia-400',
];

export default function ChartsPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [chartData, setChartData] = useState<any[]>([]);
  const [categories, setCategories] = useState<CategoryInfo[]>([]);
  const [selectedMonthIndex, setSelectedMonthIndex] = useState<number | null>(null);
  const [viewType, setViewType] = useState<'ALL' | 'INCOME' | 'EXPENSE'>('ALL');

  const formatIDR = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const getCategoryColorClass = (id: any) => {
    if (id === null || id === undefined) {
      return PALETTE[0];
    }
    if (typeof id === 'number') {
      return PALETTE[id % PALETTE.length];
    }
    const idStr = String(id);
    const num = parseInt(idStr, 10);
    if (!isNaN(num)) {
      return PALETTE[num % PALETTE.length];
    }
    // String hashing algorithm to generate a stable, safe index
    let hash = 0;
    for (let i = 0; i < idStr.length; i++) {
      hash = idStr.charCodeAt(i) + ((hash << 5) - hash);
    }
    return PALETTE[Math.abs(hash) % PALETTE.length];
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const token = localStorage.getItem('myalbana_token');
      const res = await fetch(`${API_URL}/api/keuangan/reports/monthly-categories`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (!res.ok) throw new Error('Failed to fetch monthly category data');
      const data: BackendData[] = await res.json();

      // 1. Generate last 6 months list dynamically
      const monthsList = [];
      const now = new Date();
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const label = d.toLocaleDateString('id-ID', { month: 'short', year: '2-digit' }).toUpperCase();
        const value = d.toLocaleDateString('sv').split(' ')[0].substring(0, 7); // 'YYYY-MM'
        monthsList.push({ label, value });
      }

      // 2. Extract unique categories that exist in data
      const uniqueCategoriesMap: Record<number, CategoryInfo> = {};
      data.forEach(item => {
        uniqueCategoriesMap[item.categoryId] = {
          id: item.categoryId,
          name: item.categoryName,
          type: item.categoryType
        };
      });
      const categoriesList = Object.values(uniqueCategoriesMap);
      setCategories(categoriesList);

      // 3. Map categories totals per month
      const mappedMonths = monthsList.map(m => {
        const categoriesForMonth = categoriesList.map(cat => {
          const match = data.find(d => d.month === m.value && d.categoryId === cat.id);
          return {
            ...cat,
            total: match ? Number(match.total) || 0 : 0
          };
        });

        const totalIncome = categoriesForMonth.filter(c => c.type === 'INCOME').reduce((acc, c) => acc + (Number(c.total) || 0), 0);
        const totalExpense = categoriesForMonth.filter(c => c.type === 'EXPENSE').reduce((acc, c) => acc + (Number(c.total) || 0), 0);

        return {
          monthLabel: m.label,
          monthValue: m.value,
          categories: categoriesForMonth,
          totalIncome,
          totalExpense
        };
      });

      setChartData(mappedMonths);
      if (mappedMonths.length > 0) {
        setSelectedMonthIndex(mappedMonths.length - 1);
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Gagal memuat data grafik');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  if (loading) return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full motion-safe:animate-spin"></div>
        <p className="text-slate-500 font-medium text-sm">Memuat grafik arus kas…</p>
      </div>
    </div>
  );

  if (error) return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="bg-white border border-slate-200 rounded-[32px] p-8 max-w-md w-full shadow-sm text-center motion-safe:animate-in fade-in zoom-in-95 duration-200">
        <div className="w-16 h-16 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-6">
          <Info size={32} />
        </div>
        <h3 className="text-lg font-bold text-slate-900 mb-2">Terjadi Kesalahan</h3>
        <p className="text-slate-500 text-sm mb-6 leading-relaxed">
          Gagal mengambil data dari server. Pastikan server API aktif dan koneksi internet Anda stabil.
        </p>
        <button
          onClick={fetchData}
          className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 px-6 rounded-2xl transition-colors shadow-md shadow-emerald-600/10 active:scale-[0.98]"
        >
          Coba Lagi (Retry)
        </button>
      </div>
    </div>
  );

  // Compute maximum amount to scale the visual chart heights perfectly
  const allTotals = chartData.map(m => {
    if (viewType === 'INCOME') return m.totalIncome;
    if (viewType === 'EXPENSE') return m.totalExpense;
    return Math.max(m.totalIncome, m.totalExpense);
  });
  const maxTotal = Math.max(...allTotals, 1000000); // minimum scale limit

  // 6 Months cumulative summaries
  const total6MonthIncome = chartData.reduce((acc, m) => acc + m.totalIncome, 0);
  const total6MonthExpense = chartData.reduce((acc, m) => acc + m.totalExpense, 0);

  const selectedMonth = selectedMonthIndex !== null ? chartData[selectedMonthIndex] : null;
  const activeCategoriesBreakdown = selectedMonth
    ? selectedMonth.categories.filter((c: any) => {
        if (viewType === 'INCOME') return c.type === 'INCOME' && c.total > 0;
        if (viewType === 'EXPENSE') return c.type === 'EXPENSE' && c.total > 0;
        return c.total > 0;
      }).sort((a: any, b: any) => b.total - a.total)
    : [];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 sm:p-6 md:p-8 lg:p-10">
      <div className="max-w-[1600px] mx-auto space-y-6">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight leading-tight flex items-center gap-2">
            <AreaChart className="text-emerald-600" size={28} />
            Grafik Kategori
          </h1>
          <p className="text-slate-500 text-xs md:text-sm mt-1 font-medium">
            Analisis detail distribusi pemasukan dan pengeluaran per kategori 6 bulan terakhir.
          </p>
        </div>
      </header>

      {/* Dynamic Summary Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="p-6 bg-white border border-slate-200 rounded-[32px] shadow-sm relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:scale-110 transition-transform duration-500">
            <TrendingUp size={56} className="text-emerald-600" />
          </div>
          <div className="flex items-center gap-2.5 mb-3">
            <div className="w-8 h-8 bg-emerald-50 rounded-lg flex items-center justify-center text-emerald-600">
              <TrendingUp size={16} />
            </div>
            <p className="text-slate-500 text-[10px] font-black">TOTAL MASUK (6 BULAN)</p>
          </div>
          <h2 className="text-2xl font-bold text-slate-900">{formatIDR(total6MonthIncome)}</h2>
        </div>

        <div className="p-6 bg-white border border-slate-200 rounded-[32px] shadow-sm relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:scale-110 transition-transform duration-500">
            <TrendingDown size={56} className="text-rose-600" />
          </div>
          <div className="flex items-center gap-2.5 mb-3">
            <div className="w-8 h-8 bg-rose-50 rounded-lg flex items-center justify-center text-rose-600">
              <TrendingDown size={16} />
            </div>
            <p className="text-slate-500 text-[10px] font-black">TOTAL KELUAR (6 BULAN)</p>
          </div>
          <h2 className="text-2xl font-bold text-slate-900">{formatIDR(total6MonthExpense)}</h2>
        </div>
      </div>

      {/* Main Chart Container */}
      <div className="bg-white border border-slate-200 rounded-[32px] p-6 sm:p-8 mb-8 shadow-sm min-w-0 overflow-hidden">
        {/* Chart Header Tools */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-10 border-b border-slate-50 pb-6">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-6 bg-emerald-500 rounded-full"></div>
            <h3 className="font-bold text-slate-900 text-base">Tren Arus Kas Bulanan</h3>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-50 p-1 rounded-2xl w-full sm:w-auto">
            <button
              onClick={() => setViewType('ALL')}
              className={cn(
                "flex-1 sm:flex-none px-4 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap",
                viewType === 'ALL' ? 'bg-emerald-600 text-white shadow-md shadow-emerald-100' : 'text-slate-600 hover:bg-slate-100'
              )}
            >
              Semua Arus
            </button>
            <button
              onClick={() => setViewType('INCOME')}
              className={cn(
                "flex-1 sm:flex-none px-4 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap",
                viewType === 'INCOME' ? 'bg-emerald-600 text-white shadow-md shadow-emerald-100' : 'text-slate-600 hover:bg-slate-100'
              )}
            >
              Masuk
            </button>
            <button
              onClick={() => setViewType('EXPENSE')}
              className={cn(
                "flex-1 sm:flex-none px-4 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap",
                viewType === 'EXPENSE' ? 'bg-emerald-600 text-white shadow-md shadow-emerald-100' : 'text-slate-600 hover:bg-slate-100'
              )}
            >
              Keluar
            </button>
          </div>
        </div>

        {/* The Graphic Bar Chart */}
        <div className="overflow-x-auto pb-4 scrollbar-thin">
          <div className="h-64 flex items-end gap-6 md:gap-12 px-4 pt-4 border-b border-slate-100 min-w-[500px]">
            {chartData.map((month, mIdx) => {
              const isSelected = selectedMonthIndex === mIdx;
              
              // Filter categories by view type and extract only positive transactions
              const incomeCats = month.categories.filter((c: any) => c.type === 'INCOME' && c.total > 0);
              const expenseCats = month.categories.filter((c: any) => c.type === 'EXPENSE' && c.total > 0);

              const incomeHeight = (month.totalIncome / maxTotal) * 100;
              const expenseHeight = (month.totalExpense / maxTotal) * 100;

              return (
                <div 
                  key={month.monthValue} 
                  className={cn(
                    "flex-1 flex flex-col items-center gap-4 group cursor-pointer transition-colors duration-300 relative rounded-2xl p-2",
                    isSelected ? "bg-slate-50/70 border border-slate-100 shadow-inner" : "hover:bg-slate-50/30 border border-transparent"
                  )}
                  onClick={() => setSelectedMonthIndex(mIdx)}
                >
                  {/* Two Double Stacked Bars */}
                  <div className="h-44 w-full flex items-end justify-center gap-3">
                    {/* Income Bar (Green Accent) */}
                    {(viewType === 'ALL' || viewType === 'INCOME') && (
                      <div 
                        className="w-8 rounded-t-lg overflow-hidden flex flex-col justify-end transition-colors duration-500 border border-emerald-100 shadow-sm relative group/bar"
                        style={{ height: `${Math.max(incomeHeight, 2)}%` }}
                        title={`Masuk: ${formatIDR(month.totalIncome)}`}
                      >
                        {incomeCats.length > 0 ? incomeCats.map((cat: any) => {
                          const segmentHeight = (cat.total / month.totalIncome) * 100;
                          return (
                            <div
                              key={cat.id}
                              className={cn("w-full transition-colors group-hover/bar:brightness-105", getCategoryColorClass(cat.id))}
                              style={{ height: `${segmentHeight}%` }}
                              title={`${cat.name}: ${formatIDR(cat.total)}`}
                            />
                          );
                        }) : (
                          <div className="w-full h-full bg-slate-100" />
                        )}
                      </div>
                    )}

                    {/* Expense Bar (Red/Orange Accent) */}
                    {(viewType === 'ALL' || viewType === 'EXPENSE') && (
                      <div 
                        className="w-8 rounded-t-lg overflow-hidden flex flex-col justify-end transition-colors duration-500 border border-rose-100 shadow-sm relative group/bar"
                        style={{ height: `${Math.max(expenseHeight, 2)}%` }}
                        title={`Keluar: ${formatIDR(month.totalExpense)}`}
                      >
                        {expenseCats.length > 0 ? expenseCats.map((cat: any) => {
                          const segmentHeight = (cat.total / month.totalExpense) * 100;
                          return (
                            <div
                              key={cat.id}
                              className={cn("w-full transition-colors group-hover/bar:brightness-105", getCategoryColorClass(cat.id))}
                              style={{ height: `${segmentHeight}%` }}
                              title={`${cat.name}: ${formatIDR(cat.total)}`}
                            />
                          );
                        }) : (
                          <div className="w-full h-full bg-slate-100" />
                        )}
                      </div>
                    )}
                  </div>

                  {/* Axis Label */}
                  <span className={cn(
                    "text-[11px] font-bold transition-colors",
                    isSelected ? "text-emerald-700" : "text-slate-500 group-hover:text-slate-700"
                  )}>
                    {month.monthLabel}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Color Legend (Dynamic) */}
        <div className="mt-8 flex flex-wrap gap-3.5 justify-center">
          {categories.filter(c => {
            if (viewType === 'INCOME') return c.type === 'INCOME';
            if (viewType === 'EXPENSE') return c.type === 'EXPENSE';
            return true;
          }).map(cat => (
            <div key={cat.id} className="flex items-center gap-2 bg-slate-50 border border-slate-100 px-3.5 py-1.5 rounded-full text-xs font-bold text-slate-600 shadow-sm">
              <span className={cn("w-3 h-3 rounded-full border shadow-sm", getCategoryColorClass(cat.id))} />
              <span>{cat.name}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Selected Month Breakdown Section */}
      {selectedMonth && (
        <div className="grid lg:grid-cols-3 gap-8 motion-safe:animate-in fade-in slide-in-from-bottom-3 duration-300">
          {/* Detailed breakdown list */}
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-[32px] p-6 sm:p-8 shadow-sm min-w-0 overflow-hidden">
            <div className="flex justify-between items-center mb-6 pb-4 border-b border-slate-50">
              <h3 className="font-bold text-slate-900 flex items-center gap-2">
                <Layers size={18} className="text-emerald-600" />
                Rincian Kategori: {selectedMonth.monthLabel}
              </h3>
              <span className="text-[10px] bg-slate-100 text-slate-500 px-3 py-1 rounded-full font-bold">
                {activeCategoriesBreakdown.length} KATEGORI AKTIF
              </span>
            </div>

            <div className="space-y-6">
              {activeCategoriesBreakdown.length > 0 ? activeCategoriesBreakdown.map((cat: any) => {
                const divisor = cat.type === 'INCOME' ? selectedMonth.totalIncome : selectedMonth.totalExpense;
                const percentage = divisor > 0 ? (cat.total / divisor) * 100 : 0;
                
                return (
                  <div key={cat.id} className="group transition-colors">
                    <div className="flex justify-between text-xs sm:text-sm mb-2.5">
                      <div className="flex items-center gap-2">
                        <span className={cn("w-3 h-3 rounded-full shadow-sm", getCategoryColorClass(cat.id))} />
                        <span className="text-slate-700 font-bold">{cat.name}</span>
                        <span className={cn(
                          "px-2 py-0.5 rounded text-[10px] font-semibold",
                          cat.type === 'INCOME' ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
                        )}>
                          {cat.type === 'INCOME' ? 'Masuk' : 'Keluar'}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-slate-900 font-black">{formatIDR(cat.total)}</span>
                        <span className="text-slate-400 font-bold text-[10px] ml-2">({percentage.toFixed(1)}%)</span>
                      </div>
                    </div>
                    
                    {/* Progress Bar */}
                    <div className="w-full h-2.5 bg-slate-50 border border-slate-100 rounded-full overflow-hidden">
                      <div 
                        className={cn("h-full rounded-full transition-colors duration-500", (getCategoryColorClass(cat.id) || PALETTE[0]).split(' ')[0])} 
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              }) : (
                <div className="text-center py-12 text-slate-400 italic text-sm">
                  Tidak ada transaksi kategorial pada bulan ini.
                </div>
              )}
            </div>
          </div>

          {/* Quick Stats Column */}
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-[32px] p-6 sm:p-8 shadow-sm relative overflow-hidden group">
              <div className="absolute -top-10 -right-10 w-24 h-24 bg-emerald-500/5 rounded-full blur-xl group-hover:bg-emerald-500/10 transition-colors" />
              <h3 className="font-bold text-slate-900 mb-6 flex items-center gap-2.5">
                <div className="w-9 h-9 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600">
                  <Sparkles size={18} />
                </div>
                Sorotan Analitik
              </h3>
              
              <div className="space-y-4">
                <div className="p-4 bg-slate-50 border border-slate-100 rounded-[24px]">
                  <p className="text-slate-400 text-[10px] font-black mb-1">Arus Masuk Bulanan</p>
                  <p className="font-bold text-slate-800 text-lg">{formatIDR(selectedMonth.totalIncome)}</p>
                </div>

                <div className="p-4 bg-slate-50 border border-slate-100 rounded-[24px]">
                  <p className="text-slate-400 text-[10px] font-black mb-1">Arus Keluar Bulanan</p>
                  <p className="font-bold text-slate-800 text-lg">{formatIDR(selectedMonth.totalExpense)}</p>
                </div>

                <div className="p-4 bg-emerald-600 text-white rounded-[24px] shadow-lg shadow-emerald-100">
                  <p className="text-emerald-200 text-[10px] font-black mb-1">Net Cash Flow Bulan Ini</p>
                  <p className="font-black text-xl">{formatIDR(selectedMonth.totalIncome - selectedMonth.totalExpense)}</p>
                  <p className="text-[10px] text-emerald-200/80 font-bold mt-2 tracking-wide">
                    {selectedMonth.totalIncome >= selectedMonth.totalExpense ? '🟢 Surplus Keuangan' : '🔴 Defisit Keuangan'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
