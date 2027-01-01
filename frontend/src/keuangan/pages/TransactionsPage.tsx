import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Receipt, 
  Search, 
  Filter, 
  ArrowUpRight, 
  ArrowDownRight,
  FileText,
  Calendar,
  Tag,
  UploadCloud,
  CheckCircle2,
  X,
  Wallet,
  Edit3,
  Trash2,
  ShoppingBag,
  ArrowLeftRight,
  Table,
  LayoutGrid,
  User
} from 'lucide-react';
import { API_URL } from '../lib/config';
import { useAuth } from '../../contexts/AuthContext';
import { hasKeuanganWrite } from '../../utils/permissions';
import { readCache, writeCache } from '../lib/cache';
import { cn, formatThousands, stripNonDigits } from '../lib/utils';
import KwitansiModal from '../components/KwitansiModal';
import FoodLogsBreakdown from '../components/transactions/FoodLogsBreakdown';
import MultiCategoryItemsEditor from '../components/transactions/MultiCategoryItemsEditor';
import BudgetRemainingHint from '../components/transactions/BudgetRemainingHint';
import { type KwitansiData } from '../lib/kwitansiPdfGenerator';
import type { Transaction, Category, Wallet as WalletType, ItemInput } from '../types/transactions';

function cleanTxNote(note?: string | null): string {
  if (!note) return '';
  return note
    .replace(/^\[TRF-[A-Z0-9-]+\]\s*/i, '')
    .replace(/^\[(?:SALDO AWAL|PENYESUAIAN SALDO)\]\s*/i, '')
    .trim();
}

