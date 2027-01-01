import { useState, useEffect } from 'react';
import {
  UtensilsCrossed,
  Plus,
  Search,
  Tag,
  Edit3,
  Trash2,
  X,
  ChefHat,
  Leaf,
  Scale,
  Sparkles,
  CheckCircle2,
  type LucideIcon,
} from 'lucide-react';
import { API_URL } from '../lib/config';
import { useAuth } from '../../contexts/AuthContext';
import { hasKeuanganWrite } from '../../utils/permissions';
import { cn } from '../lib/utils';

type FoodCategory = 'LAUK' | 'SAYUR' | 'BUMBU' | 'LAINNYA';
type TabKey = 'lauk' | 'sayur' | 'bumbu' | 'unit';

type FoodItem = {
  id: string;
  name: string;
  category: FoodCategory;
  unit: string;
  isActive: boolean;
};

type UnitItem = {
  id: string;
  name: string;
  description?: string;
};

const TAB_CONFIG: Record<
  Exclude<TabKey, 'unit'>,
  {
    category: FoodCategory;
    label: string;
    itemLabel: string;
    addLabel: string;
    searchPlaceholder: string;
    emptyText: string;
    icon: LucideIcon;
    activeCard: string;
    iconBox: string;
    badge: string;
    button: string;
    rowHover: string;
    textHover: string;
  }
> = {
  lauk: {
    category: 'LAUK',
    label: 'Master Lauk',
    itemLabel: 'Lauk',
    addLabel: 'Tambah Lauk',
    searchPlaceholder: 'Cari nama lauk (mis. Ayam, Tempe, Telur)...',
    emptyText: 'Belum ada data master lauk. Klik "Tambah Lauk" untuk menambahkan.',
    icon: ChefHat,
    activeCard: 'border-amber-400 bg-amber-50/60 ring-2 ring-amber-500/20',
    iconBox: 'bg-amber-100 text-amber-700 border-amber-200',
    badge: 'bg-amber-50 text-amber-700 border-amber-200',
    button: 'bg-amber-600 hover:bg-amber-700 shadow-amber-100',
    rowHover: 'hover:bg-amber-50/40',
    textHover: 'group-hover:text-amber-700',
  },
  sayur: {
    category: 'SAYUR',
    label: 'Master Sayur',
    itemLabel: 'Sayur',
    addLabel: 'Tambah Sayur',
    searchPlaceholder: 'Cari nama sayur (mis. Bayam, Wortel, Kubis)...',
    emptyText: 'Belum ada data master sayur. Klik "Tambah Sayur" untuk menambahkan.',
    icon: Leaf,
    activeCard: 'border-emerald-400 bg-emerald-50/60 ring-2 ring-emerald-500/20',
    iconBox: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    button: 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-100',
    rowHover: 'hover:bg-emerald-50/40',
    textHover: 'group-hover:text-emerald-700',
  },
  bumbu: {
    category: 'BUMBU',
    label: 'Master Bumbu',
    itemLabel: 'Bumbu',
    addLabel: 'Tambah Bumbu',
    searchPlaceholder: 'Cari nama bumbu dapur (mis. Bawang Merah, Cabai)...',
    emptyText: 'Belum ada data master bumbu. Klik "Tambah Bumbu" untuk menambahkan.',
    icon: Sparkles,
    activeCard: 'border-orange-400 bg-orange-50/60 ring-2 ring-orange-500/20',
    iconBox: 'bg-orange-100 text-orange-700 border-orange-200',
    badge: 'bg-orange-50 text-orange-700 border-orange-200',
    button: 'bg-orange-600 hover:bg-orange-700 shadow-orange-100',
    rowHover: 'hover:bg-orange-50/40',
    textHover: 'group-hover:text-orange-700',
  },
};

