import { useState, useEffect } from 'react';
import { 
  Users, 
  Plus, 
  Calendar, 
  Pencil, 
  Trash2, 
  CheckCircle2, 
  AlertCircle,
  X, 
  Utensils, 
  Soup, 
  Activity,
  Clock,
  Settings2,
  RefreshCw
} from 'lucide-react';
import { API_URL } from '../lib/config';
import { useAuth } from '../../contexts/AuthContext';
import { hasKeuanganWrite } from '../../utils/permissions';

type DailyStudentLog = {
  id: number;
  date: string;
  studentCount: number;
  note: string | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
};

export default function StudentsPage() {
  const { user } = useAuth();
  const canWrite = hasKeuanganWrite(user);
  const [logs, setLogs] = useState<DailyStudentLog[]>([]);
  const [todayDate, setTodayDate] = useState('');
  const [todayRecorded, setTodayRecorded] = useState(false);
  const [todayCount, setTodayCount] = useState<number>(200);
  const [todayNote, setTodayNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [kitchenExpenses, setKitchenExpenses] = useState<Record<string, number>>({});
  const [monthlyKitchenExpense, setMonthlyKitchenExpense] = useState<number | null>(null);

  // Quick Today Edit State
  const [syncingMyAlbana, setSyncingMyAlbana] = useState(false);

  const handleSyncFromMyAlbana = async () => {
    setSyncingMyAlbana(true);
    const token = localStorage.getItem('myalbana_token');
    try {
      const targetDate = todayDate || new Date().toLocaleDateString('sv').split(' ')[0];
      const previewRes = await fetch(`${API_URL}/api/keuangan/student-logs/myalbana-count`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!previewRes.ok) {
        const err = await previewRes.json().catch(() => ({}));
        alert(err.error || 'Gagal membaca jumlah santri aktif dari MyAlbana');
        return;
      }
      const { count } = await previewRes.json();
      if (!count || count <= 0) {
        alert('Jumlah santri aktif di kelas aktif MyAlbana masih 0.');
        return;
      }
      if (!confirm(`Sinkronkan jumlah santri aktif hari ini (${targetDate}) menjadi ${count} santri (berdasarkan kelas aktif MyAlbana)?`)) {
        return;
      }
      const res = await fetch(`${API_URL}/api/keuangan/student-logs/sync-myalbana`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ date: targetDate }),
      });
      if (res.ok) {
        setQuickCount(count);
        setQuickNote('Sinkron otomatis dari data santri aktif MyAlbana');
        setQuickSuccess(true);
        setTimeout(() => setQuickSuccess(false), 3000);
        await fetchData();
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err.error || 'Gagal menyinkronkan data santri');
      }
    } catch (err) {
      console.error('Sync MyAlbana failed:', err);
      alert('Terjadi kesalahan jaringan saat sinkronisasi');
    } finally {
      setSyncingMyAlbana(false);
    }
  };
  const [quickCount, setQuickCount] = useState<number>(200);
  const [quickNote, setQuickNote] = useState('');
  const [quickSaving, setQuickSaving] = useState(false);
  const [quickSuccess, setQuickSuccess] = useState(false);

  // Modal State for Add / Edit any date
  const [showModal, setShowModal] = useState(false);
  const [editingLog, setEditingLog] = useState<DailyStudentLog | null>(null);
  const [modalForm, setModalForm] = useState({
    date: new Date().toLocaleDateString('sv').split(' ')[0],
    studentCount: 200,
    note: ''
  });
  const [modalSaving, setModalSaving] = useState(false);

  // Configurable Target HPP State
  const [targetHpp, setTargetHpp] = useState(15000);
  const [showTargetModal, setShowTargetModal] = useState(false);
  const [tempTargetHpp, setTempTargetHpp] = useState(15000);
  const [targetSaving, setTargetSaving] = useState(false);

  // Period Filter
  const [filterMonth, setFilterMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });

  const formatIDR = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const fetchData = async (silent = false) => {
    if (!silent) setLoading(true);
    const token = localStorage.getItem('myalbana_token');
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    try {
      // 1. Fetch daily student logs
      const res = await fetch(`${API_URL}/api/keuangan/student-logs/daily?limit=100`, { headers });
      if (res.ok) {
        const data = await res.json();
        setLogs(data.logs || []);
        setTodayDate(data.todayDate || new Date().toLocaleDateString('sv').split(' ')[0]);
        setTodayRecorded(Boolean(data.todayRecorded ?? data.isToday));
        const resolvedTodayCount = Number(data.todayCount ?? data.studentCount ?? data.count ?? 200);
        setTodayCount(resolvedTodayCount);
        setQuickCount(resolvedTodayCount);

        const foundToday = (data.logs || []).find((l: DailyStudentLog) => l.date === (data.todayDate || new Date().toLocaleDateString('sv').split(' ')[0]));
        if (foundToday && foundToday.note) {
          setTodayNote(foundToday.note);
          setQuickNote(foundToday.note);
        }
      }

      // 2. Fetch daily kitchen expenses and cash-flow SSOT for selected month
      const [yearStr, mStr] = filterMonth.split('-');
      const lastDayOfMonth = new Date(parseInt(yearStr, 10), parseInt(mStr, 10), 0).getDate();
      const startOfMonth = `${filterMonth}-01`;
      const endOfMonth = `${filterMonth}-${String(lastDayOfMonth).padStart(2, '0')}`;

      const [txRes, targetRes, cashFlowRes] = await Promise.all([
        fetch(`${API_URL}/api/keuangan/transactions?startDate=${startOfMonth}&endDate=${endOfMonth}&limit=500`, { headers }),
        fetch(`${API_URL}/api/keuangan/student-logs/target-hpp`, { headers }).catch(() => null),
        fetch(`${API_URL}/api/keuangan/reports/cash-flow?startDate=${startOfMonth}&endDate=${endOfMonth}`, { headers }).catch(() => null)
      ]);

      if (cashFlowRes && cashFlowRes.ok) {
        const cfData = await cashFlowRes.json();
        const kExp = cfData.find((item: any) => item.type === 'KITCHEN_EXPENSE')?.total || 0;
        setMonthlyKitchenExpense(kExp);
      }

      if (txRes.ok) {
        const txs = await txRes.json();
        const expenseMap: Record<string, number> = {};
        txs.forEach((tx: any) => {
          const isKitchen = tx.walletId === 'petugas_dapur_1779030069109' || (tx.wallet?.name && tx.wallet.name.toUpperCase().includes('DAPUR'));
          // Exclude internal transfers/mutations from food cost
          const isExpense = tx.category?.type === 'EXPENSE' && tx.categoryId !== 'MUTASI_KELUAR' && tx.categoryId !== 'OUT_TRANSFER';
          if (isKitchen && isExpense && !tx.deletedAt) {
            expenseMap[tx.date] = (expenseMap[tx.date] || 0) + Number(tx.amount || 0);
          }
        });
        setKitchenExpenses(expenseMap);
      }

      // 3. Fetch configurable target HPP
      if (targetRes && targetRes.ok) {
        const tData = await targetRes.json();
        if (tData.targetHpp) {
          setTargetHpp(Number(tData.targetHpp));
          setTempTargetHpp(Number(tData.targetHpp));
        }
      }
    } catch (err) {
      console.error('Failed to load student data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveTargetHpp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tempTargetHpp || tempTargetHpp <= 0) {
      alert('Target HPP harus lebih dari 0');
      return;
    }
    setTargetSaving(true);
    const token = localStorage.getItem('myalbana_token');
    try {
      const res = await fetch(`${API_URL}/api/keuangan/student-logs/target-hpp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ targetHpp: Number(tempTargetHpp) })
      });
      if (res.ok) {
        setTargetHpp(Number(tempTargetHpp));
        setShowTargetModal(false);
      } else {
        const err = await res.json();
        alert(err.error || 'Gagal menyimpan target');
      }
    } catch (err) {
      console.error('Target save error:', err);
      alert('Terjadi kesalahan koneksi');
    } finally {
      setTargetSaving(false);
    }
  };

  useEffect(() => {
    fetchData();

    const handleSync = () => {
      fetchData(true);
    };
    window.addEventListener('albana:sync-data', handleSync);
    return () => window.removeEventListener('albana:sync-data', handleSync);
  }, [filterMonth]);

  // Quick Today Save
  const handleQuickSave = async () => {
    if (!quickCount || quickCount <= 0) {
      alert('Jumlah santri harus lebih dari 0');
      return;
    }
    setQuickSaving(true);
    const token = localStorage.getItem('myalbana_token');
    try {
      const res = await fetch(`${API_URL}/api/keuangan/student-logs/daily`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          date: todayDate || new Date().toLocaleDateString('sv').split(' ')[0],
          studentCount: Number(quickCount),
          count: Number(quickCount),
          note: quickNote
        })
      });
      if (res.ok) {
        setQuickSuccess(true);
        setTimeout(() => setQuickSuccess(false), 3000);
        await fetchData();
      } else {
        const err = await res.json();
        alert(err.error || 'Gagal menyimpan data');
      }
    } catch (err) {
      console.error('Save failed:', err);
      alert('Terjadi kesalahan jaringan');
    } finally {
      setQuickSaving(false);
    }
  };

  // Modal Submit
  const handleModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalForm.studentCount || modalForm.studentCount <= 0) {
      alert('Jumlah santri harus berupa angka positif');
      return;
    }
    setModalSaving(true);
    const token = localStorage.getItem('myalbana_token');
    try {
      const res = await fetch(`${API_URL}/api/keuangan/student-logs/daily`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          ...modalForm,
          studentCount: Number(modalForm.studentCount),
          count: Number(modalForm.studentCount)
        })
      });
      if (res.ok) {
        setShowModal(false);
        setEditingLog(null);
        fetchData();
      } else {
        const err = await res.json();
        alert(err.error || 'Gagal menyimpan data');
      }
    } catch (err) {
      console.error('Save failed:', err);
      alert('Terjadi kesalahan jaringan');
    } finally {
      setModalSaving(false);
    }
  };

  // Delete Log
  const handleDelete = async (id: number) => {
    if (!confirm('Hapus log jumlah santri ini?')) return;
    const token = localStorage.getItem('myalbana_token');
    try {
      const res = await fetch(`${API_URL}/api/keuangan/student-logs/daily/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        fetchData();
      }
    } catch (err) {
      console.error('Delete failed:', err);
    }
  };

  // Filter logs for selected month
  const filteredLogs = logs.filter(l => l.date.startsWith(filterMonth));

  // Elapsed calendar days in selected month (100% matched with Dashboard SSOT)
  const getElapsedDaysCount = (monthStr: string) => {
    const [yearStr, mStr] = monthStr.split('-');
    const year = parseInt(yearStr, 10);
    const month = parseInt(mStr, 10);
    const totalDaysInMonth = new Date(year, month, 0).getDate();

    const now = new Date();
    const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
    const nowWIB = new Date(utc + (7 * 3600000));
    const currentYear = nowWIB.getFullYear();
    const currentMonth = nowWIB.getMonth() + 1;
    const currentDay = nowWIB.getDate();

    if (year === currentYear && month === currentMonth) {
      return Math.max(1, currentDay);
    } else if (year < currentYear || (year === currentYear && month < currentMonth)) {
      return totalDaysInMonth;
    }
    return 1;
  };

  // Calculate Average Kitchen Expense & HPP
  const calculatedMonthExpense = Object.entries(kitchenExpenses)
    .filter(([date]) => date.startsWith(filterMonth))
    .reduce((sum, [, amt]) => sum + amt, 0);

  const totalMonthExpense = monthlyKitchenExpense !== null ? monthlyKitchenExpense : calculatedMonthExpense;

  const daysCount = getElapsedDaysCount(filterMonth);
  const avgDailyExpense = daysCount > 0 ? totalMonthExpense / daysCount : 0;
  const currentStudentCount = todayCount || 200;
  const avgHppDaily = currentStudentCount > 0 ? avgDailyExpense / currentStudentCount : 0;
  const avgHppPerMeal = avgHppDaily / 3; // 3x makan sehari

  return (
    <div className="min-h-full bg-canvas text-ink p-4 sm:p-6 md:p-7">
      <div className="max-w-[1440px] mx-auto space-y-5">
      
      {/* Top Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-ink tracking-tight">
            HPP &amp; Log Santri
          </h1>
          <p className="text-ink-secondary text-xs sm:text-sm mt-1">
            Catat jumlah santri aktif setiap hari dan pantau efisiensi biaya konsumsi per santri.
          </p>
        </div>

        {canWrite && (
          <div className="flex gap-2 w-full md:w-auto">
            <button
              type="button"
              onClick={() => {
                setEditingLog(null);
                setModalForm({
                  date: new Date().toLocaleDateString('sv').split(' ')[0],
                  studentCount: todayCount || 18,
                  note: ''
                });
                setShowModal(true);
              }}
              className="flex-1 md:flex-none min-h-[44px] px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold text-xs flex items-center justify-center gap-2 shadow-sm active:scale-95 transition-colors cursor-pointer"
            >
              <Plus size={16} /> Catat Tanggal Lain
            </button>
          </div>
        )}
      </div>

      {/* Hero Card: Today's Status & Quick Stepper (Light Emerald Theme matching MyAlbana) */}
      <div className="bg-white border border-line rounded-3xl p-5 sm:p-6 md:p-7 shadow-sm relative overflow-hidden">
        <div className="absolute -right-6 -bottom-6 text-emerald-600/5 pointer-events-none">
          <Users size={180} />
        </div>

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          
          {/* Status info */}
          <div className="lg:col-span-5 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1.5 border ${
                todayRecorded 
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                  : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}>
                {todayRecorded ? <CheckCircle2 size={13} /> : <AlertCircle size={13} />}
                {todayRecorded ? 'Sudah Dicatat Hari Ini' : 'Belum Diperbarui Hari Ini'}
              </span>
              <span className="text-ink-muted text-xs font-medium">
                {todayDate ? new Date(todayDate).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : 'Hari Ini'}
              </span>
            </div>

            <p className="text-ink-secondary text-xs font-medium">Jumlah santri aktif hari ini:</p>
            <div className="flex items-baseline gap-2">
              <h2 className="text-4xl md:text-5xl font-extrabold text-ink tracking-tight tabular-nums">{quickCount}</h2>
              <span className="text-emerald-700 text-base font-bold">Santri</span>
            </div>
            {todayNote && (
              <p className="text-ink-secondary text-xs bg-surface-subtle px-3 py-2 rounded-xl border border-line">
                {todayNote}
              </p>
            )}
          </div>

          {/* Quick interactive stepper */}
          {canWrite ? (
            <div className="lg:col-span-7 bg-emerald-50/45 p-4 sm:p-5 rounded-2xl border border-emerald-200/70 space-y-3.5 w-full max-w-full">
              <div className="flex flex-wrap justify-between items-center gap-2 text-xs">
                <span className="font-semibold text-ink">Ubah cepat jumlah santri hari ini</span>
                {quickSuccess && (
                  <span className="text-emerald-700 font-semibold text-xs flex items-center gap-1">
                    <CheckCircle2 size={14} /> Tersimpan sukses
                  </span>
                )}
              </div>

              {/* Steppers & Input */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full">
                <div className="flex items-center gap-2 justify-center sm:justify-start">
                  <button
                    type="button"
                    onClick={() => setQuickCount(prev => Math.max(1, prev - 1))}
                    className="w-11 h-11 rounded-xl bg-white hover:bg-emerald-50 text-ink border border-line font-bold text-xl active:scale-95 transition-colors flex items-center justify-center flex-shrink-0 cursor-pointer"
                    title="Kurangi 1"
                  >
                    -
                  </button>

                  <input
                    type="number"
                    min="1"
                    aria-label="Jumlah santri aktif hari ini"
                    value={quickCount}
                    onChange={(e) => setQuickCount(parseInt(e.target.value) || 0)}
                    className="w-24 sm:w-28 h-11 text-center bg-white text-ink border border-emerald-300 font-extrabold text-2xl rounded-xl outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 tabular-nums"
                  />

                  <button
                    type="button"
                    onClick={() => setQuickCount(prev => prev + 1)}
                    className="w-11 h-11 rounded-xl bg-white hover:bg-emerald-50 text-ink border border-line font-bold text-xl active:scale-95 transition-colors flex items-center justify-center flex-shrink-0 cursor-pointer"
                    title="Tambah 1"
                  >
                    +
                  </button>
                </div>

                <div className="flex items-center gap-1.5 justify-center sm:justify-start flex-wrap">
                  {[-10, -5, 5, 10].map((delta) => (
                    <button
                      key={delta}
                      type="button"
                      onClick={() => setQuickCount(prev => Math.max(1, prev + delta))}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white hover:bg-emerald-50 text-ink-secondary hover:text-emerald-700 border border-line font-semibold text-xs active:scale-95 transition-colors cursor-pointer"
                      title={delta > 0 ? `Tambah ${delta}` : `Kurangi ${Math.abs(delta)}`}
                    >
                      {delta > 0 ? `+${delta}` : delta}
                    </button>
                  ))}
                </div>
              </div>

              {/* Note (full width) */}
              <div className="space-y-2.5 pt-0.5">
                <input
                  type="text"
                  value={quickNote}
                  onChange={(e) => setQuickNote(e.target.value)}
                  placeholder="Catatan hari ini (opsional, cth: 2 santri izin pulang)..."
                  className="w-full px-3.5 py-2.5 bg-white border border-line rounded-xl text-xs text-ink placeholder:text-ink-muted outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
                <div className="flex flex-col sm:flex-row gap-2 sm:justify-end">
                  <button
                    type="button"
                    onClick={handleSyncFromMyAlbana}
                    disabled={syncingMyAlbana || quickSaving}
                    className="min-h-[42px] px-4 py-2 bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl font-semibold text-xs transition-colors active:scale-95 disabled:opacity-50 whitespace-nowrap flex items-center justify-center gap-1.5 cursor-pointer"
                    title="Ambil jumlah santri dari kelas aktif MyAlbana"
                  >
                    <RefreshCw size={13} className={syncingMyAlbana ? 'animate-spin' : ''} />
                    {syncingMyAlbana ? 'Menarik...' : 'Tarik dari MyAlbana'}
                  </button>
                  <button
                    type="button"
                    onClick={handleQuickSave}
                    disabled={quickSaving}
                    className="min-h-[42px] px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold text-xs transition-colors shadow-sm active:scale-95 disabled:opacity-50 whitespace-nowrap cursor-pointer"
                  >
                    {quickSaving ? 'Menyimpan...' : 'Simpan Hari Ini'}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="lg:col-span-7 bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5 text-xs text-slate-600">
              Mode akses <strong>baca saja</strong>. Hubungi admin keuangan penuh untuk memperbarui log santri atau target HPP.
            </div>
          )}

        </div>
      </div>

      {/* HPP KPI Analytics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* HPP Daily */}
        <div className="p-5 bg-white border border-slate-200 rounded-[24px] shadow-sm relative overflow-hidden">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-[10px] font-black text-slate-400">RATA-RATA HPP HARIAN</p>
              <h3 className={`text-2xl font-black mt-1 tracking-tight ${
                avgHppDaily > targetHpp ? 'text-rose-600' : 'text-emerald-600'
              }`}>
                {formatIDR(avgHppDaily)}
              </h3>
              <p className="text-[10px] text-slate-400 font-semibold mt-0.5">per Santri / Hari</p>
            </div>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
              avgHppDaily > targetHpp ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'
            }`}>
              <Utensils size={18} />
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-[10px]">
            <span className="text-slate-500 font-bold">Target Pondok:</span>
            {canWrite ? (
              <button
                type="button"
                onClick={() => {
                  setTempTargetHpp(targetHpp);
                  setShowTargetModal(true);
                }}
                className="inline-flex items-center gap-1 font-black text-indigo-600 bg-indigo-50 hover:bg-indigo-100 px-2 py-0.5 rounded-lg transition-colors border border-indigo-200/50 cursor-pointer"
                title="Klik untuk ubah target HPP harian"
              >
                <span>{formatIDR(targetHpp)} / hari</span>
                <Settings2 size={11} className="text-indigo-500" />
              </button>
            ) : (
              <span className="font-black text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-lg border border-indigo-200/50">
                {formatIDR(targetHpp)} / hari
              </span>
            )}
          </div>
        </div>

        {/* HPP Per Meal */}
        <div className="p-5 bg-white border border-slate-200 rounded-[24px] shadow-sm relative overflow-hidden">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-[10px] font-black text-slate-400">HPP PER PORSI MAKAN</p>
              <h3 className="text-2xl font-black text-indigo-950 mt-1 tracking-tight">
                {formatIDR(avgHppPerMeal)}
              </h3>
              <p className="text-[10px] text-slate-400 font-semibold mt-0.5">per Porsi (3x Makan Sehari)</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Soup size={18} />
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-[10px]">
            <span className="text-slate-500 font-bold">Pagi, Siang & Malam:</span>
            <span className="font-black text-indigo-700">3 Porsi / Hari</span>
          </div>
        </div>

        {/* Total Kitchen Expense */}
        <div className="p-5 bg-white border border-slate-200 rounded-[24px] shadow-sm relative overflow-hidden">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-[10px] font-black text-slate-400">PENGELUARAN DAPUR</p>
              <h3 className="text-2xl font-black text-slate-900 mt-1 tracking-tight">
                {formatIDR(totalMonthExpense)}
              </h3>
              <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Periode {filterMonth}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
              <Activity size={18} />
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-[10px]">
            <span className="text-slate-500 font-bold">Rata-rata Harian:</span>
            <span className="font-black text-slate-900">{formatIDR(avgDailyExpense)}</span>
          </div>
        </div>

        {/* Efficiency Gauge */}
        <div className="p-5 bg-white border border-slate-200 rounded-[24px] shadow-sm relative overflow-hidden flex flex-col justify-between">
          <div>
            <p className="text-[11px] font-semibold text-slate-500">Status Efisiensi Pangan</p>
            <div className="flex items-center gap-2 mt-2">
              <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                avgHppDaily <= targetHpp * 0.85
                  ? 'bg-emerald-100 text-emerald-800'
                  : avgHppDaily <= targetHpp
                  ? 'bg-blue-100 text-blue-800'
                  : 'bg-rose-100 text-rose-800'
              }`}>
                {avgHppDaily <= targetHpp * 0.85 
                  ? 'Sangat Hemat' 
                  : avgHppDaily <= targetHpp 
                  ? 'Sesuai Target' 
                  : 'Melebihi Target'}
              </span>
            </div>
          </div>

          <div className="space-y-1.5 mt-3">
            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div 
                className={`h-full rounded-full transition-colors ${
                  avgHppDaily > targetHpp ? 'bg-rose-500' : 'bg-emerald-500'
                }`}
                style={{ width: `${Math.min((avgHppDaily / targetHpp) * 100, 100)}%` }}
              />
            </div>
            <p className="text-[9px] text-slate-400 font-bold text-right">
              {targetHpp > 0 ? ((avgHppDaily / targetHpp) * 100).toFixed(0) : 0}% dari target {formatIDR(targetHpp)}
            </p>
          </div>
        </div>

      </div>

      {/* Log Santri Harian Table Section */}
      <div className="bg-white border border-slate-200 rounded-[32px] p-6 md:p-8 shadow-sm space-y-4">
        
        {/* Table Filter & Sub-header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div>
            <h3 className="text-lg font-black text-slate-900 tracking-tight flex items-center gap-2">
              <Calendar size={18} className="text-emerald-600" /> Riwayat Log Santri Harian
            </h3>
            <p className="text-slate-400 text-xs font-medium">Rekap kehadiran santri dan HPP belanja dapur per tanggal.</p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-500">Pilih Bulan:</span>
            <input
              type="month"
              value={filterMonth}
              onChange={(e) => setFilterMonth(e.target.value)}
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400 gap-3">
            <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full motion-safe:animate-spin"></div>
            <p className="text-xs font-bold tracking-wide">Memuat riwayat log santri…</p>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-400 gap-3 text-center">
            <div className="w-14 h-14 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-300">
              <Users size={28} />
            </div>
            <p className="text-sm font-bold text-slate-600">Belum ada catatan log santri pada bulan {filterMonth}</p>
            <p className="text-xs text-slate-400 max-w-sm">
              Klik tombol “Catat Tanggal Lain” atau simpan jumlah santri hari ini di atas untuk mulai mencatat.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto rounded-2xl border border-slate-200">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-[11px] font-bold">
                    <th className="py-3.5 px-4 w-12 text-center">No</th>
                    <th className="py-3.5 px-4 w-32">Tanggal</th>
                    <th className="py-3.5 px-4 w-36 text-center">Jumlah Santri</th>
                    <th className="py-3.5 px-4 w-40 text-right">Biaya Dapur</th>
                    <th className="py-3.5 px-4 w-36 text-right">HPP / Santri</th>
                    <th className="py-3.5 px-4">Keterangan / Catatan</th>
                    <th className="py-3.5 px-4 w-24 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs font-semibold text-slate-700">
                  {filteredLogs.map((log, idx) => {
                    const kitchenCost = kitchenExpenses[log.date] || 0;
                    const hppDay = log.studentCount > 0 && kitchenCost > 0 ? kitchenCost / log.studentCount : 0;
                    const isToday = log.date === todayDate;

                    return (
                      <tr key={log.id} className={`hover:bg-slate-50 transition-colors ${isToday ? 'bg-emerald-50/40' : ''}`}>
                        <td className="py-3.5 px-4 text-center text-slate-400 text-[11px] font-bold">
                          {idx + 1}
                        </td>
                        <td className="py-3.5 px-4 font-bold text-slate-900 whitespace-nowrap">
                          {log.date}
                          {isToday && (
                            <span className="ml-1.5 bg-emerald-100 text-emerald-800 text-[8px] font-black px-1.5 py-0.2 rounded">
                              HARI INI
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-center font-black text-slate-900 text-sm">
                          {log.studentCount} <span className="text-[10px] font-normal text-slate-400">Santri</span>
                        </td>
                        <td className="py-3.5 px-4 text-right font-black text-slate-800 whitespace-nowrap">
                          {kitchenCost > 0 ? formatIDR(kitchenCost) : <span className="text-slate-300">-</span>}
                        </td>
                        <td className="py-3.5 px-4 text-right font-black whitespace-nowrap">
                          {hppDay > 0 ? (
                            <span className={hppDay > targetHpp ? 'text-rose-600' : 'text-emerald-600'}>
                              {formatIDR(hppDay)}
                            </span>
                          ) : isToday ? (
                            <span className="text-indigo-600 text-xs font-black">
                              ± {formatIDR(avgHppDaily)} <span className="text-[9px] text-slate-400 font-bold">(Estimasi)</span>
                            </span>
                          ) : (
                            <span className="text-slate-300 text-xs font-normal">Rp 0</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-slate-500 font-medium">
                          {log.note || <span className="text-slate-300 italic">Tidak ada catatan</span>}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          {canWrite ? (
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingLog(log);
                                  setModalForm({
                                    date: log.date,
                                    studentCount: log.studentCount,
                                    note: log.note || ''
                                  });
                                  setShowModal(true);
                                }}
                                className="p-1.5 text-slate-400 hover:text-emerald-600 rounded-lg hover:bg-slate-100 transition-colors"
                                title="Edit Log"
                              >
                                <Pencil size={15} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(log.id)}
                                className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-100 transition-colors"
                                title="Hapus Log"
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-400">-</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden space-y-2.5">
              {filteredLogs.map((log) => {
                const kitchenCost = kitchenExpenses[log.date] || 0;
                const hppDay = log.studentCount > 0 && kitchenCost > 0 ? kitchenCost / log.studentCount : 0;
                const isToday = log.date === todayDate;

                return (
                  <div key={log.id} className={`p-4 rounded-2xl border shadow-sm space-y-2.5 ${
                    isToday ? 'bg-emerald-50/40 border-emerald-200' : 'bg-white border-slate-200'
                  }`}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-900 flex items-center gap-1.5">
                        <Clock size={13} className="text-emerald-600" /> {log.date}
                        {isToday && (
                          <span className="bg-emerald-600 text-white text-[8px] font-black px-1.5 py-0.2 rounded">
                            HARI INI
                          </span>
                        )}
                      </span>
                      {canWrite && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingLog(log);
                              setModalForm({
                                date: log.date,
                                studentCount: log.studentCount,
                                note: log.note || ''
                              });
                              setShowModal(true);
                            }}
                            className="p-1 text-slate-400 hover:text-emerald-600 rounded"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(log.id)}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100">
                      <div>
                        <span className="text-[10px] text-slate-400 font-bold block">JUMLAH SANTRI:</span>
                        <span className="font-black text-slate-900 text-base">{log.studentCount} Santri</span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 font-bold block">HPP / SANTRI:</span>
                        {hppDay > 0 ? (
                          <span className={`font-black text-sm ${hppDay > targetHpp ? 'text-rose-600' : 'text-emerald-600'}`}>
                            {formatIDR(hppDay)}
                          </span>
                        ) : isToday ? (
                          <div>
                            <span className={`font-black text-sm ${avgHppDaily > targetHpp ? 'text-rose-600' : 'text-emerald-600'}`}>
                              ± {formatIDR(avgHppDaily)}
                            </span>
                            <span className="text-[9px] text-slate-400 font-bold block">Estimasi Rata-rata</span>
                          </div>
                        ) : (
                          <div>
                            <span className="font-bold text-xs text-slate-400">Rp 0</span>
                            <span className="text-[9px] text-slate-400 font-medium block">Tanpa Belanja</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {kitchenCost > 0 && (
                      <div className="text-[11px] text-slate-500 font-medium flex justify-between">
                        <span>Biaya Dapur:</span>
                        <span className="font-bold text-slate-800">{formatIDR(kitchenCost)}</span>
                      </div>
                    )}

                    {log.note && (
                      <p className="text-[11px] text-slate-500 italic bg-slate-50 p-2 rounded-xl">
                        "{log.note}"
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}

      </div>

      {/* Modal Add / Edit Log */}
      {showModal && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md motion-safe:animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-md rounded-[32px] p-6 md:p-8 shadow-2xl border border-slate-100 motion-safe:animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="text-xl font-black text-slate-900 tracking-tight">
                  {editingLog ? 'Edit Jumlah Santri' : 'Catat Jumlah Santri'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-2 text-slate-400 hover:text-slate-900 rounded-xl transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleModalSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 ml-1">
                  Tanggal
                </label>
                <input
                  type="date"
                  value={modalForm.date}
                  onChange={(e) => setModalForm({ ...modalForm, date: e.target.value })}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:ring-2 focus:ring-emerald-500/20"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 ml-1">
                  Jumlah Santri (Makan/Hadir)
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setModalForm(prev => ({ ...prev, studentCount: Math.max(1, prev.studentCount - 5) }))}
                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-black"
                  >
                    -5
                  </button>
                  <input
                    type="number"
                    min="1"
                    value={modalForm.studentCount}
                    onChange={(e) => setModalForm({ ...modalForm, studentCount: parseInt(e.target.value) || 0 })}
                    className="flex-1 text-center py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xl font-black text-emerald-600 outline-none focus:ring-2 focus:ring-emerald-500/20"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setModalForm(prev => ({ ...prev, studentCount: prev.studentCount + 5 }))}
                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-black"
                  >
                    +5
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 ml-1">
                  Catatan Tambahan (Opsional)
                </label>
                <textarea
                  value={modalForm.note}
                  onChange={(e) => setModalForm({ ...modalForm, note: e.target.value })}
                  placeholder="Contoh: 10 santri mukim baru datang, 5 izin sakit..."
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 outline-none focus:ring-2 focus:ring-emerald-500/20 h-20 resize-none"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={modalSaving}
                  className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-xs transition-colors shadow-md shadow-emerald-600/20 disabled:opacity-50"
                >
                  {modalSaving ? 'Menyimpan...' : 'Simpan Log'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Atur Target HPP Harian */}
      {showTargetModal && (
        <div className="fixed inset-0 z-[70] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-[28px] p-6 shadow-2xl border border-slate-100 motion-safe:animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Settings2 size={18} />
                </div>
                <div>
                  <h3 className="font-black text-sm text-slate-900">Target HPP Pondok</h3>
                  <p className="text-[10px] text-slate-400 font-bold">Batas Konsumsi Santri/Hari</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowTargetModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveTargetHpp} className="space-y-4 pt-4">
              <div>
                <label className="text-[10px] font-black text-slate-400 block mb-1.5">
                  Preset Cepat
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[12000, 15000, 17500, 20000].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setTempTargetHpp(val)}
                      className={`py-2 px-3 rounded-xl text-xs font-black border transition-colors ${
                        tempTargetHpp === val
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-600/20'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {formatIDR(val)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 ml-1">
                  Nominal Target (Rp / Hari)
                </label>
                <input
                  type="number"
                  min="1000"
                  step="500"
                  value={tempTargetHpp}
                  onChange={(e) => setTempTargetHpp(parseInt(e.target.value) || 0)}
                  className="w-full text-center py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xl font-black text-indigo-600 outline-none focus:ring-2 focus:ring-indigo-500/20"
                  required
                />
                <p className="text-[10px] text-slate-400 text-center font-medium">
                  {formatIDR(tempTargetHpp)} per santri / hari (~{formatIDR(Math.round(tempTargetHpp / 3))} per porsi)
                </p>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowTargetModal(false)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={targetSaving}
                  className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold text-xs transition-colors shadow-md shadow-indigo-600/20 disabled:opacity-50"
                >
                  {targetSaving ? 'Menyimpan...' : 'Simpan Target'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      </div>
    </div>
  );
}