export default function TransactionsPage() {
  const { user } = useAuth();
  const canWrite = hasKeuanganWrite(user);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [wallets, setWallets] = useState<WalletType[]>([]);
  const [presetFoodItems, setPresetFoodItems] = useState<any[]>([]);
  const [presetUnits, setPresetUnits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [transactionType, setTransactionType] = useState<'INCOME' | 'EXPENSE' | 'MUTASI'>('EXPENSE');
  const [, setTargetWalletId] = useState('');

  // Items breakdown state inside transaction modal
  const [items, setItems] = useState<ItemInput[]>([]);
  const [showItemsBreakdown, setShowItemsBreakdown] = useState(false);

  // Date Filter States (Consistent with Dashboard)
  const [filterType, setFilterType] = useState('this_month'); // 'this_month', 'last_month', 'custom'
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');

  // Interactive Search & Advanced Filter Panel States
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('');
  const [selectedWalletFilter, setSelectedWalletFilter] = useState('');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState('');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('cards');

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

  // Live computed list of transactions applying all filters
  const filteredTransactions = transactions.filter(tx => {
    // 1. Search Query (matches category name, wallet name, note, or food item names)
    const matchesSearch = searchQuery === '' ||
      tx.category.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (tx.wallet && tx.wallet.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (tx.note && tx.note.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (tx.foodLogs && tx.foodLogs.some(f => 
        (f.foodItem?.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (f.note || '').toLowerCase().includes(searchQuery.toLowerCase())
      ));

    // 2. Category Filter
    const matchesCategory = selectedCategoryFilter === '' || tx.category.id === selectedCategoryFilter;

    // 3. Wallet Filter
    const matchesWallet = selectedWalletFilter === '' || (tx.wallet && tx.wallet.id === selectedWalletFilter);

    // 4. Type Filter (Inflow, Outflow, or Mutasi)
    let matchesType = true;
    if (selectedTypeFilter === 'MUTASI') {
      matchesType = tx.category.id === 'MUTASI_KELUAR' || tx.category.id === 'MUTASI_MASUK';
    } else if (selectedTypeFilter === 'INCOME') {
      matchesType = tx.category.type === 'INCOME' && tx.category.id !== 'MUTASI_MASUK';
    } else if (selectedTypeFilter === 'EXPENSE') {
      matchesType = tx.category.type === 'EXPENSE' && tx.category.id !== 'MUTASI_KELUAR';
    }

    return matchesSearch && matchesCategory && matchesWallet && matchesType;
  }).sort((a, b) => {
    // Urutkan sesuai urutan input transaksi (input terbaru berada di paling atas)
    return Number(b.id) - Number(a.id);
  });

  const handleTransactionTypeChange = (type: 'INCOME' | 'EXPENSE' | 'MUTASI') => {
    setTransactionType(type);
    setFormData(prev => ({ ...prev, categoryId: '', source: '' }));
    setTargetWalletId('');
  };

  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    categoryId: '',
    walletId: '',
    amount: '',
    note: '',
    source: '',
    receiptKey: '',
    days: '1',
  });

  const [kwitansiModalOpen, setKwitansiModalOpen] = useState(false);
  const [selectedKwitansiData, setSelectedKwitansiData] = useState<KwitansiData | null>(null);

  const openKwitansi = (tx: Transaction) => {
    setSelectedKwitansiData({
      id: tx.id,
      date: tx.date,
      amount: tx.amount,
      source: tx.source || (tx.category.type === 'INCOME' ? 'Donatur / Pihak Penyetor' : ''),
      categoryName: tx.category.name,
      walletName: tx.wallet?.name || 'Kas Utama',
      note: tx.note,
      createdBy: tx.createdBy || 'Bendahara Pondok',
    });
    setKwitansiModalOpen(true);
  };

  const fetchData = async (silent = false) => {
    if (filterType === 'custom' && (!customStartDate || !customEndDate)) {
      return;
    }

    const { startDate, endDate } = getFilterDates();
    const txCacheKey = `tx:${filterType}:${startDate}:${endDate}`;
    const refCacheKey = 'tx_refs';

    if (!silent) {
      const cachedTx = readCache<Transaction[]>(txCacheKey);
      const cachedRefs = readCache<{
        categories: any[];
        wallets: any[];
        foodItems: any[];
        units: any[];
      }>(refCacheKey);

      if (cachedTx) {
        setTransactions(cachedTx);
        setLoading(false);
      }
      if (cachedRefs) {
        setCategories(cachedRefs.categories || []);
        setWallets(cachedRefs.wallets || []);
        setPresetFoodItems(cachedRefs.foodItems || []);
        setPresetUnits(cachedRefs.units || []);
      }
    }

    setFetchError(null);
    try {
      const headers = { Authorization: `Bearer ${localStorage.getItem('myalbana_token')}` };
      const params = (startDate && endDate) ? `?startDate=${startDate}&endDate=${endDate}` : '';

      const [txRes, catRes, walRes, foodItemsRes, unitsRes] = await Promise.all([
        fetch(`${API_URL}/api/keuangan/transactions${params}`, { headers }),
        fetch(`${API_URL}/api/keuangan/categories`, { headers }),
        fetch(`${API_URL}/api/keuangan/wallets`, { headers }),
        fetch(`${API_URL}/api/keuangan/food/items`, { headers }),
        fetch(`${API_URL}/api/keuangan/food/units`, { headers }),
      ]);

      if (!txRes.ok || !catRes.ok || !walRes.ok) {
        throw new Error('Gagal memuat data transaksi dari server');
      }

      const txData = await txRes.json().catch(() => []);
      const catData = await catRes.json().catch(() => []);
      const walData = await walRes.json().catch(() => []);
      const foodItemsData = foodItemsRes.ok ? await foodItemsRes.json().catch(() => []) : [];
      const unitsData = unitsRes.ok ? await unitsRes.json().catch(() => []) : [];

      const safeTx = Array.isArray(txData) ? txData : [];
      const safeCat = (Array.isArray(catData) ? catData : []).filter((c: any) => c && c.isActive !== false);
      const safeWal = Array.isArray(walData) ? walData : [];
      const safeFood = Array.isArray(foodItemsData) ? foodItemsData : [];
      const safeUnits = Array.isArray(unitsData) ? unitsData : [];

      setTransactions(safeTx);
      setCategories(safeCat);
      setWallets(safeWal);
      setPresetFoodItems(safeFood);
      setPresetUnits(safeUnits);

      writeCache(txCacheKey, safeTx);
      writeCache(refCacheKey, {
        categories: safeCat,
        wallets: safeWal,
        foodItems: safeFood,
        units: safeUnits,
      });
    } catch (err: any) {
      console.error('Failed to fetch transactions data:', err);
      setFetchError(err?.message || 'Gagal terhubung ke server. Periksa koneksi internet Anda.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [filterType, customStartDate, customEndDate]);

  // Listen to global sync event (dari tombol Perbarui Data / Focus cooldown)
  useEffect(() => {
    const handleSync = () => {
      fetchData(true);
    };
    window.addEventListener('albana:sync-data', handleSync);
    return () => window.removeEventListener('albana:sync-data', handleSync);
  }, [filterType, customStartDate, customEndDate]);

  useEffect(() => {
    if (!showModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowModal(false);
        setEditingTransaction(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showModal]);

  // Deteksi kategori Belanja Lauk
  const isLaukCategory = (catId: string) => {
    const selectedCat = categories.find(c => c.id === catId);
    if (!selectedCat) return false;
    const idUpper = (selectedCat.id || '').toUpperCase();
    const nameLower = (selectedCat.name || '').toLowerCase();
    return idUpper === 'OUT_BELANJA_LAUK' || (nameLower.includes('lauk') && Boolean(selectedCat.isInventory));
  };

  // Deteksi kategori Belanja Sayur
  const isSayurCategory = (catId: string) => {
    const selectedCat = categories.find(c => c.id === catId);
    if (!selectedCat) return false;
    const idUpper = (selectedCat.id || '').toUpperCase();
    const nameLower = (selectedCat.name || '').toLowerCase();
    return idUpper === 'OUT_BELANJA_SAYUR' || (nameLower.includes('sayur') && Boolean(selectedCat.isInventory));
  };

  // Deteksi kategori Belanja Bumbu
  const isBumbuCategory = (catId: string) => {
    const selectedCat = categories.find(c => c.id === catId);
    if (!selectedCat) return false;
    const idUpper = (selectedCat.id || '').toUpperCase();
    const nameLower = (selectedCat.name || '').toLowerCase();
    return idUpper === 'OUT_BELANJA_BUMBU' || (nameLower.includes('bumbu') && Boolean(selectedCat.isInventory));
  };

  // Deteksi kategori Belanja Dapur / Pasar / Multi-Kategori (Khusus Bahan Pangan Dapur: Lauk, Sayur, Bumbu, Pasar Multi)
  const isBelanjaCategory = (catId: string) => {
    const selectedCat = categories.find(c => c.id === catId);
    if (!selectedCat) return false;

    const idUpper = (selectedCat.id || '').toUpperCase();
    const nameLower = (selectedCat.name || '').toLowerCase();

    // Pengecualian eksplisit: Gas dan Minyak BUKAN belanja multi-kategori pasar
    if (idUpper === 'OUT_BELI_GAS' || nameLower.includes('gas') || idUpper === 'OUT_BELANJA_MINYAK_SAYUR') {
      return false;
    }

    // SSOT ID spesifik untuk logistik pasar & bahan masakan dapur
    if (
      idUpper === 'OUT_BELANJA_DAPUR' ||
      idUpper === 'OUT_BELANJA_LAUK' ||
      idUpper === 'OUT_BELANJA_SAYUR' ||
      idUpper === 'OUT_BELANJA_BUMBU'
    ) {
      return true;
    }

    // Fallback deteksi nama untuk bahan pangan pasar
    if (nameLower.includes('pasar') || nameLower.includes('lauk') || nameLower.includes('sayur') || nameLower.includes('bumbu')) {
      return true;
    }

    return false;
  };

  const handleCategoryChange = (catId: string) => {
    setFormData(prev => ({ ...prev, categoryId: catId }));
    const isBelanja = isBelanjaCategory(catId);
    if (isBelanja) {
      setShowItemsBreakdown(true);
      if (items.length === 0) {
        const defaultCategory: 'LAUK' | 'SAYUR' | 'BUMBU' | 'LAINNYA' = 
          isLaukCategory(catId) ? 'LAUK' :
          isSayurCategory(catId) ? 'SAYUR' :
          isBumbuCategory(catId) ? 'BUMBU' : 'LAUK';
        const defaultUnit = defaultCategory === 'SAYUR' 
          ? (presetUnits.find(u => u.name === 'Ikat')?.name || 'Ikat') 
          : (presetUnits.find(u => u.name === 'Kg')?.name || 'Kg');
        setItems([
          { foodItemId: '', name: '', category: defaultCategory, qty: '1', unit: defaultUnit, cost: '' }
        ]);
      }
    } else {
      // Jika beralih ke kategori non-belanja (misal Ukhro Dapur, Gaji, SPP, Listrik, dll),
      // otomatis tutup rincian belanja dan kosongkan items
      setShowItemsBreakdown(false);
      setItems([]);
    }
  };

  // Item Breakdown Management - Multi-Kategori (Lauk, Sayur, Bumbu, Lainnya)
  const addItemRow = (category: 'LAUK' | 'SAYUR' | 'BUMBU' | 'LAINNYA' = 'LAUK') => {
    const defaultUnit = category === 'SAYUR'
      ? (presetUnits.find(u => u.name === 'Ikat')?.name || 'Ikat')
      : category === 'LAUK'
      ? (presetUnits.find(u => u.name === 'Kg')?.name || 'Kg')
      : category === 'BUMBU'
      ? (presetUnits.find(u => u.name === 'Kg')?.name || presetUnits.find(u => u.name === 'Bungkus')?.name || 'Kg')
      : (presetUnits.find(u => u.name === 'Pcs')?.name || presetUnits.find(u => u.name === 'Bungkus')?.name || 'Kg');

    setItems(prev => [
      ...prev,
      { foodItemId: '', name: '', category, qty: '1', unit: defaultUnit, cost: '' }
    ]);
    setShowItemsBreakdown(true);
  };

  const updateItemRow = (index: number, field: keyof ItemInput, value: string) => {
    setItems(prev => {
      const next = [...prev];
      if (field === 'category') {
        const catVal = value as 'LAUK' | 'SAYUR' | 'BUMBU' | 'LAINNYA';
        const defaultUnit = catVal === 'SAYUR' 
          ? (presetUnits.find(u => u.name === 'Ikat')?.name || 'Ikat') 
          : (presetUnits.find(u => u.name === 'Kg')?.name || 'Kg');
        next[index] = {
          ...next[index],
          category: catVal,
          foodItemId: '',
          name: '',
          unit: defaultUnit,
        };
        return next;
      }
      if (field === 'name') {
        const matchedPreset = presetFoodItems.find(p => p.name.toLowerCase() === value.toLowerCase());
        if (matchedPreset) {
          next[index] = {
            ...next[index],
            name: matchedPreset.name,
            foodItemId: matchedPreset.id,
            category: matchedPreset.category || next[index].category,
            unit: matchedPreset.unit || next[index].unit,
          };
          return next;
        }
      }
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  const removeItemRow = (index: number) => {
    setItems(prev => prev.filter((_, i) => i !== index));
  };

  // Otomatis menjumlahkan total dari rincian belanja multi-kategori ke kolom nominal transaksi
  useEffect(() => {
    if (showItemsBreakdown && items.length > 0) {
      const total = items.reduce((acc, curr) => acc + (Number(curr.cost) || 0), 0);
      setFormData(prev => ({
        ...prev,
        amount: total > 0 ? total.toString() : ''
      }));
    }
  }, [items, showItemsBreakdown]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch(`${API_URL}/api/keuangan/transactions/upload`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('myalbana_token')}` },
        body: formData,
      });
      const data = await res.json();
      if (res.ok) {
        setFormData(prev => ({ ...prev, receiptKey: data.key.replace('receipts/', '') }));
      }
    } catch (err) {
      console.error('Upload failed', err);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const method = editingTransaction ? 'PUT' : 'POST';
    const url = editingTransaction 
      ? `${API_URL}/api/keuangan/transactions/${editingTransaction.id}` 
      : `${API_URL}/api/keuangan/transactions`;

    // Filter valid items (hanya jika rincian belanja multi-kategori aktif)
    const validItems = showItemsBreakdown 
      ? items.filter(i => i.name.trim() !== '' || i.foodItemId !== '') 
      : [];

    // Deteksi jika item mencakup multi-kategori (misal sayur + lauk + bumbu dalam 1 nota)
    const distinctCategories = new Set(validItems.map(i => i.category));
    let effectiveCategoryId = formData.categoryId;
    if (distinctCategories.size > 1 || (!effectiveCategoryId && distinctCategories.size >= 1)) {
      const multiCat = categories.find(c => c.id === 'OUT_BELANJA_DAPUR');
      if (multiCat && (!effectiveCategoryId || effectiveCategoryId === 'OUT_BELANJA_LAUK' || effectiveCategoryId === 'OUT_BELANJA_SAYUR' || effectiveCategoryId === 'OUT_BELANJA_BUMBU')) {
        effectiveCategoryId = multiCat.id;
      }
    }

    const payload = {
      ...formData,
      categoryId: effectiveCategoryId,
      items: validItems.map(i => ({
        foodItemId: i.foodItemId || undefined,
        name: i.name,
        category: i.category,
        qty: Number(i.qty || 1),
        unit: i.unit || 'kg',
        cost: Number(i.cost || 0),
      })),
    };

    try {
      const res = await fetch(url, {
        method,
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('myalbana_token')}`
        },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const savedData = await res.json().catch(() => null);
        const wasIncome = transactionType === 'INCOME';
        const submittedFormData = { ...formData };
        const submittedWalletId = formData.walletId;
        const submittedCategoryId = effectiveCategoryId;

        setShowModal(false);
        setEditingTransaction(null);
        setFormData({
          date: new Date().toISOString().split('T')[0],
          categoryId: '',
          walletId: '',
          amount: '',
          note: '',
          source: '',
          receiptKey: '',
          days: '1',
        });
        setItems([]);
        setShowItemsBreakdown(false);
        setTargetWalletId('');
        setTransactionType('EXPENSE');
        fetchData();

        if (wasIncome) {
          const newTx = Array.isArray(savedData) ? savedData[0] : (savedData?.transaction || savedData);
          const cat = categories.find(c => c.id === submittedCategoryId);
          const wal = wallets.find(w => w.id === submittedWalletId);
          setSelectedKwitansiData({
            id: newTx?.id || Date.now(),
            date: submittedFormData.date,
            amount: Number(submittedFormData.amount),
            source: submittedFormData.source || 'Donatur / Pihak Penyetor',
            categoryName: cat?.name || 'Penerimaan Kas Masuk',
            walletName: wal?.name || 'Kas Utama',
            note: submittedFormData.note,
            createdBy: 'Bendahara Pondok',
          });
          setKwitansiModalOpen(true);
        }
      }
    } catch (err) {
      console.error('Save failed', err);
    }
  };

  const deleteTransaction = async (id: number) => {
    if (!confirm('Apakah Anda yakin ingin menghapus transaksi ini? Saldo dompet akan disesuaikan kembali.')) return;
    try {
      const res = await fetch(`${API_URL}/api/keuangan/transactions/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${localStorage.getItem('myalbana_token')}` },
      });
      if (res.ok) {
        fetchData();
      }
    } catch (err) {
      console.error('Delete failed', err);
    }
  };

  const formatIDR = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  // Filter categories by selected transactionType (excluding system mutasi categories)
  const filteredCategories = (categories || []).filter(
    c => c && c.type === transactionType && (!c.id || !c.id.startsWith('MUTASI_'))
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 sm:p-6 md:p-8 lg:p-10">
      <div className="max-w-[1600px] mx-auto space-y-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-black tracking-tight text-slate-900">Arus Kas & Belanja</h1>
            <p className="text-slate-500 text-xs md:text-sm mt-1 font-medium">Buku jurnal transaksi kas pondok & rincian belanja dapur pesantren.</p>
          </div>
          {canWrite && (
            <button 
              onClick={() => {
                setEditingTransaction(null);
                setFormData({
                  date: new Date().toISOString().split('T')[0],
                  categoryId: '',
                  walletId: '',
                  amount: '',
                  note: '',
                  source: '',
                  receiptKey: '',
                  days: '1',
                });
                setItems([]);
                setShowItemsBreakdown(false);
                setTargetWalletId('');
                setTransactionType('EXPENSE');
                setShowModal(true);
              }}
              className="w-full md:w-auto bg-emerald-600 hover:bg-emerald-700 text-white px-7 py-3 rounded-2xl font-bold text-xs sm:text-sm transition-colors shadow-lg shadow-emerald-600/20 active:scale-95 flex items-center justify-center gap-2"
            >
              <Plus size={18} />
              Input Transaksi Baru
            </button>
          )}
        </div>

        {/* Date Filter Bar */}
        <div className="bg-white border border-slate-200/80 p-3.5 sm:p-4 rounded-[24px] flex flex-col md:flex-row justify-between items-center gap-4 shadow-sm motion-safe:animate-in fade-in duration-200">
          <div className="flex items-center gap-2 bg-slate-50 p-1.5 rounded-2xl w-full md:w-auto">
            <button
              onClick={() => setFilterType('this_month')}
              className={cn(
                "flex-1 md:flex-none px-5 py-2.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap",
                filterType === 'this_month' ? 'bg-emerald-600 text-white shadow-md shadow-emerald-100' : 'text-slate-600 hover:bg-slate-100'
              )}
            >
              Bulan Ini
            </button>
            <button
              onClick={() => setFilterType('last_month')}
              className={cn(
                "flex-1 md:flex-none px-5 py-2.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap",
                filterType === 'last_month' ? 'bg-emerald-600 text-white shadow-md shadow-emerald-100' : 'text-slate-600 hover:bg-slate-100'
              )}
            >
              Bulan Lalu
            </button>
            <button
              onClick={() => setFilterType('custom')}
              className={cn(
                "flex-1 md:flex-none px-5 py-2.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap",
                filterType === 'custom' ? 'bg-emerald-600 text-white shadow-md shadow-emerald-100' : 'text-slate-600 hover:bg-slate-100'
              )}
            >
              Custom
            </button>
          </div>

          {filterType === 'custom' && (
            <div className="flex items-center gap-3 w-full md:w-auto motion-safe:animate-in slide-in-from-top-1 duration-200">
              <input
                type="date"
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
                className="bg-slate-50 border border-slate-100 rounded-2xl px-4 py-2 text-xs font-bold outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-colors text-slate-700"
              />
              <span className="text-xs font-bold text-slate-400">s/d</span>
              <input
                type="date"
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
                className="bg-slate-50 border border-slate-100 rounded-2xl px-4 py-2 text-xs font-bold outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-colors text-slate-700"
              />
            </div>
          )}
        </div>

        {fetchError && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-2xl text-xs sm:text-sm font-semibold flex items-center justify-between gap-3">
            <span>{fetchError}</span>
            <button
              type="button"
              onClick={() => fetchData(true)}
              className="px-3 py-1.5 rounded-xl bg-white border border-rose-200 text-rose-700 hover:bg-rose-100 text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              Coba Lagi
            </button>
          </div>
        )}

        {/* Filter & Search Bar with View Mode Toggle */}
        <div className="flex flex-col md:flex-row gap-3">
          <div className="flex-1 relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-emerald-500 transition-colors" size={17} />
            <input 
              type="text" 
              placeholder="Cari keterangan, kategori, dompet, atau item belanja..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-2xl py-3 pl-11 pr-4 outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-colors text-xs sm:text-sm font-semibold"
            />
          </div>

          {/* Desktop View Mode Switcher */}
          <div className="hidden md:flex items-center gap-1 bg-surface-subtle border border-line p-1 rounded-xl flex-shrink-0">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap',
                viewMode === 'cards'
                  ? 'bg-surface text-ink shadow-2xs border border-line'
                  : 'text-ink-secondary hover:text-ink border border-transparent'
              )}
            >
              <LayoutGrid size={14} aria-hidden="true" />
              <span>Kartu</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap',
                viewMode === 'table'
                  ? 'bg-surface text-ink shadow-2xs border border-line'
                  : 'text-ink-secondary hover:text-ink border border-transparent'
              )}
            >
              <Table size={14} aria-hidden="true" />
              <span>Tabel</span>
            </button>
          </div>

          <button 
            onClick={() => setShowFilterPanel(!showFilterPanel)}
            className={cn(
              "bg-white border border-slate-200 px-5 py-3 rounded-2xl flex items-center justify-center gap-2 transition-colors font-bold text-xs sm:text-sm shadow-xs",
              showFilterPanel ? "border-emerald-500 text-emerald-600 bg-emerald-50" : "text-slate-600 hover:bg-slate-50"
            )}
          >
            <Filter size={16} />
            <span>Filter</span>
            {(selectedCategoryFilter || selectedWalletFilter || selectedTypeFilter) && (
              <span className="w-2 h-2 bg-emerald-500 rounded-full motion-safe:animate-pulse"></span>
            )}
          </button>
        </div>

        {/* Advanced Filter Panel dropdown options */}
        {showFilterPanel && (
          <div className="bg-white border border-slate-200 p-5 rounded-[24px] grid grid-cols-1 sm:grid-cols-3 gap-4 shadow-sm motion-safe:animate-in slide-in-from-top-2 duration-200">
            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-slate-400 ml-1">Filter Kategori</label>
              <select
                value={selectedCategoryFilter}
                onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-colors font-bold text-xs text-slate-700"
              >
                <option value="">Semua Kategori</option>
                {categories.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-slate-400 ml-1">Filter Dompet</label>
              <select
                value={selectedWalletFilter}
                onChange={(e) => setSelectedWalletFilter(e.target.value)}
                className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-colors font-bold text-xs text-slate-700"
              >
                <option value="">Semua Dompet</option>
                {wallets.map(w => (
                  <option key={w.id} value={w.id}>{w.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-slate-400 ml-1">Filter Tipe</label>
              <select
                value={selectedTypeFilter}
                onChange={(e) => setSelectedTypeFilter(e.target.value)}
                className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-colors font-bold text-xs text-slate-700"
              >
                <option value="">Semua Tipe</option>
                <option value="INCOME">Pemasukan</option>
                <option value="EXPENSE">Pengeluaran</option>
                <option value="MUTASI">Mutasi Dompet</option>
              </select>
            </div>
          </div>
        )}


      {loading ? (
        <div className="space-y-4 motion-safe:animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm flex flex-col md:flex-row justify-between gap-4">
              <div className="flex gap-4 items-start flex-1">
                <div className="w-12 h-12 bg-slate-100 rounded-2xl flex-shrink-0"></div>
                <div className="space-y-2.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="w-24 h-5 bg-slate-100 rounded-lg"></div>
                    <div className="w-28 h-5 bg-slate-100 rounded-lg"></div>
                    <div className="w-20 h-5 bg-slate-100 rounded-lg"></div>
                  </div>
                  <div className="w-3/4 h-8 bg-slate-50 rounded-xl"></div>
                </div>
              </div>
              <div className="flex md:flex-col items-end justify-between md:justify-center gap-2 pt-2 md:pt-0 border-t border-slate-50 md:border-0">
                <div className="w-28 h-6 bg-slate-100 rounded-lg"></div>
                <div className="w-20 h-7 bg-slate-100 rounded-xl"></div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <>
          {/* DESKTOP TABLE PRO VIEW */}
          {viewMode === 'table' && filteredTransactions.length > 0 && (
            <div className="hidden md:block bg-surface border border-line rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-line bg-surface-subtle/70 text-[11px] font-semibold text-ink-secondary">
                      <th className="px-3 py-3 w-10 text-center">No</th>
                      <th className="px-3 py-3 whitespace-nowrap">Tanggal</th>
                      <th className="px-3 py-3 whitespace-nowrap">Kategori</th>
                      <th className="px-3 py-3 whitespace-nowrap">Dompet</th>
                      <th className="px-3 py-3 min-w-[160px]">Keterangan</th>
                      <th className="px-3 py-3 text-right whitespace-nowrap">Nominal</th>
                      <th className="px-3 py-3 text-center whitespace-nowrap">Nota</th>
                      <th className="px-3 py-3 text-center whitespace-nowrap sticky right-0 bg-surface-subtle border-l border-line z-10 w-[84px]">
                        Aksi
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line text-xs">
                    {filteredTransactions.map((tx, idx) => {
                      const isIncome = tx.category.type === 'INCOME';
                      const isMutasi = tx.category.id === 'MUTASI_KELUAR' || tx.category.id === 'MUTASI_MASUK';
                      const hasFoodLogs = tx.foodLogs && tx.foodLogs.length > 0;
                      const displayNote = cleanTxNote(tx.note);

                      return (
                        <React.Fragment key={tx.id}>
                          <tr className="hover:bg-surface-subtle/40 transition-colors group align-top">
                            <td className="px-3 py-3 text-center font-medium text-ink-muted tabular-nums">
                              {idx + 1}
                            </td>
                            <td className="px-3 py-3 font-medium text-ink-secondary whitespace-nowrap tabular-nums">
                              {new Date(tx.date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                            </td>
                            <td className="px-3 py-3 whitespace-nowrap">
                              <span
                                className={cn(
                                  'inline-block text-[11px] font-medium px-2 py-0.5 rounded-md border max-w-[150px] truncate',
                                  isMutasi
                                    ? 'bg-blue-50 text-blue-700 border-blue-200'
                                    : isIncome
                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                    : 'bg-rose-50 text-rose-800 border-rose-200'
                                )}
                                title={tx.category.name}
                              >
                                {tx.category.name}
                              </span>
                            </td>
                            <td className="px-3 py-3 whitespace-nowrap">
                              <span className="inline-flex items-center gap-1 text-ink-secondary font-medium max-w-[140px] truncate" title={tx.wallet?.name || 'Kas Umum'}>
                                <Wallet size={12} aria-hidden="true" className="text-ink-muted flex-shrink-0" />
                                <span className="truncate">{tx.wallet?.name || 'Kas Umum'}</span>
                              </span>
                            </td>
                            <td className="px-3 py-3 min-w-[160px] max-w-[320px]">
                              <div className="space-y-1">
                                {displayNote && (
                                  <p className="font-medium text-ink leading-snug break-words">
                                    {displayNote}
                                  </p>
                                )}
                                {hasFoodLogs && <FoodLogsBreakdown logs={tx.foodLogs!} compact />}
                              </div>
                            </td>
                            <td className="px-3 py-3 text-right whitespace-nowrap">
                              <span
                                className={cn(
                                  'font-bold text-xs xl:text-sm tracking-tight tabular-nums',
                                  isMutasi ? 'text-blue-700' : isIncome ? 'text-emerald-700' : 'text-rose-700'
                                )}
                              >
                                {isMutasi ? '' : isIncome ? '+' : '-'}
                                {formatIDR(tx.amount)}
                              </span>
                            </td>
                            <td className="px-3 py-3 text-center whitespace-nowrap">
                              <div className="flex items-center justify-center gap-1">
                                {isIncome && (
                                  <button
                                    type="button"
                                    onClick={() => openKwitansi(tx)}
                                    className="inline-flex items-center gap-1 text-[11px] font-medium bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-1 rounded-md hover:bg-emerald-100 transition-colors cursor-pointer"
                                    title="Cetak Kwitansi Setoran"
                                    aria-label="Cetak Kwitansi"
                                  >
                                    <FileText size={12} aria-hidden="true" />
                                  </button>
                                )}
                                {tx.receiptKey ? (
                                  <a
                                    href={`${API_URL}/api/keuangan/transactions/receipt/${tx.receiptKey}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-[11px] font-medium bg-blue-50 text-blue-700 border border-blue-200 px-2 py-1 rounded-md hover:bg-blue-100 transition-colors"
                                    title="Lihat Bukti Nota"
                                    aria-label="Lihat Bukti Nota"
                                  >
                                    <Receipt size={12} aria-hidden="true" />
                                  </a>
                                ) : !isIncome ? (
                                  <span className="text-[11px] text-ink-muted">-</span>
                                ) : null}
                              </div>
                            </td>
                            <td className="px-2 py-2.5 text-center whitespace-nowrap sticky right-0 bg-surface group-hover:bg-surface-subtle border-l border-line z-10">
                              {canWrite ? (
                                <div className="flex items-center justify-center gap-1">
                                  {!isMutasi && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingTransaction(tx);
                                        setFormData({
                                          date: tx.date.split('T')[0],
                                          categoryId: tx.category.id,
                                          walletId: tx.wallet?.id || '',
                                          amount: tx.amount.toString(),
                                          note: tx.note || '',
                                          source: tx.source || '',
                                          receiptKey: tx.receiptKey || '',
                                          days: '1',
                                        });
                                        if (tx.foodLogs && tx.foodLogs.length > 0) {
                                          setItems(tx.foodLogs.map(log => ({
                                            foodItemId: log.foodItemId || '',
                                            name: log.foodItem?.name || log.note || '',
                                            category: log.foodItem?.category || 'LAINNYA',
                                            qty: log.qty.toString(),
                                            unit: log.unit || 'kg',
                                            cost: log.cost.toString(),
                                          })));
                                          setShowItemsBreakdown(true);
                                        } else {
                                          setItems([]);
                                          setShowItemsBreakdown(false);
                                        }
                                        setTransactionType(tx.category.type);
                                        setShowModal(true);
                                      }}
                                      className="w-8 h-8 inline-flex items-center justify-center text-ink-secondary hover:text-brand-solid hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                                      title="Edit Transaksi"
                                      aria-label="Edit Transaksi"
                                    >
                                      <Edit3 size={14} aria-hidden="true" />
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => deleteTransaction(tx.id)}
                                    className="w-8 h-8 inline-flex items-center justify-center text-ink-secondary hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                    title="Hapus Transaksi"
                                    aria-label="Hapus Transaksi"
                                  >
                                    <Trash2 size={14} aria-hidden="true" />
                                  </button>
                                </div>
                              ) : (
                                <span className="text-[11px] text-ink-muted">Baca</span>
                              )}
                            </td>
                          </tr>
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Cards View (Default on Desktop & Mobile) */}
          <div className={cn(viewMode === 'table' ? 'space-y-3 md:hidden' : 'space-y-3')}>
            {filteredTransactions.length > 0 ? filteredTransactions.map((tx) => {
              const isIncome = tx.category.type === 'INCOME';
              const isMutasi = tx.category.id === 'MUTASI_KELUAR' || tx.category.id === 'MUTASI_MASUK';
              const hasFoodLogs = tx.foodLogs && tx.foodLogs.length > 0;
              const displayNote = cleanTxNote(tx.note);

              return (
                <article
                  key={tx.id}
                  className="bg-surface border border-line rounded-2xl p-4 sm:p-5 hover:border-line-strong transition-colors"
                >
                  {/* Primary Row: Icon + Metadata + Amount */}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      <div
                        className={cn(
                          'w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 border',
                          isMutasi
                            ? 'bg-blue-50 text-blue-700 border-blue-200'
                            : isIncome
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                        )}
                      >
                        {isMutasi ? (
                          <ArrowLeftRight size={17} aria-hidden="true" />
                        ) : isIncome ? (
                          <ArrowUpRight size={17} aria-hidden="true" />
                        ) : (
                          <ArrowDownRight size={17} aria-hidden="true" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                          <span
                            className={cn(
                              'font-semibold px-2 py-0.5 rounded-md border text-[11px]',
                              isMutasi
                                ? 'bg-blue-50 text-blue-700 border-blue-200'
                                : isIncome
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : 'bg-rose-50 text-rose-800 border-rose-200'
                            )}
                          >
                            {tx.category.name}
                          </span>
                          <span className="inline-flex items-center gap-1 text-ink-muted font-medium tabular-nums">
                            <Calendar size={12} aria-hidden="true" />
                            {new Date(tx.date).toLocaleDateString('id-ID', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </span>
                          <span className="inline-flex items-center gap-1 text-ink-secondary font-medium">
                            <Wallet size={12} aria-hidden="true" className="text-ink-muted" />
                            {tx.wallet?.name || 'Kas Umum'}
                          </span>
                        </div>

                        {displayNote && (
                          <p className="text-sm text-ink font-medium leading-snug break-words pt-0.5">
                            {displayNote}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start pl-[54px] sm:pl-0 flex-shrink-0">
                      <span
                        className={cn(
                          'text-base sm:text-lg font-bold tracking-tight tabular-nums whitespace-nowrap',
                          isMutasi ? 'text-blue-700' : isIncome ? 'text-emerald-700' : 'text-rose-700'
                        )}
                      >
                        {isMutasi ? '' : isIncome ? '+' : '-'}
                        {formatIDR(tx.amount)}
                      </span>
                      <span className="text-[11px] font-medium text-ink-muted sm:mt-0.5">
                        {isMutasi ? 'Mutasi dompet' : isIncome ? 'Pemasukan' : 'Pengeluaran'}
                      </span>
                    </div>
                  </div>

                  {/* Food Logs Breakdown */}
                  {hasFoodLogs && (
                    <div className="mt-3.5">
                      <FoodLogsBreakdown logs={tx.foodLogs!} />
                    </div>
                  )}

                  {/* Clean Action Bar */}
                  <div className="mt-3.5 pt-3 border-t border-line flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {isIncome && (
                        <button
                          type="button"
                          onClick={() => openKwitansi(tx)}
                          className="inline-flex items-center gap-1.5 text-xs font-medium bg-surface-subtle hover:bg-emerald-50 text-ink-secondary hover:text-emerald-800 border border-line hover:border-emerald-200 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                        >
                          <FileText size={13} aria-hidden="true" />
                          <span>Kwitansi</span>
                        </button>
                      )}
                      {tx.receiptKey ? (
                        <a
                          href={`${API_URL}/api/keuangan/transactions/receipt/${tx.receiptKey}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-medium bg-surface-subtle hover:bg-blue-50 text-ink-secondary hover:text-blue-700 border border-line hover:border-blue-200 px-3 py-1.5 rounded-lg transition-colors"
                        >
                          <Receipt size={13} aria-hidden="true" />
                          <span>Bukti Nota</span>
                        </a>
                      ) : !isIncome ? (
                        <span className="text-xs text-ink-muted">Tanpa nota</span>
                      ) : null}
                    </div>

                    {canWrite && (
                      <div className="flex items-center gap-1.5">
                        {!isMutasi && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingTransaction(tx);
                              setFormData({
                                date: tx.date.split('T')[0],
                                categoryId: tx.category.id,
                                walletId: tx.wallet?.id || '',
                                amount: tx.amount.toString(),
                                note: tx.note || '',
                                source: tx.source || '',
                                receiptKey: tx.receiptKey || '',
                                days: '1',
                              });
                              if (tx.foodLogs && tx.foodLogs.length > 0) {
                                setItems(tx.foodLogs.map(log => ({
                                  foodItemId: log.foodItemId || '',
                                  name: log.foodItem?.name || log.note || '',
                                  category: log.foodItem?.category || 'LAINNYA',
                                  qty: log.qty.toString(),
                                  unit: log.unit || 'kg',
                                  cost: log.cost.toString(),
                                })));
                                setShowItemsBreakdown(true);
                              } else {
                                setItems([]);
                                setShowItemsBreakdown(false);
                              }
                              setTransactionType(tx.category.type);
                              setShowModal(true);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-ink-secondary hover:text-brand-solid hover:bg-emerald-50 border border-transparent hover:border-emerald-200 transition-colors cursor-pointer"
                            aria-label="Edit Transaksi"
                          >
                            <Edit3 size={14} aria-hidden="true" />
                            <span>Edit</span>
                          </button>
                        )}
                        {!isMutasi && (
                          <button
                            type="button"
                            onClick={() => deleteTransaction(tx.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-ink-secondary hover:text-rose-700 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors cursor-pointer"
                            aria-label="Hapus Transaksi"
                          >
                            <Trash2 size={14} aria-hidden="true" />
                            <span>Hapus</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              );
            }) : (
            <div className="bg-white border border-slate-200/80 rounded-[32px] py-16 px-6 text-center shadow-sm flex flex-col items-center justify-center max-w-lg mx-auto my-6">
              <div className="w-16 h-16 rounded-3xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4 shadow-sm border border-emerald-100">
                <ArrowLeftRight size={28} />
              </div>
              <h3 className="text-lg font-black text-slate-800 tracking-tight mb-1">Belum Ada Transaksi</h3>
              <p className="text-xs text-slate-500 font-medium max-w-xs mb-6">
                Tidak ditemukan data pada filter periode ini. Silakan sesuaikan filter tanggal atau catat transaksi baru.
              </p>
              {canWrite && (
                <button
                  onClick={() => {
                    setEditingTransaction(null);
                    setFormData({
                      date: new Date().toISOString().split('T')[0],
                      categoryId: '',
                      walletId: '',
                      amount: '',
                      note: '',
                      source: '',
                      receiptKey: '',
                      days: '1',
                    });
                    setItems([]);
                    setShowItemsBreakdown(false);
                    setTransactionType('EXPENSE');
                    setShowModal(true);
                  }}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black px-6 py-3 rounded-2xl transition-colors shadow-md shadow-emerald-600/20 flex items-center gap-2"
                >
                  <Plus size={16} />
                  Catat Transaksi Pertama
                </button>
              )}
            </div>
          )}
          </div>
        </>
      )}
      </div>

      {/* Input Modal */}
      {showModal && (
        <div className="fixed inset-0 z-[70] flex flex-col md:items-center md:justify-center p-0 md:p-5 bg-slate-900/60 backdrop-blur-sm motion-safe:animate-in fade-in duration-200">
          <div
            className={cn(
              "bg-white w-full h-full md:h-auto md:max-h-[94vh] rounded-none md:rounded-[28px] shadow-2xl flex flex-col overflow-hidden border-0 md:border border-slate-200/80",
              transactionType === 'EXPENSE' && showItemsBreakdown
                ? "md:max-w-5xl lg:max-w-6xl"
                : "md:max-w-4xl"
            )}
          >
            {/* Modal Top Header */}
            <div className="px-5 py-3.5 md:px-6 md:py-4 bg-white border-b border-slate-100 flex items-center justify-between flex-shrink-0 z-10">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-black">
                  <Plus size={18} />
                </div>
                <div>
                  <h2 className="text-base md:text-lg font-black text-slate-900 tracking-tight leading-tight">
                    {editingTransaction ? 'Edit Transaksi' : 'Input Transaksi'}
                  </h2>
                  <p className="text-[11px] text-slate-500 font-medium">Catat arus kas pesantren &amp; operasional</p>
                </div>
              </div>
              <button 
                type="button"
                onClick={() => {
                  setShowModal(false);
                  setEditingTransaction(null);
                }} 
                className="w-9 h-9 rounded-xl hover:bg-slate-100 bg-slate-50 flex items-center justify-center transition-colors text-slate-500 cursor-pointer"
                aria-label="Tutup modal"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0 overflow-hidden">
              {/* Desktop 2-Column Layout (Zero scroll for standard input, side-by-side editor for multi-item) */}
              <div className="flex-1 overflow-y-auto md:overflow-visible p-4 md:p-6 overscroll-contain">
                <div
                  className={cn(
                    "grid grid-cols-1 gap-4 md:gap-5 items-start",
                    transactionType === 'EXPENSE' && showItemsBreakdown
                      ? "lg:grid-cols-12"
                      : "md:grid-cols-12"
                  )}
                >
                  {/* Primary Transaction Fields */}
                  <div
                    className={cn(
                      "space-y-3.5",
                      transactionType === 'EXPENSE' && showItemsBreakdown
                        ? "lg:col-span-5"
                        : "md:col-span-7"
                    )}
                  >
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-600 ml-0.5 block">Tipe Transaksi</label>
                      <div className="grid grid-cols-3 gap-2">
                        <button
                          type="button"
                          onClick={() => handleTransactionTypeChange('INCOME')}
                          className={cn(
                            "py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-colors border-2 text-center cursor-pointer",
                            transactionType === 'INCOME' 
                              ? "bg-emerald-50 border-emerald-500 text-emerald-700" 
                              : "bg-white border-slate-200/80 text-slate-500 hover:border-slate-300"
                          )}
                        >
                          Pemasukan
                        </button>
                        <button
                          type="button"
                          onClick={() => handleTransactionTypeChange('EXPENSE')}
                          className={cn(
                            "py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-colors border-2 text-center cursor-pointer",
                            transactionType === 'EXPENSE' 
                              ? "bg-red-50 border-red-500 text-red-700" 
                              : "bg-white border-slate-200/80 text-slate-500 hover:border-slate-300"
                          )}
                        >
                          Pengeluaran
                        </button>
                        <button
                          type="button"
                          onClick={() => handleTransactionTypeChange('MUTASI')}
                          className={cn(
                            "py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-colors border-2 text-center cursor-pointer",
                            transactionType === 'MUTASI' 
                              ? "bg-blue-50 border-blue-500 text-blue-700" 
                              : "bg-white border-slate-200/80 text-slate-500 hover:border-slate-300"
                          )}
                        >
                          Mutasi
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-600 ml-0.5 flex items-center gap-1.5">
                          <Calendar size={13} className="text-slate-400" /> Tanggal
                        </label>
                        <input 
                          type="date" 
                          value={formData.date} 
                          onChange={(e) => setFormData({...formData, date: e.target.value})}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-colors font-medium text-sm"
                          required
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-600 ml-0.5 flex items-center gap-1.5">
                          <Tag size={13} className="text-slate-400" /> Kategori
                        </label>
                        <select 
                          value={formData.categoryId} 
                          onChange={(e) => handleCategoryChange(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-colors font-medium text-sm"
                          required
                        >
                          <option value="">Pilih kategori…</option>
                          {filteredCategories.map(c => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-end">
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-600 ml-0.5 flex items-center gap-1.5">
                          <Wallet size={13} className="text-slate-400" /> Dompet / Akun
                        </label>
                        <select 
                          value={formData.walletId} 
                          onChange={(e) => setFormData({...formData, walletId: e.target.value})}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-colors font-medium text-sm"
                          required
                        >
                          <option value="">Pilih dompet…</option>
                          {wallets.map(w => (
                            <option key={w.id} value={w.id}>{w.name}</option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex justify-between items-center gap-2">
                          <label className="text-xs font-semibold text-slate-600 ml-0.5">Nominal (Rp)</label>
                          {items.length > 0 && (
                            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md truncate">
                              Otomatis: Rp {items.reduce((acc, curr) => acc + (Number(curr.cost) || 0), 0).toLocaleString('id-ID')}
                            </span>
                          )}
                        </div>
                        <input 
                          type="text"
                          inputMode="numeric"
                          value={formatThousands(formData.amount)} 
                          onChange={(e) => setFormData({...formData, amount: stripNonDigits(e.target.value)})}
                          placeholder="50.000"
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-lg font-black text-emerald-700 outline-none focus:ring-2 focus:ring-emerald-500/15 focus:border-emerald-500 transition-colors placeholder:text-slate-300"
                          required
                        />
                      </div>
                    </div>

                    {transactionType === 'EXPENSE' && formData.walletId && (
                      <BudgetRemainingHint
                        walletId={formData.walletId}
                        date={formData.date}
                        categoryId={formData.categoryId}
                        amount={formData.amount}
                        onSelectCategory={(catId) => handleCategoryChange(catId)}
                      />
                    )}

                    {transactionType === 'INCOME' && (
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-600 ml-0.5 flex items-center gap-1.5">
                          <User size={13} className="text-slate-400" /> Penyetor / Donatur / Asal Dana
                        </label>
                        <input
                          type="text"
                          value={formData.source}
                          onChange={(e) => setFormData({ ...formData, source: e.target.value })}
                          placeholder="Misal: Bpk. H. Ahmad / Wali Santri"
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-colors font-medium text-sm text-slate-900"
                        />
                        <p className="text-[11px] text-slate-400 ml-0.5">
                          Otomatis tercetak di kwitansi resmi pondok.
                        </p>
                      </div>
                    )}

                    {transactionType === 'EXPENSE' && !showItemsBreakdown && (!formData.categoryId || isBelanjaCategory(formData.categoryId)) && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowItemsBreakdown(true);
                          if (items.length === 0) {
                            addItemRow('LAUK');
                          }
                        }}
                        className="w-full py-2.5 px-4 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <ShoppingBag size={15} className="text-emerald-600" />
                        <span>Buka Rincian Belanja (1 Nota)</span>
                      </button>
                    )}

                    {/* Compact Notes & Receipt inline when Multi-Item Editor is active on right column */}
                    {transactionType === 'EXPENSE' && showItemsBreakdown && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-slate-600 ml-0.5 flex items-center gap-1.5">
                            <FileText size={13} className="text-slate-400" /> Catatan
                          </label>
                          <textarea 
                            value={formData.note} 
                            onChange={(e) => setFormData({...formData, note: e.target.value})}
                            placeholder="Keterangan transaksi…"
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-colors text-xs h-16 resize-none font-medium"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-slate-600 ml-0.5 flex items-center gap-1.5">
                            <Receipt size={13} className="text-slate-400" /> Bukti Nota
                          </label>
                          <label className={cn(
                            "flex items-center justify-center gap-2 w-full h-16 px-3 bg-slate-50 border-2 border-dashed rounded-xl cursor-pointer transition-colors",
                            formData.receiptKey ? "border-emerald-500 bg-emerald-50/30" : "border-slate-200 hover:border-emerald-400 hover:bg-slate-100"
                          )}>
                            <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
                            {uploading ? (
                              <span className="text-xs font-semibold text-slate-500">Mengunggah…</span>
                            ) : formData.receiptKey ? (
                              <span className="text-xs font-bold text-emerald-700 flex items-center gap-1.5">
                                <CheckCircle2 size={15} /> Nota terunggah
                              </span>
                            ) : (
                              <span className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                                <UploadCloud size={16} /> Unggah Foto
                              </span>
                            )}
                          </label>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Right Column: Notes & Receipt (Standard Mode) OR Multi-Category Editor */}
                  {transactionType === 'EXPENSE' && showItemsBreakdown ? (
                    <div className="lg:col-span-7 lg:max-h-[62vh] lg:overflow-y-auto lg:pr-1">
                      <MultiCategoryItemsEditor
                        items={items}
                        presetFoodItems={presetFoodItems}
                        presetUnits={presetUnits}
                        onChangeItems={setItems}
                        onAddItemRow={addItemRow}
                        onUpdateItemRow={updateItemRow}
                        onRemoveItemRow={removeItemRow}
                        onClose={() => {
                          if (items.length > 0 && !confirm('Sembunyikan dan hapus rincian item belanja?')) return;
                          setItems([]);
                          setShowItemsBreakdown(false);
                        }}
                      />
                    </div>
                  ) : (
                    <div className="md:col-span-5 space-y-3.5 flex flex-col">
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-600 ml-0.5 flex items-center gap-1.5">
                          <FileText size={13} className="text-slate-400" /> Catatan
                        </label>
                        <textarea 
                          value={formData.note} 
                          onChange={(e) => setFormData({...formData, note: e.target.value})}
                          placeholder="Keterangan transaksi…"
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-colors text-sm h-24 md:h-28 resize-none font-medium"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-600 ml-0.5 flex items-center gap-1.5">
                          <Receipt size={13} className="text-slate-400" /> Bukti Nota
                        </label>
                        <label className={cn(
                          "flex flex-col items-center justify-center w-full h-24 md:h-28 bg-slate-50 border-2 border-dashed rounded-2xl cursor-pointer transition-colors",
                          formData.receiptKey ? "border-emerald-500 bg-emerald-50/20" : "border-slate-200 hover:border-emerald-400 hover:bg-slate-100"
                        )}>
                          <input 
                            type="file" 
                            accept="image/*" 
                            onChange={handleFileUpload}
                            className="hidden"
                          />
                          {uploading ? (
                            <div className="flex flex-col items-center gap-1.5">
                              <div className="w-5 h-5 border-2 border-emerald-600 border-t-transparent rounded-full motion-safe:animate-spin"></div>
                              <span className="text-xs font-semibold text-slate-500">Mengunggah…</span>
                            </div>
                          ) : formData.receiptKey ? (
                            <div className="flex flex-col items-center gap-1 text-emerald-600">
                              <CheckCircle2 size={22} />
                              <span className="text-xs font-bold">Nota terunggah</span>
                            </div>
                          ) : (
                            <div className="flex flex-col items-center gap-1 text-slate-400">
                              <UploadCloud size={22} />
                              <span className="text-xs font-semibold">Klik untuk unggah foto nota</span>
                            </div>
                          )}
                        </label>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Fixed Bottom Action Bar */}
              <div className="px-4 py-3.5 md:px-6 md:py-4 bg-white border-t border-slate-100 flex items-center gap-3 flex-shrink-0 z-10">
                {editingTransaction && (
                  <button 
                    type="button" 
                    onClick={() => {
                      deleteTransaction(editingTransaction.id);
                      setShowModal(false);
                      setEditingTransaction(null);
                    }}
                    className="w-auto px-4 py-2.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl font-bold transition-colors text-xs flex items-center justify-center gap-1.5 border border-red-100 cursor-pointer"
                  >
                    <Trash2 size={15} />
                    Hapus
                  </button>
                )}
                <div className="flex flex-1 gap-3 w-full md:justify-end">
                  <button 
                    type="button" 
                    onClick={() => {
                      setShowModal(false);
                      setEditingTransaction(null);
                    }}
                    className="flex-1 md:flex-none md:px-6 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold transition-colors text-sm text-center cursor-pointer"
                  >
                    Batal
                  </button>
                  <button 
                    type="submit" 
                    disabled={uploading}
                    className="flex-1 md:flex-none md:px-8 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold transition-colors shadow-sm disabled:opacity-50 text-sm text-center flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {editingTransaction ? 'Simpan Perubahan' : 'Simpan Transaksi'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Kwitansi Resmi Pondok */}
      <KwitansiModal
        isOpen={kwitansiModalOpen}
        onClose={() => {
          setKwitansiModalOpen(false);
          setSelectedKwitansiData(null);
        }}
        data={selectedKwitansiData}
      />
    </div>
  );
}
