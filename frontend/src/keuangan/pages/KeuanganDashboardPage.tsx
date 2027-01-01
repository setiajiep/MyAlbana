import { useNavigate } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import { 
  Wallet, 
  Users,
  ArrowUpRight,
  ArrowDownRight,
  Soup,
  Zap,
  X,
  Layers,
  Info,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ChevronRight,
  Edit3
} from 'lucide-react';
import { API_URL } from '../lib/config';
import { useAuth } from '../../contexts/AuthContext';
import { hasKeuanganWrite } from '../../utils/permissions';
import { readCache, writeCache } from '../lib/cache';
import { cn, formatIDR } from '../lib/utils';
import QuickStudentModal from '../components/dashboard/QuickStudentModal';
import CashflowInsights, {
  type DashboardTransactionRow,
  type MonthlyCategoryRow,
} from '../components/dashboard/CashflowInsights';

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
  let hash = 0;
  for (let i = 0; i < idStr.length; i++) {
    hash = idStr.charCodeAt(i) + ((hash << 5) - hash);
  }
  return PALETTE[Math.abs(hash) % PALETTE.length];
};

export default function DashboardPage() {
  const { user: authUser } = useAuth();
  const canWrite = hasKeuanganWrite(authUser);
  const [user, setUser] = useState<any>(null);
  const [stats, setStats] = useState({ income: 0, expense: 0, balance: 0, kitchenExpense: 0, bendaharaExpense: 0 });
  const [dailyConsumptions, setDailyConsumptions] = useState<any[]>([]);
  const [monthlyCategories, setMonthlyCategories] = useState<MonthlyCategoryRow[]>([]);
  const [periodTransactions, setPeriodTransactions] = useState<DashboardTransactionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const hasLoadedRef = useRef(false);
  const navigate = useNavigate();

  // Modal States for Category & Transaction breakdown
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [detailModalType, setDetailModalType] = useState<'INCOME' | 'EXPENSE' | 'KITCHEN_EXPENSE' | 'BENDAHARA_EXPENSE'>('INCOME');
  const [modalTransactions, setModalTransactions] = useState<any[]>([]);
  const [modalLoading, setModalLoading] = useState(false);

  // Student Log & Quick Update States
  const [studentInfo, setStudentInfo] = useState<{
    count: number;
    studentCount?: number;
    todayRecorded: boolean;
    isToday?: boolean;
    date: string;
    source: string;
    note?: string;
  }>({
    count: 200,
    studentCount: 200,
    todayRecorded: false,
    isToday: false,
    date: '',
    source: 'default'
  });
  const [showQuickStudentModal, setShowQuickStudentModal] = useState(false);
  const [quickStudentCount, setQuickStudentCount] = useState<number>(200);
  const [quickStudentNote, setQuickStudentNote] = useState('');
  const [quickStudentSaving, setQuickStudentSaving] = useState(false);
  const [targetHpp, setTargetHpp] = useState(15000);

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

  const getFilterDaysCount = () => {
    const { startDate, endDate } = getFilterDates();
    if (!startDate || !endDate) return 30;
    
    const start = new Date(startDate);
    let end = new Date(endDate);
    
    // Construct today's date in WIB (UTC+7)
    const now = new Date();
    const utcTime = now.getTime() + (now.getTimezoneOffset() * 60 * 1000);
    const wibTime = new Date(utcTime + (7 * 60 * 60 * 1000));
    const todayWIB = new Date(wibTime.getFullYear(), wibTime.getMonth(), wibTime.getDate(), 23, 59, 59);

    if (end > todayWIB) {
      end = todayWIB;
    }
    
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays || 1;
  };

  const getCacheKey = () => {
    const { startDate, endDate } = getFilterDates();
    return `dash:${filterType}:${startDate}:${endDate}`;
  };

  const hydrateFromCache = () => {
    const cached = readCache<{
      stats: { income: number; expense: number; balance: number; kitchenExpense: number; bendaharaExpense: number };
      dailyConsumptions: any[];
      monthlyCategories: MonthlyCategoryRow[];
      periodTransactions: DashboardTransactionRow[];
      studentInfo: typeof studentInfo;
      targetHpp: number;
    }>(getCacheKey());
    if (!cached) return false;
    setStats(cached.stats);
    setDailyConsumptions(cached.dailyConsumptions || []);
    setMonthlyCategories(cached.monthlyCategories || []);
    setPeriodTransactions(cached.periodTransactions || []);
    if (cached.studentInfo) {
      setStudentInfo(cached.studentInfo);
      setQuickStudentCount(cached.studentInfo.count || 200);
      setQuickStudentNote(cached.studentInfo.note || '');
    }
    if (cached.targetHpp) setTargetHpp(cached.targetHpp);
    hasLoadedRef.current = true;
    setLoading(false);
    return true;
  };

  const fetchData = async (silent = false) => {
    // For custom filter, wait until both dates are entered
    if (filterType === 'custom' && (!customStartDate || !customEndDate)) {
      return;
    }

    const hadCache = !silent && hydrateFromCache();

    if (silent || hadCache || hasLoadedRef.current) {
      setIsRefreshing(true);
    } else {
      setLoading(true);
    }
    try {
      const token = localStorage.getItem('myalbana_token');
      if (!token) return;

      const headers = { Authorization: `Bearer ${token}` };
      const { startDate, endDate } = getFilterDates();
      const params = (startDate && endDate) ? `?startDate=${startDate}&endDate=${endDate}` : '';
      
      const [cashFlowRes, consumptionRes, walletsRes, studentRes, targetRes, monthlyCatRes, txRes] = await Promise.all([
        fetch(`${API_URL}/api/keuangan/reports/cash-flow${params}`, { headers }),
        fetch(`${API_URL}/api/keuangan/reports/daily-consumption${params}`, { headers }),
        fetch(`${API_URL}/api/keuangan/wallets`, { headers }),
        fetch(`${API_URL}/api/keuangan/student-logs/current`, { headers }),
        fetch(`${API_URL}/api/keuangan/student-logs/target-hpp`, { headers }).catch(() => null),
        fetch(`${API_URL}/api/keuangan/reports/monthly-categories`, { headers }).catch(() => null),
        fetch(`${API_URL}/api/keuangan/transactions${params}`, { headers }).catch(() => null)
      ]);

      let nextTargetHpp = targetHpp;
      if (targetRes && targetRes.ok) {
        const tData = await targetRes.json();
        if (tData.targetHpp) {
          nextTargetHpp = Number(tData.targetHpp);
          setTargetHpp(nextTargetHpp);
        }
      }

      let nextMonthlyCategories = monthlyCategories;
      if (monthlyCatRes && monthlyCatRes.ok) {
        const mData = await monthlyCatRes.json();
        nextMonthlyCategories = Array.isArray(mData) ? mData : [];
        setMonthlyCategories(nextMonthlyCategories);
      }

      let nextPeriodTransactions = periodTransactions;
      if (txRes && txRes.ok) {
        const txsData = await txRes.json();
        nextPeriodTransactions = Array.isArray(txsData) ? txsData : [];
        setPeriodTransactions(nextPeriodTransactions);
      }

      let income = 0;
      let expense = 0;
      let kitchenExpense = 0;
      let bendaharaExpense = 0;
      if (cashFlowRes.ok) {
        const cashFlowData = await cashFlowRes.json();
        cashFlowData.forEach((item: any) => {
          if (item.type === 'INCOME') income = item.total;
          if (item.type === 'EXPENSE') expense = item.total;
          if (item.type === 'KITCHEN_EXPENSE') kitchenExpense = item.total;
          if (item.type === 'BENDAHARA_EXPENSE') bendaharaExpense = item.total;
        });
      }

      let totalWalletBalance = 0;
      if (walletsRes.ok) {
        const walletsData = await walletsRes.json();
        totalWalletBalance = walletsData.reduce((acc: number, w: any) => acc + (w.balance || 0), 0);
      }

      const nextStats = { income, expense, balance: totalWalletBalance, kitchenExpense, bendaharaExpense };
      setStats(nextStats);

      let nextDailyConsumptions = dailyConsumptions;
      if (consumptionRes.ok) {
        const consumptionData = await consumptionRes.json();
        // The API returns most recent first, so we reverse it to display left-to-right (chronological) in trend
        nextDailyConsumptions = consumptionData.reverse();
        setDailyConsumptions(nextDailyConsumptions);
      }

      let nextStudentInfo = studentInfo;
      if (studentRes.ok) {
        const studentData = await studentRes.json();
        const resolvedCount = Number(studentData.studentCount ?? studentData.count ?? 200);
        const resolvedTodayRecorded = Boolean(studentData.todayRecorded ?? studentData.isToday);
        nextStudentInfo = {
          count: resolvedCount,
          studentCount: resolvedCount,
          todayRecorded: resolvedTodayRecorded,
          isToday: resolvedTodayRecorded,
          date: studentData.date || new Date().toLocaleDateString('sv').split(' ')[0],
          source: studentData.source || 'db',
          note: studentData.note || '',
        };
        setStudentInfo(nextStudentInfo);
        setQuickStudentCount(resolvedCount);
        setQuickStudentNote(studentData.note || '');
      }

      writeCache(getCacheKey(), {
        stats: nextStats,
        dailyConsumptions: nextDailyConsumptions,
        monthlyCategories: nextMonthlyCategories,
        periodTransactions: nextPeriodTransactions,
        studentInfo: nextStudentInfo,
        targetHpp: nextTargetHpp,
      });
    } catch (err) {
      console.error('Failed to fetch dashboard data', err);
    } finally {
      hasLoadedRef.current = true;
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  const handleQuickSaveStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (quickStudentCount <= 0) {
      alert('Jumlah santri harus lebih dari 0');
      return;
    }
    setQuickStudentSaving(true);
    try {
      const token = localStorage.getItem('myalbana_token');
      const targetDate = studentInfo.date || new Date().toLocaleDateString('sv').split(' ')[0];
      const targetCount = Number(quickStudentCount);

      const res = await fetch(`${API_URL}/api/keuangan/student-logs/daily`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          date: targetDate,
          studentCount: targetCount,
          count: targetCount,
          note: quickStudentNote
        })
      });

      if (res.ok) {
        setStudentInfo(prev => ({
          ...prev,
          count: targetCount,
          studentCount: targetCount,
          todayRecorded: true,
          isToday: true,
          note: quickStudentNote
        }));
        setShowQuickStudentModal(false);
        await fetchData(true);
      } else {
        const err = await res.json();
        alert(err.message || err.error || 'Gagal menyimpan jumlah santri');
      }
    } catch (error) {
      console.error('Save student count error', error);
      alert('Terjadi kesalahan koneksi');
    } finally {
      setQuickStudentSaving(false);
    }
  };

  useEffect(() => {
    const storedUser = localStorage.getItem('myalbana_user');
    const token = localStorage.getItem('myalbana_token');

    if (!storedUser || !token) {
      navigate('/login');
      return;
    }

    const userData = JSON.parse(storedUser);
    setUser(userData);

    fetchData();
  }, [navigate, filterType, customStartDate, customEndDate]);

  // Listen to global sync event (dari tombol Perbarui Data / Focus cooldown)
  useEffect(() => {
    const handleSync = () => {
      fetchData(true);
    };
    window.addEventListener('albana:sync-data', handleSync);
    return () => window.removeEventListener('albana:sync-data', handleSync);
  }, [filterType, customStartDate, customEndDate]);

  // Populate detail modal instantly from periodTransactions (fallback fetch only if missing)
  useEffect(() => {
    if (!showDetailModal) return;

    if (periodTransactions.length > 0 || hasLoadedRef.current) {
      setModalTransactions(periodTransactions);
      setModalLoading(false);
      return;
    }

    const fetchModalData = async () => {
      setModalLoading(true);
      try {
        const token = localStorage.getItem('myalbana_token');
        const headers = { Authorization: `Bearer ${token}` };
        const { startDate, endDate } = getFilterDates();
        const params = (startDate && endDate) ? `?startDate=${startDate}&endDate=${endDate}` : '';
        const res = await fetch(`${API_URL}/api/keuangan/transactions${params}`, { headers });
        if (res.ok) {
          const data = await res.json();
          setModalTransactions(data);
        }
      } catch (err) {
        console.error('Failed to fetch modal transactions', err);
      } finally {
        setModalLoading(false);
      }
    };

    fetchModalData();
  }, [showDetailModal, detailModalType, periodTransactions, filterType, customStartDate, customEndDate]);

  useEffect(() => {
    if (!showDetailModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowDetailModal(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showDetailModal]);

  if (!user) return (
    <div className="min-h-[60vh] bg-canvas flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 border-2 border-brand-solid border-t-transparent rounded-full motion-safe:animate-spin" />
        <p className="text-ink-muted font-medium text-sm">Memuat ringkasan…</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-full bg-canvas text-ink px-4 py-5 sm:px-6 md:px-8 md:py-6">
      <div className="max-w-[1440px] mx-auto space-y-5">
        {/* Page Header & Period Filter */}
        <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-1">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold text-ink tracking-tight leading-tight min-w-0 break-words">
                Assalamu’alaikum, {user.name}
              </h1>
              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-surface-subtle text-ink-secondary border border-line capitalize">
                {(user.role || 'user').replace(/_/g, ' ')}
              </span>
            </div>
            <p className="text-ink-secondary text-xs sm:text-sm">
              Ringkasan arus kas dan operasional Pondok Pesantren Burhan Albana
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-shrink-0">
            <div className="inline-flex items-center gap-1 bg-surface-subtle p-1 rounded-xl border border-line w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setFilterType('this_month')}
                className={cn(
                  'flex-1 sm:flex-none px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer',
                  filterType === 'this_month'
                    ? 'bg-surface text-ink shadow-2xs border border-line'
                    : 'text-ink-secondary hover:text-ink border border-transparent'
                )}
              >
                Bulan Ini
              </button>
              <button
                type="button"
                onClick={() => setFilterType('last_month')}
                className={cn(
                  'flex-1 sm:flex-none px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer',
                  filterType === 'last_month'
                    ? 'bg-surface text-ink shadow-2xs border border-line'
                    : 'text-ink-secondary hover:text-ink border border-transparent'
                )}
              >
                Bulan Lalu
              </button>
              <button
                type="button"
                onClick={() => setFilterType('custom')}
                className={cn(
                  'flex-1 sm:flex-none px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer',
                  filterType === 'custom'
                    ? 'bg-surface text-ink shadow-2xs border border-line'
                    : 'text-ink-secondary hover:text-ink border border-transparent'
                )}
              >
                Custom
              </button>
            </div>
          </div>
        </header>

        {filterType === 'custom' && (
          <div className="flex flex-wrap items-center gap-2.5 px-4 py-3 bg-surface border border-line rounded-xl">
            <span className="text-xs font-medium text-ink-secondary">Periode:</span>
            <input
              type="date"
              aria-label="Tanggal mulai"
              value={customStartDate}
              onChange={(e) => setCustomStartDate(e.target.value)}
              className="bg-canvas border border-line-strong rounded-lg px-3 py-1.5 text-xs font-medium text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 transition-colors"
            />
            <span className="text-xs text-ink-muted">s/d</span>
            <input
              type="date"
              aria-label="Tanggal selesai"
              value={customEndDate}
              onChange={(e) => setCustomEndDate(e.target.value)}
              className="bg-canvas border border-line-strong rounded-lg px-3 py-1.5 text-xs font-medium text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 transition-colors"
            />
          </div>
        )}

        {loading ? (
          <div className="space-y-5 motion-safe:animate-pulse">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-8 h-[168px] bg-surface-subtle border border-line rounded-2xl p-6" />
              <div className="lg:col-span-4 h-[168px] bg-surface border border-line rounded-2xl p-6" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-[132px] bg-surface border border-line rounded-2xl p-5 flex flex-col justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 bg-surface-subtle rounded-lg" />
                    <div className="w-24 h-3.5 bg-surface-subtle rounded" />
                  </div>
                  <div className="w-36 h-7 bg-surface-subtle rounded-lg" />
                  <div className="w-20 h-3 bg-surface-subtle rounded" />
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-7 h-[360px] bg-surface border border-line rounded-2xl p-6" />
              <div className="lg:col-span-5 h-[360px] bg-surface border border-line rounded-2xl p-6" />
            </div>

            <div className="h-[220px] bg-surface border border-line rounded-2xl p-6" />
          </div>
        ) : (
          <div className={cn('space-y-5 transition-opacity duration-200', isRefreshing && 'opacity-75')}>
            {/* Row 1: Saldo Terkonsolidasi & Santri Aktif (equal height, proportional 2:1) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              <button
                type="button"
                onClick={() => navigate('/dashboard/keuangan/dompet')}
                className="lg:col-span-8 text-left p-6 bg-emerald-50/80 hover:bg-emerald-50 active:bg-emerald-100/70 text-ink rounded-2xl border border-emerald-200/90 transition-colors flex flex-col justify-between min-h-[168px] cursor-pointer group"
                title="Klik untuk melihat daftar dompet dan rekening koran"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-brand-solid rounded-xl flex items-center justify-center text-brand-ink flex-shrink-0">
                      <Wallet size={19} aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-emerald-950 leading-tight">Saldo Saat Ini</p>
                      <p className="text-xs text-emerald-800/80 mt-0.5">Terkonsolidasi seluruh dompet pondok</p>
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-end justify-between gap-4 pt-4 border-t border-emerald-200/80">
                  <p className="text-3xl xl:text-[34px] font-bold tracking-tight text-emerald-950 tabular-nums leading-none">
                    {formatIDR(stats.balance)}
                  </p>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-solid group-hover:text-brand-hover whitespace-nowrap">
                    Buka Rekening Koran
                    <ArrowRight size={14} aria-hidden="true" className="transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </button>

              <div className="lg:col-span-4 p-6 bg-surface border border-line rounded-2xl flex flex-col justify-between min-h-[168px]">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 bg-surface-subtle text-ink-secondary border border-line rounded-xl flex items-center justify-center flex-shrink-0">
                      <Users size={17} aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink leading-tight truncate">Santri Aktif</p>
                      <p className="text-xs text-ink-muted mt-0.5 truncate">Basis kalkulasi dapur</p>
                    </div>
                  </div>
                  <span
                    className={cn(
                      'text-[11px] font-medium px-2 py-0.5 rounded-md whitespace-nowrap flex-shrink-0 border',
                      studentInfo.todayRecorded
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-amber-50 text-amber-800 border-amber-200'
                    )}
                  >
                    {studentInfo.todayRecorded ? 'Hari ini OK' : 'Belum update'}
                  </span>
                </div>

                <div className="mt-5 flex flex-wrap items-end justify-between gap-3 pt-4 border-t border-line">
                  <div>
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-3xl font-bold text-ink tracking-tight tabular-nums leading-none">
                        {studentInfo.count || 200}
                      </span>
                      <span className="text-xs font-medium text-ink-muted">santri</span>
                    </div>
                    <p className="text-[11px] text-ink-muted mt-1.5">
                      Target: <span className="font-semibold text-ink tabular-nums">{formatIDR(targetHpp)}</span> / hari
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {canWrite && (
                      <button
                        type="button"
                        onClick={() => {
                          setQuickStudentCount(studentInfo.count || 200);
                          setQuickStudentNote(studentInfo.note || '');
                          setShowQuickStudentModal(true);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-brand-solid hover:bg-brand-hover active:bg-brand-active text-brand-ink transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Edit3 size={12} aria-hidden="true" />
                        Ubah
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => navigate('/dashboard/keuangan/hpp')}
                      className="inline-flex items-center px-2.5 py-1.5 rounded-lg text-xs font-medium text-ink-secondary hover:text-ink hover:bg-surface-subtle transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Log HPP
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Row 2: 4 Proportional Cash-Flow Metric Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
              <button
                type="button"
                onClick={() => {
                  setDetailModalType('INCOME');
                  setShowDetailModal(true);
                }}
                className="text-left p-5 bg-surface border border-line rounded-2xl hover:border-line-strong hover:bg-surface-subtle/30 active:bg-surface-subtle/60 transition-colors flex flex-col justify-between min-h-[132px] cursor-pointer group"
                title="Klik untuk melihat rincian kategori pemasukan"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-100 flex items-center justify-center flex-shrink-0">
                      <ArrowUpRight size={16} aria-hidden="true" />
                    </div>
                    <span className="text-xs font-semibold text-ink-secondary truncate">Pemasukan</span>
                  </div>
                </div>
                <p className="text-xl xl:text-[22px] font-bold text-ink tracking-tight tabular-nums whitespace-nowrap mt-3">
                  {formatIDR(stats.income)}
                </p>
                <span className="text-[11px] font-medium text-ink-muted group-hover:text-brand-solid mt-2 inline-flex items-center gap-0.5 transition-colors">
                  Rincian kategori <ChevronRight size={13} aria-hidden="true" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setDetailModalType('KITCHEN_EXPENSE');
                  setShowDetailModal(true);
                }}
                className="text-left p-5 bg-surface border border-line rounded-2xl hover:border-line-strong hover:bg-surface-subtle/30 active:bg-surface-subtle/60 transition-colors flex flex-col justify-between min-h-[132px] cursor-pointer group"
                title="Klik untuk melihat rincian pengeluaran dapur"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 border border-amber-100 flex items-center justify-center flex-shrink-0">
                      <Soup size={16} aria-hidden="true" />
                    </div>
                    <span className="text-xs font-semibold text-ink-secondary truncate">Pengeluaran Dapur</span>
                  </div>
                </div>
                <p className="text-xl xl:text-[22px] font-bold text-ink tracking-tight tabular-nums whitespace-nowrap mt-3">
                  {formatIDR(stats.kitchenExpense)}
                </p>
                <span className="text-[11px] font-medium text-ink-muted group-hover:text-brand-solid mt-2 inline-flex items-center gap-0.5 transition-colors">
                  Rincian belanja <ChevronRight size={13} aria-hidden="true" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setDetailModalType('BENDAHARA_EXPENSE');
                  setShowDetailModal(true);
                }}
                className="text-left p-5 bg-surface border border-line rounded-2xl hover:border-line-strong hover:bg-surface-subtle/30 active:bg-surface-subtle/60 transition-colors flex flex-col justify-between min-h-[132px] cursor-pointer group"
                title="Klik untuk melihat rincian pengeluaran operasional"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-100 flex items-center justify-center flex-shrink-0">
                      <Zap size={16} aria-hidden="true" />
                    </div>
                    <span className="text-xs font-semibold text-ink-secondary truncate">Operasional</span>
                  </div>
                </div>
                <p className="text-xl xl:text-[22px] font-bold text-ink tracking-tight tabular-nums whitespace-nowrap mt-3">
                  {formatIDR(stats.bendaharaExpense)}
                </p>
                <span className="text-[11px] font-medium text-ink-muted group-hover:text-brand-solid mt-2 inline-flex items-center gap-0.5 transition-colors">
                  Rincian belanja <ChevronRight size={13} aria-hidden="true" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setDetailModalType('EXPENSE');
                  setShowDetailModal(true);
                }}
                className="text-left p-5 bg-surface border border-line rounded-2xl hover:border-line-strong hover:bg-surface-subtle/30 active:bg-surface-subtle/60 transition-colors flex flex-col justify-between min-h-[132px] cursor-pointer group"
                title="Klik untuk melihat rincian total pengeluaran"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-700 border border-rose-100 flex items-center justify-center flex-shrink-0">
                      <ArrowDownRight size={16} aria-hidden="true" />
                    </div>
                    <span className="text-xs font-semibold text-ink-secondary truncate">Total Pengeluaran</span>
                  </div>
                </div>
                <p className="text-xl xl:text-[22px] font-bold text-ink tracking-tight tabular-nums whitespace-nowrap mt-3">
                  {formatIDR(stats.expense)}
                </p>
                <span className="text-[11px] font-medium text-ink-muted group-hover:text-brand-solid mt-2 inline-flex items-center gap-0.5 transition-colors">
                  Rincian kategori <ChevronRight size={13} aria-hidden="true" />
                </span>
              </button>
            </div>

            {/* Row 3: 6-Month Cashflow Chart & Period Category Breakdown */}
            <CashflowInsights
              monthlyCategories={monthlyCategories}
              periodTransactions={periodTransactions}
              periodIncome={stats.income}
              periodExpense={stats.expense}
              onSelectCategoryType={(type) => {
                setDetailModalType(type);
                setShowDetailModal(true);
              }}
            />

            {/* Row 4: Efisiensi HPP Makanan Santri (Single Clean Ledger Panel) */}
            {(() => {
              const studentCount = studentInfo.count > 0 
                ? studentInfo.count 
                : (dailyConsumptions.length > 0 ? dailyConsumptions[dailyConsumptions.length - 1].studentCount : 200);
              const totalKitchenExpense = stats.kitchenExpense || 0;
              const filterDaysCount = getFilterDaysCount();
              const averageKitchenExpensePerDay = filterDaysCount > 0 ? totalKitchenExpense / filterDaysCount : 0;
              const averageHppPerSantriPerDay = studentCount > 0 ? averageKitchenExpensePerDay / studentCount : 0;
              const hppPerPorsi = averageHppPerSantriPerDay / 3;
              const overBudget = averageHppPerSantriPerDay > targetHpp;
              const pct = Math.min((averageHppPerSantriPerDay / targetHpp) * 100, 100);

              return (
                <section className="bg-surface border border-line rounded-2xl p-6">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-5 border-b border-line">
                    <div>
                      <h3 className="text-base font-bold text-ink tracking-tight leading-snug">
                        Efisiensi HPP Makanan Santri
                      </h3>
                      <p className="text-ink-secondary text-xs mt-0.5">
                        Kalkulasi otomatis biaya konsumsi dapur per santri aktif per hari (3x makan).
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={cn(
                          'text-[11px] px-2.5 py-1 rounded-md font-medium inline-flex items-center gap-1.5 border whitespace-nowrap',
                          studentInfo.todayRecorded
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        )}
                      >
                        {studentInfo.todayRecorded ? (
                          <CheckCircle2 size={13} aria-hidden="true" className="text-emerald-700" />
                        ) : (
                          <AlertCircle size={13} aria-hidden="true" className="text-amber-700" />
                        )}
                        {studentInfo.todayRecorded
                          ? `Santri hari ini: ${studentCount}`
                          : `Santri aktif: ${studentCount} (belum update)`}
                      </span>
                      {canWrite && (
                        <button
                          type="button"
                          onClick={() => {
                            setQuickStudentCount(studentCount);
                            setQuickStudentNote(studentInfo.note || '');
                            setShowQuickStudentModal(true);
                          }}
                          className="text-xs bg-brand-solid hover:bg-brand-hover active:bg-brand-active text-brand-ink font-semibold px-3 py-1.5 rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                        >
                          <Edit3 size={12} aria-hidden="true" />
                          Update Santri
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center py-5">
                    <div className="lg:col-span-4 lg:border-r lg:border-line lg:pr-6">
                      <p className="text-xs font-medium text-ink-secondary">
                        Rata-rata HPP / santri / hari
                      </p>
                      <p className="text-3xl font-bold text-ink tracking-tight tabular-nums mt-1.5">
                        {formatIDR(averageHppPerSantriPerDay)}
                      </p>
                      <p className="text-xs text-ink-muted mt-1">
                        ± <span className="font-semibold text-ink-secondary tabular-nums">{formatIDR(hppPerPorsi)}</span> / porsi makan
                      </p>
                    </div>

                    <div className="lg:col-span-8 space-y-3">
                      <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                        <span className="font-medium text-ink-secondary">Realisasi vs target efisiensi</span>
                        <span className="font-semibold text-ink tabular-nums">
                          {formatIDR(averageHppPerSantriPerDay)} / {formatIDR(targetHpp)}
                        </span>
                      </div>
                      <div className="w-full h-2.5 bg-surface-subtle rounded-full overflow-hidden">
                        <div
                          className={cn(
                            'h-full rounded-full transition-colors duration-500',
                            overBudget ? 'bg-rose-600' : 'bg-brand-solid'
                          )}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                        <p className="text-xs text-ink-secondary">
                          {overBudget
                            ? `Biaya makan melebihi target ${formatIDR(targetHpp)} per santri per hari.`
                            : `Biaya makan dalam batas target efisiensi (${formatIDR(targetHpp)} / hari).`}
                        </p>
                        <button
                          type="button"
                          onClick={() => navigate('/dashboard/keuangan/hpp')}
                          className="text-xs text-brand-solid hover:text-brand-hover font-semibold inline-flex items-center gap-1 hover:underline whitespace-nowrap cursor-pointer"
                        >
                          Buka Log Santri Lengkap
                          <ArrowRight size={13} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Flat Hairline Ledger Sub-Metrics */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-line pt-5 gap-y-4 lg:gap-y-0 lg:divide-x divide-line">
                    <div className="lg:pr-5">
                      <p className="text-[11px] font-medium text-ink-muted">Pengeluaran dapur</p>
                      <p className="text-base sm:text-lg font-bold text-ink tracking-tight tabular-nums mt-1">
                        {formatIDR(totalKitchenExpense)}
                      </p>
                    </div>
                    <div className="lg:px-5">
                      <p className="text-[11px] font-medium text-ink-muted">Rata-rata dapur / hari</p>
                      <p className="text-base sm:text-lg font-bold text-ink tracking-tight tabular-nums mt-1">
                        {formatIDR(averageKitchenExpensePerDay)}
                      </p>
                    </div>
                    <div className="lg:px-5">
                      <p className="text-[11px] font-medium text-ink-muted">HPP per porsi (3x)</p>
                      <p className="text-base sm:text-lg font-bold text-ink tracking-tight tabular-nums mt-1">
                        {formatIDR(hppPerPorsi)}
                      </p>
                    </div>
                    <div className="lg:pl-5">
                      <p className="text-[11px] font-medium text-ink-muted">Santri dihitung</p>
                      <p className="text-base sm:text-lg font-bold text-ink tracking-tight tabular-nums mt-1">
                        {studentCount} <span className="text-xs font-normal text-ink-muted">santri</span>
                      </p>
                    </div>
                  </div>
                </section>
              );
            })()}

          {/* Detail Breakdown Modal */}
          {showDetailModal && (() => {
            const { startDate, endDate } = getFilterDates();
            
            // 1. Filter out transfer categories
            const filteredTxs = modalTransactions.filter((tx: any) => {
              const isTransfer = ['OUT_TRANSFER', 'IN_TRANSFER', 'MUTASI_KELUAR', 'MUTASI_MASUK'].includes(tx.categoryId);
              if (isTransfer) return false;

              if (detailModalType === 'INCOME') {
                return tx.category?.type === 'INCOME';
              }
              if (detailModalType === 'EXPENSE') {
                return tx.category?.type === 'EXPENSE';
              }
              if (detailModalType === 'KITCHEN_EXPENSE') {
                const isKitchen = tx.walletId === 'petugas_dapur_1779030069109' || (tx.wallet?.name && tx.wallet.name.toUpperCase().includes('DAPUR'));
                return Boolean(isKitchen && tx.category?.type === 'EXPENSE');
              }
              if (detailModalType === 'BENDAHARA_EXPENSE') {
                const isBendahara = tx.walletId === 'bendahara_pondok_1779032698655' || (tx.wallet?.name && tx.wallet.name.toUpperCase().includes('BENDAHARA'));
                return Boolean(isBendahara && tx.category?.type === 'EXPENSE');
              }
              return false;
            });

            // 2. Sum up totals per category
            const categoryMap: Record<string, { id: string; name: string; type: string; total: number }> = {};
            let totalSum = 0;
            filteredTxs.forEach((tx: any) => {
              const catId = tx.categoryId || 'UNRESOLVED';
              const catName = tx.category?.name || 'Lain-lain';
              const catType = tx.category?.type || 'EXPENSE';
              const amount = Number(tx.amount) || 0;

              totalSum += amount;

              if (!categoryMap[catId]) {
                categoryMap[catId] = {
                  id: catId,
                  name: catName,
                  type: catType,
                  total: 0,
                };
              }
              categoryMap[catId].total += amount;
            });

            const categoryBreakdown = Object.values(categoryMap).sort((a, b) => b.total - a.total);

            const modalTitle = {
              'INCOME': 'Rincian Pemasukan Kategorial',
              'EXPENSE': 'Rincian Pengeluaran Kategorial',
              'KITCHEN_EXPENSE': 'Rincian Pengeluaran Kas Dapur',
              'BENDAHARA_EXPENSE': 'Rincian Pengeluaran Operasional'
            }[detailModalType];

            return (
              <div className="fixed inset-0 z-[70] flex flex-col md:items-center md:justify-center p-0 md:p-6 bg-slate-900/60 backdrop-blur-sm motion-safe:animate-in fade-in duration-200">
                <div className="bg-white w-full h-full md:h-auto md:max-h-[90vh] md:max-w-5xl rounded-none md:rounded-2xl shadow-xl flex flex-col overflow-hidden border-0 md:border border-line">
                  
                  {/* Modal Header */}
                  <div className="px-5 py-4 md:px-8 md:py-5 bg-white border-b border-slate-100 flex items-center justify-between flex-shrink-0 z-10 shadow-xs">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-black flex-shrink-0">
                        <Layers size={20} />
                      </div>
                      <div className="min-w-0">
                        <h2 className="text-base md:text-xl font-black text-slate-900 tracking-tight truncate">
                          {modalTitle}
                        </h2>
                        <p className="text-[11px] text-slate-400 font-medium truncate">
                          Periode: <span className="text-slate-700 font-bold">{startDate || 'Awal'}</span> s/d <span className="text-slate-700 font-bold">{endDate || 'Akhir'}</span>
                        </p>
                      </div>
                    </div>
                    <button 
                      onClick={() => setShowDetailModal(false)}
                      className="w-10 h-10 rounded-2xl hover:bg-slate-100 bg-slate-50 flex items-center justify-center transition-colors text-slate-500 flex-shrink-0"
                    >
                      <X size={20} />
                    </button>
                  </div>

                  {modalLoading ? (
                    <div className="flex-1 flex flex-col items-center justify-center py-20 text-slate-400 gap-4">
                      <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full motion-safe:animate-spin"></div>
                      <p className="font-semibold text-sm">Memuat rincian kas…</p>
                    </div>
                  ) : (
                    /* Unified Scroll Container */
                    <div className="flex-1 min-h-0 overflow-y-auto p-5 md:p-8 overscroll-contain space-y-6">
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                        
                        {/* Left Column: Category Breakdown Progress bars */}
                        <div className="lg:col-span-6 space-y-6 flex flex-col">
                          
                          {/* Total Sum Summary (AT THE TOP) */}
                          <div className="p-5 bg-slate-50 border border-slate-100 rounded-[24px] flex justify-between items-center flex-shrink-0">
                            <div>
                              <p className="text-slate-400 text-[10px] font-black">Total Nilai Akumulasi</p>
                              <h4 className="text-2xl font-black text-slate-900 mt-1">{formatIDR(totalSum)}</h4>
                            </div>
                          </div>

                          <div className="flex justify-between items-center pb-2 border-b border-slate-50 flex-shrink-0">
                            <h3 className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                              <Layers size={14} className="text-brand-solid" />
                              Distribusi Kategori
                            </h3>
                            <span className="text-[10px] bg-slate-100 text-slate-600 px-2.5 py-1 rounded-full font-bold">
                              {categoryBreakdown.length} Kategori Aktif
                            </span>
                          </div>

                          <div className="space-y-6">
                            {categoryBreakdown.length > 0 ? categoryBreakdown.map((cat) => {
                              const percentage = totalSum > 0 ? (cat.total / totalSum) * 100 : 0;
                              return (
                                <div key={cat.id} className="group transition-colors">
                                  <div className="flex justify-between text-xs sm:text-sm mb-2.5">
                                    <div className="flex items-center gap-2">
                                      <span className={cn("w-3 h-3 rounded-full shadow-sm", getCategoryColorClass(cat.id))} />
                                      <span className="text-slate-700 font-bold">{cat.name}</span>
                                    </div>
                                    <div className="text-right">
                                      <span className="text-slate-900 font-black">{formatIDR(cat.total)}</span>
                                      <span className="text-slate-400 font-bold text-[10px] ml-2">({percentage.toFixed(1)}%)</span>
                                    </div>
                                  </div>
                                  
                                  {/* Progress Bar */}
                                  <div className="w-full h-2.5 bg-slate-50 border border-slate-100 rounded-full overflow-hidden">
                                    <div 
                                      className={cn("h-full rounded-full transition-colors duration-500", (getCategoryColorClass(cat.id) || '').split(' ')[0])} 
                                      style={{ width: `${percentage}%` }}
                                    />
                                  </div>
                                </div>
                              );
                            }) : (
                              <div className="text-center py-16 text-slate-400 italic text-sm">
                                Tidak ada rincian kategorial pada periode ini.
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Right Column: Complete transactions list with notes grouped by category */}
                        <div className="lg:col-span-6 flex flex-col space-y-6">
                          <div className="pb-2 border-b border-slate-50 flex justify-between items-center flex-shrink-0">
                            <h3 className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                              <Info size={14} className="text-emerald-600" />
                              Detail Transaksi
                            </h3>
                            <span className="text-[10px] bg-slate-100 text-slate-600 px-2.5 py-1 rounded-full font-bold">
                              {filteredTxs.length} Catatan
                            </span>
                          </div>

                          <div className="space-y-6">
                            {categoryBreakdown.length > 0 ? (
                              categoryBreakdown.map((cat) => {
                                const catTxs = filteredTxs.filter((tx: any) => (tx.categoryId || 'UNRESOLVED') === cat.id);
                                if (catTxs.length === 0) return null;

                                return (
                                  <div key={cat.id} className="space-y-3">
                                    {/* Group Title with Category Name */}
                                    <div className="flex items-center justify-between bg-slate-50 border border-slate-100 px-4 py-2.5 rounded-2xl flex-shrink-0 shadow-sm">
                                      <div className="flex items-center gap-2">
                                        <span className={cn("w-2.5 h-2.5 rounded-full shadow-sm", getCategoryColorClass(cat.id))} />
                                        <span className="text-xs font-black text-slate-700">{cat.name}</span>
                                      </div>
                                      <span className="text-xs font-black text-slate-500">{formatIDR(cat.total)}</span>
                                    </div>

                                    {/* Transactions under this category */}
                                    <div className="space-y-2.5 pl-3 border-l-2 border-slate-100 ml-1">
                                      {catTxs.map((tx: any) => (
                                        <div key={tx.id} className="p-4 bg-white border border-slate-100 rounded-2xl hover:border-slate-200 transition-colors flex justify-between items-start gap-4 shadow-sm">
                                          <div className="space-y-1.5">
                                            <div className="flex items-center gap-2 flex-wrap">
                                              <span className="text-[10px] text-slate-400 font-bold">{tx.date}</span>
                                              {tx.wallet && (
                                                <span className="bg-slate-50 text-slate-500 border border-slate-100 px-2 py-0.5 rounded text-[8px] font-bold">
                                                  {tx.wallet.name}
                                                </span>
                                              )}
                                            </div>
                                            {tx.note && (
                                              <p className="text-xs text-slate-800 font-semibold leading-relaxed">{tx.note}</p>
                                            )}
                                          </div>
                                          <span className={cn(
                                            "text-sm font-black whitespace-nowrap",
                                            tx.category?.type === 'INCOME' ? "text-emerald-600" : "text-slate-900"
                                          )}>
                                            {tx.category?.type === 'INCOME' ? '+' : ''}{formatIDR(tx.amount)}
                                          </span>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                );
                              })
                            ) : (
                              <div className="text-center py-16 text-slate-400 italic text-sm">
                                Tidak ada catatan transaksi pada periode ini.
                              </div>
                            )}
                          </div>
                        </div>

                      </div>
                    </div>
                  )}

                  {/* Fixed Bottom Action Bar for Mobile */}
                  <div className="p-4 md:hidden bg-white border-t border-slate-100 flex items-center flex-shrink-0 z-10">
                    <button
                      type="button"
                      onClick={() => setShowDetailModal(false)}
                      className="w-full py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl font-bold transition-colors text-sm text-center active:scale-[0.99]"
                    >
                      Tutup
                    </button>
                  </div>

                </div>
              </div>
            );
          })()}

          {/* Quick Update Student Modal */}
          <QuickStudentModal
            isOpen={showQuickStudentModal}
            dateLabel={studentInfo.date || 'Hari ini'}
            count={quickStudentCount}
            note={quickStudentNote}
            saving={quickStudentSaving}
            onClose={() => setShowQuickStudentModal(false)}
            onChangeCount={setQuickStudentCount}
            onSetCount={setQuickStudentCount}
            onChangeNote={setQuickStudentNote}
            onSubmit={handleQuickSaveStudent}
          />
          </div>
      )}
      </div>
    </div>
  );
}