export default function FoodPage() {
  const { user } = useAuth();
  const canWrite = hasKeuanganWrite(user);
  const [activeTab, setActiveTab] = useState<TabKey>('lauk');
  const [loading, setLoading] = useState(true);

  const [foodItems, setFoodItems] = useState<FoodItem[]>([]);
  const [showItemModal, setShowItemModal] = useState(false);
  const [editingItem, setEditingItem] = useState<FoodItem | null>(null);
  const [itemFormData, setItemFormData] = useState<{
    name: string;
    category: FoodCategory;
    unit: string;
  }>({
    name: '',
    category: 'LAUK',
    unit: 'kg',
  });
  const [saveSuccess, setSaveSuccess] = useState(false);

  const [units, setUnits] = useState<UnitItem[]>([]);
  const [showUnitModal, setShowUnitModal] = useState(false);
  const [editingUnit, setEditingUnit] = useState<UnitItem | null>(null);
  const [unitFormData, setUnitFormData] = useState({ name: '', description: '' });
  const [searchQuery, setSearchQuery] = useState('');

  const fetchItems = async () => {
    try {
      const res = await fetch(`${API_URL}/api/keuangan/food/items`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('myalbana_token')}` },
      });
      if (res.ok) {
        setFoodItems(await res.json());
      }
    } catch (err) {
      console.error('Failed to fetch food items', err);
    }
  };

  const fetchUnits = async () => {
    try {
      const res = await fetch(`${API_URL}/api/keuangan/food/units`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('myalbana_token')}` },
      });
      if (res.ok) {
        setUnits(await res.json());
      }
    } catch (err) {
      console.error('Failed to fetch units', err);
    }
  };

  const reloadAll = async (silent = false) => {
    if (!silent) setLoading(true);
    await Promise.all([fetchItems(), fetchUnits()]);
    if (!silent) setLoading(false);
  };

  useEffect(() => {
    reloadAll();
    const handleSync = () => reloadAll(true);
    window.addEventListener('albana:sync-data', handleSync);
    return () => window.removeEventListener('albana:sync-data', handleSync);
  }, []);

  const handleItemSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const method = editingItem ? 'PUT' : 'POST';
    const url = editingItem
      ? `${API_URL}/api/keuangan/food/items/${editingItem.id}`
      : `${API_URL}/api/keuangan/food/items`;

    try {
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('myalbana_token')}`,
        },
        body: JSON.stringify(itemFormData),
      });

      if (res.ok) {
        setSaveSuccess(true);
        setTimeout(() => {
          setSaveSuccess(false);
          setShowItemModal(false);
          setEditingItem(null);
          setItemFormData({
            name: '',
            category: activeTab === 'sayur' ? 'SAYUR' : activeTab === 'bumbu' ? 'BUMBU' : 'LAUK',
            unit: units[0]?.name || 'kg',
          });
        }, 700);
        await fetchItems();
      }
    } catch (err) {
      console.error('Save item failed', err);
    }
  };

  const deleteItem = async (id: string) => {
    if (!confirm('Apakah Anda yakin ingin menghapus item ini?')) return;
    try {
      const res = await fetch(`${API_URL}/api/keuangan/food/items/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${localStorage.getItem('myalbana_token')}` },
      });
      if (res.ok) await fetchItems();
    } catch (err) {
      console.error('Delete item failed', err);
    }
  };

  const handleUnitSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const method = editingUnit ? 'PUT' : 'POST';
    const url = editingUnit
      ? `${API_URL}/api/keuangan/food/units/${editingUnit.id}`
      : `${API_URL}/api/keuangan/food/units`;

    try {
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('myalbana_token')}`,
        },
        body: JSON.stringify(unitFormData),
      });

      if (res.ok) {
        setSaveSuccess(true);
        setTimeout(() => {
          setSaveSuccess(false);
          setShowUnitModal(false);
          setEditingUnit(null);
          setUnitFormData({ name: '', description: '' });
        }, 700);
        await fetchUnits();
      }
    } catch (err) {
      console.error('Save unit failed', err);
    }
  };

  const deleteUnit = async (id: string) => {
    if (!confirm('Apakah Anda yakin ingin menghapus satuan ini?')) return;
    try {
      const res = await fetch(`${API_URL}/api/keuangan/food/units/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${localStorage.getItem('myalbana_token')}` },
      });
      if (res.ok) await fetchUnits();
    } catch (err) {
      console.error('Delete unit failed', err);
    }
  };

  const counts = {
    lauk: foodItems.filter((i) => i.category === 'LAUK').length,
    sayur: foodItems.filter((i) => i.category === 'SAYUR').length,
    bumbu: foodItems.filter((i) => i.category === 'BUMBU').length,
    unit: units.length,
  };

  const activeFoodCfg = activeTab !== 'unit' ? TAB_CONFIG[activeTab] : null;
  const filteredFoodItems = activeFoodCfg
    ? foodItems.filter(
        (item) =>
          item.category === activeFoodCfg.category &&
          (searchQuery === '' || item.name.toLowerCase().includes(searchQuery.toLowerCase()))
      )
    : [];

  const filteredUnits = units.filter(
    (u) => searchQuery === '' || u.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const openAddModal = () => {
    if (activeTab === 'unit') {
      setEditingUnit(null);
      setUnitFormData({ name: '', description: '' });
      setShowUnitModal(true);
      return;
    }
    const cfg = TAB_CONFIG[activeTab];
    setEditingItem(null);
    setItemFormData({ name: '', category: cfg.category, unit: units[0]?.name || 'kg' });
    setShowItemModal(true);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 sm:p-6 md:p-8 lg:p-10">
      <div className="max-w-[1600px] mx-auto space-y-6">
        {/* Executive Header */}
        <header className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200/70 text-emerald-700 flex items-center justify-center flex-shrink-0">
              <UtensilsCrossed size={22} />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight text-slate-900 truncate">
                Data Master Bahan Dapur
              </h1>
              <p className="text-slate-500 text-xs sm:text-sm font-medium">
                Katalog lauk, sayur, bumbu dapur, dan satuan standar belanja operasional
              </p>
            </div>
          </div>

          {canWrite && (
            <button
              onClick={openAddModal}
              className={cn(
                'w-full md:w-auto text-white px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-colors shadow-sm flex items-center justify-center gap-2 flex-shrink-0 cursor-pointer',
                activeFoodCfg ? activeFoodCfg.button : 'bg-slate-800 hover:bg-slate-900 shadow-slate-200'
              )}
            >
              <Plus size={17} />
              {activeFoodCfg ? activeFoodCfg.addLabel : 'Tambah Satuan'}
            </button>
          )}
        </header>

        {/* Interactive Category KPI Tabs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {(['lauk', 'sayur', 'bumbu'] as const).map((key) => {
            const cfg = TAB_CONFIG[key];
            const Icon = cfg.icon;
            const isActive = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setActiveTab(key);
                  setSearchQuery('');
                }}
                className={cn(
                  'text-left p-4 rounded-2xl border transition-colors flex items-center justify-between gap-3 cursor-pointer bg-white',
                  isActive ? cfg.activeCard : 'border-slate-200/80 hover:border-slate-300'
                )}
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-500 truncate">{cfg.label}</p>
                  <p className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-0.5">
                    {counts[key]} <span className="text-xs font-semibold text-slate-400">item</span>
                  </p>
                </div>
                <div className={cn('w-10 h-10 rounded-xl border flex items-center justify-center flex-shrink-0', cfg.iconBox)}>
                  <Icon size={20} />
                </div>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => {
              setActiveTab('unit');
              setSearchQuery('');
            }}
            className={cn(
              'text-left p-4 rounded-2xl border transition-colors flex items-center justify-between gap-3 cursor-pointer bg-white',
              activeTab === 'unit'
                ? 'border-slate-400 bg-slate-100/80 ring-2 ring-slate-400/20'
                : 'border-slate-200/80 hover:border-slate-300'
            )}
          >
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-500 truncate">Master Satuan</p>
              <p className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-0.5">
                {counts.unit} <span className="text-xs font-semibold text-slate-400">unit</span>
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl border bg-slate-100 text-slate-700 border-slate-200 flex items-center justify-center flex-shrink-0">
              <Scale size={20} />
            </div>
          </button>
        </div>

        {/* Search & Table Card */}
        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-2xs">
          <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder={activeFoodCfg ? activeFoodCfg.searchPlaceholder : 'Cari satuan (mis. Kg, Ikat, Ekor)...'}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 pl-10 pr-4 text-xs font-semibold outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-colors"
              />
            </div>
            <p className="text-xs font-semibold text-slate-500">
              Menampilkan{' '}
              <span className="font-bold text-slate-800">
                {activeFoodCfg ? filteredFoodItems.length : filteredUnits.length}
              </span>{' '}
              data
            </p>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-24 text-slate-400 gap-3">
              <div className="w-9 h-9 border-4 border-emerald-600 border-t-transparent rounded-full motion-safe:animate-spin" />
              <p className="font-medium text-xs">Memuat data master...</p>
            </div>
          ) : activeFoodCfg ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold text-slate-500">
                    <th className="px-5 py-3.5 w-14 text-center">No</th>
                    <th className="px-5 py-3.5">Nama {activeFoodCfg.itemLabel}</th>
                    <th className="px-5 py-3.5">Satuan Default</th>
                    <th className="px-5 py-3.5 text-center w-28">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredFoodItems.map((item, idx) => {
                    const Icon = activeFoodCfg.icon;
                    return (
                      <tr key={item.id} className={cn('transition-colors group', activeFoodCfg.rowHover)}>
                        <td className="px-5 py-3.5 text-center text-xs font-bold text-slate-400">{idx + 1}</td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <span className={cn('w-8 h-8 rounded-lg border flex items-center justify-center flex-shrink-0', activeFoodCfg.iconBox)}>
                              <Icon size={15} />
                            </span>
                            <span className={cn('font-bold text-slate-800 transition-colors', activeFoodCfg.textHover)}>
                              {item.name}
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className={cn('border px-2.5 py-1 rounded-lg text-xs font-semibold', activeFoodCfg.badge)}>
                            {item.unit}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-center">
                          {canWrite && (
                            <div className="flex items-center justify-center gap-1">
                              <button
                                onClick={() => {
                                  setEditingItem(item);
                                  setItemFormData({ name: item.name, category: item.category, unit: item.unit });
                                  setShowItemModal(true);
                                }}
                                className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                                title="Edit"
                              >
                                <Edit3 size={15} />
                              </button>
                              <button
                                onClick={() => deleteItem(item.id)}
                                className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                title="Hapus"
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {filteredFoodItems.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-6 py-16 text-center text-slate-400 italic text-xs">
                        {activeFoodCfg.emptyText}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold text-slate-500">
                    <th className="px-5 py-3.5 w-14 text-center">No</th>
                    <th className="px-5 py-3.5">Nama Satuan</th>
                    <th className="px-5 py-3.5">Keterangan</th>
                    <th className="px-5 py-3.5 text-center w-28">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredUnits.map((unit, idx) => (
                    <tr key={unit.id} className="hover:bg-slate-50/80 transition-colors group">
                      <td className="px-5 py-3.5 text-center text-xs font-bold text-slate-400">{idx + 1}</td>
                      <td className="px-5 py-3.5">
                        <span className="font-bold text-slate-800 bg-slate-100 border border-slate-200/70 px-3 py-1 rounded-lg text-xs">
                          {unit.name}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-xs font-medium text-slate-500">
                        {unit.description || <span className="italic text-slate-300">Tanpa keterangan</span>}
                      </td>
                      <td className="px-5 py-3.5 text-center">
                        {canWrite && (
                          <div className="flex items-center justify-center gap-1">
                            <button
                              onClick={() => {
                                setEditingUnit(unit);
                                setUnitFormData({ name: unit.name, description: unit.description || '' });
                                setShowUnitModal(true);
                              }}
                              className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                              title="Edit"
                            >
                              <Edit3 size={15} />
                            </button>
                            <button
                              onClick={() => deleteUnit(unit.id)}
                              className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                              title="Hapus"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                  {filteredUnits.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-6 py-16 text-center text-slate-400 italic text-xs">
                        Belum ada master satuan. Klik &quot;Tambah Satuan&quot; untuk menambahkan.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* MASTER ITEM MODAL */}
        {showItemModal && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm motion-safe:animate-in fade-in">
            <div className="bg-white w-full max-w-md rounded-3xl p-6 sm:p-8 shadow-2xl motion-safe:animate-in zoom-in-95 duration-200">
              <div className="flex justify-between items-center mb-5 pb-3 border-b border-slate-100">
                <h2 className="text-lg font-extrabold text-slate-900 tracking-tight">
                  {editingItem
                    ? `Edit ${itemFormData.category === 'LAUK' ? 'Lauk' : itemFormData.category === 'SAYUR' ? 'Sayur' : 'Bumbu'}`
                    : `Tambah ${activeTab === 'sayur' ? 'Sayur' : activeTab === 'bumbu' ? 'Bumbu' : 'Lauk'}`}
                </h2>
                <button
                  onClick={() => setShowItemModal(false)}
                  className="p-2 rounded-full hover:bg-slate-100 flex items-center justify-center transition-colors text-slate-400"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleItemSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600">
                    Nama {itemFormData.category === 'LAUK' ? 'Lauk' : itemFormData.category === 'SAYUR' ? 'Sayur' : 'Bumbu'}
                  </label>
                  <input
                    type="text"
                    value={itemFormData.name}
                    onChange={(e) => setItemFormData({ ...itemFormData, name: e.target.value })}
                    placeholder={
                      itemFormData.category === 'LAUK'
                        ? 'Contoh: Ayam, Tempe, Tahu, Telur'
                        : itemFormData.category === 'SAYUR'
                        ? 'Contoh: Bayam, Kacang Panjang, Wortel'
                        : 'Contoh: Bawang Merah, Cabai Rawit, Garam'
                    }
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-semibold outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                    required
                    autoFocus
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 flex items-center gap-1">
                    <Tag size={12} /> Kategori
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['lauk', 'sayur', 'bumbu'] as const).map((k) => {
                      const cfg = TAB_CONFIG[k];
                      const Icon = cfg.icon;
                      const selected = itemFormData.category === cfg.category;
                      return (
                        <button
                          key={k}
                          type="button"
                          onClick={() => setItemFormData({ ...itemFormData, category: cfg.category })}
                          className={cn(
                            'py-2.5 px-3 rounded-xl font-bold text-xs transition-colors border flex items-center justify-center gap-1.5 cursor-pointer',
                            selected ? cfg.activeCard : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300'
                          )}
                        >
                          <Icon size={14} /> {cfg.itemLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600">Satuan Default</label>
                  {units.length > 0 ? (
                    <select
                      value={itemFormData.unit}
                      onChange={(e) => setItemFormData({ ...itemFormData, unit: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-semibold outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                      required
                    >
                      <option value="">-- Pilih Satuan --</option>
                      {units.map((u) => (
                        <option key={u.id} value={u.name}>
                          {u.name}
                          {u.description ? ` (${u.description})` : ''}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={itemFormData.unit}
                      onChange={(e) => setItemFormData({ ...itemFormData, unit: e.target.value })}
                      placeholder="Contoh: Kg / Ikat / Ekor / Papan"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-semibold outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                      required
                    />
                  )}
                </div>

                <button
                  type="submit"
                  className={cn(
                    'w-full font-bold py-3 rounded-xl transition-colors shadow-sm mt-2 text-sm flex items-center justify-center gap-2 text-white cursor-pointer',
                    saveSuccess
                      ? 'bg-emerald-500'
                      : itemFormData.category === 'LAUK'
                      ? 'bg-amber-600 hover:bg-amber-700'
                      : itemFormData.category === 'SAYUR'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-orange-600 hover:bg-orange-700'
                  )}
                >
                  {saveSuccess ? (
                    <>
                      <CheckCircle2 size={18} /> Tersimpan!
                    </>
                  ) : (
                    'Simpan'
                  )}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* UNIT MODAL */}
        {showUnitModal && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm motion-safe:animate-in fade-in">
            <div className="bg-white w-full max-w-md rounded-3xl p-6 sm:p-8 shadow-2xl motion-safe:animate-in zoom-in-95 duration-200">
              <div className="flex justify-between items-center mb-5 pb-3 border-b border-slate-100">
                <h2 className="text-lg font-extrabold text-slate-900 tracking-tight">
                  {editingUnit ? 'Edit Satuan' : 'Tambah Satuan'}
                </h2>
                <button
                  onClick={() => setShowUnitModal(false)}
                  className="p-2 rounded-full hover:bg-slate-100 flex items-center justify-center transition-colors text-slate-400"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleUnitSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600">Nama Satuan</label>
                  <input
                    type="text"
                    value={unitFormData.name}
                    onChange={(e) => setUnitFormData({ ...unitFormData, name: e.target.value })}
                    placeholder="Contoh: Kg, Ikat, Ekor, Papan, Liter"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-semibold outline-none focus:ring-2 focus:ring-slate-500/20 focus:border-slate-500"
                    required
                    autoFocus
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600">Keterangan (Opsional)</label>
                  <input
                    type="text"
                    value={unitFormData.description}
                    onChange={(e) => setUnitFormData({ ...unitFormData, description: e.target.value })}
                    placeholder="Contoh: Kilogram, Ikat sayuran, Ekor ayam"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-semibold outline-none focus:ring-2 focus:ring-slate-500/20 focus:border-slate-500"
                  />
                </div>

                <button
                  type="submit"
                  className={cn(
                    'w-full font-bold py-3 rounded-xl transition-colors shadow-sm mt-2 text-sm flex items-center justify-center gap-2 text-white cursor-pointer',
                    saveSuccess ? 'bg-emerald-500' : 'bg-slate-800 hover:bg-slate-900'
                  )}
                >
                  {saveSuccess ? (
                    <>
                      <CheckCircle2 size={18} /> Tersimpan!
                    </>
                  ) : (
                    'Simpan Satuan'
                  )}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
