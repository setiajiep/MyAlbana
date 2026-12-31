import { useState, useEffect } from 'react';
import { 
  Plus, 
  Settings2, 
  Edit3, 
  Trash2, 
  X,
  Package,
  ArrowUpRight,
  ArrowDownRight,
  Tag
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

type Category = {
  id: string;
  name: string;
  type: 'INCOME' | 'EXPENSE';
  isInventory: boolean;
  isActive: boolean;
};

import { API_URL } from '../lib/config';

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const generateId = (name: string, type: 'INCOME' | 'EXPENSE') => {
    const prefix = type === 'INCOME' ? 'IN' : 'OUT';
    const cleanedName = name
      .toUpperCase()
      .replace(/[^A-Z0-9\s]/g, '')
      .trim()
      .replace(/\s+/g, '_');
    return cleanedName ? `${prefix}_${cleanedName}` : `${prefix}_`;
  };

  const handleNameChange = (name: string) => {
    if (!editingCategory) {
      setFormData((prev) => ({
        ...prev,
        name,
        id: generateId(name, prev.type as 'INCOME' | 'EXPENSE')
      }));
    } else {
      setFormData((prev) => ({ ...prev, name }));
    }
  };

  const handleTypeChange = (type: 'INCOME' | 'EXPENSE') => {
    if (!editingCategory) {
      setFormData((prev) => ({
        ...prev,
        type,
        id: generateId(formData.name, type)
      }));
    } else {
      setFormData((prev) => ({ ...prev, type }));
    }
  };

  const [formData, setFormData] = useState({
    id: '',
    name: '',
    type: 'EXPENSE',
    isInventory: false,
  });

  const fetchData = async () => {
    try {
      const res = await fetch(`${API_URL}/api/keuangan/categories`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('myalbana_token')}` },
      });
      const data = await res.json();
      setCategories(data);
    } catch (err) {
      console.error('Failed to fetch categories', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();

    const handleSync = () => {
      fetchData();
    };
    window.addEventListener('albana:sync-data', handleSync);
    return () => window.removeEventListener('albana:sync-data', handleSync);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const method = editingCategory ? 'PUT' : 'POST';
    const url = editingCategory 
      ? `${API_URL}/api/keuangan/categories/${editingCategory.id}` 
      : `${API_URL}/api/keuangan/categories`;

    try {
      const res = await fetch(url, {
        method,
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('myalbana_token')}`
        },
        body: JSON.stringify(formData),
      });

      if (res.ok) {
        setShowModal(false);
        setEditingCategory(null);
        setFormData({ id: '', name: '', type: 'EXPENSE', isInventory: false });
        fetchData();
      }
    } catch (err) {
      console.error('Save failed', err);
    }
  };

  const deleteCategory = async (id: string) => {
    if (!confirm('Hapus kategori ini?')) return;
    try {
      await fetch(`${API_URL}/api/keuangan/categories/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${localStorage.getItem('myalbana_token')}` },
      });
      fetchData();
    } catch (err) {
      console.error('Delete failed', err);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 sm:p-6 md:p-8 lg:p-10">
      <div className="max-w-[1600px] mx-auto space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-12 gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Master Kategori</h1>
          <p className="text-slate-500 text-sm mt-1 font-medium flex items-center gap-2">
             <Settings2 size={14} className="text-emerald-600" />
             Kelola pos anggaran dan unit inventaris.
          </p>
        </div>
        <button 
          onClick={() => {
            setEditingCategory(null);
            setFormData({ id: '', name: '', type: 'EXPENSE', isInventory: false });
            setShowModal(true);
          }}
          className="w-full md:w-auto bg-emerald-600 hover:bg-emerald-700 text-white px-8 py-3 rounded-2xl font-bold transition-colors shadow-lg shadow-emerald-100 flex items-center justify-center gap-2"
        >
          <Plus size={20} />
          Tambah Kategori
        </button>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-32 text-slate-400 gap-4">
           <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full motion-safe:animate-spin"></div>
           <p className="font-medium text-sm tracking-wide">Memuat kategori…</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {categories.map((cat) => (
            <div key={cat.id} className="bg-white border border-slate-200 p-6 rounded-[32px] shadow-sm hover:shadow-md transition-colors group">
              <div className="flex justify-between items-start mb-4">
                <div className={cn(
                  "w-12 h-12 rounded-2xl flex items-center justify-center",
                  cat.type === 'INCOME' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'
                )}>
                  {cat.type === 'INCOME' ? <ArrowUpRight size={24} /> : <ArrowDownRight size={24} />}
                </div>
                <div className="flex gap-2">
                  <button 
                    onClick={() => {
                      setEditingCategory(cat);
                      setFormData({ id: cat.id, name: cat.name, type: cat.type, isInventory: cat.isInventory });
                      setShowModal(true);
                    }}
                    className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                  >
                    <Edit3 size={16} />
                  </button>
                  <button 
                    onClick={() => deleteCategory(cat.id)}
                    className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
              
              <h3 className="text-lg font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">{cat.name}</h3>
              <p className="text-[10px] text-slate-400 font-black mt-1">ID: {cat.id}</p>
              
              <div className="flex gap-2 mt-6">
                <span className={cn(
                  "text-xs font-semibold px-2.5 py-0.5 rounded-md",
                  cat.type === 'INCOME' ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
                )}>
                  {cat.type === 'INCOME' ? 'Pemasukan' : 'Pengeluaran'}
                </span>
                {cat.isInventory && (
                  <span className="text-xs font-semibold bg-blue-100 text-blue-700 px-2.5 py-0.5 rounded-md flex items-center gap-1">
                    <Package size={11} /> Inventaris
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm motion-safe:animate-in fade-in">
          <div className="bg-white w-full max-w-md rounded-[40px] p-8 md:p-10 pb-16 md:pb-10 shadow-2xl motion-safe:animate-in zoom-in-95 duration-200 max-h-[78vh] md:max-h-[85vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-8">
               <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                  {editingCategory ? 'Edit Kategori' : 'Kategori Baru'}
               </h2>
               <button onClick={() => setShowModal(false)} className="w-10 h-10 rounded-full hover:bg-slate-100 flex items-center justify-center transition-colors">
                  <X size={20} className="text-slate-400" />
               </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className={cn("space-y-2", !editingCategory && "hidden")}>
                <label className="text-xs font-black text-slate-400 ml-1 flex items-center gap-1">
                   <Tag size={12} /> ID Kategori
                </label>
                <input 
                  type="text" 
                  value={formData.id} 
                  onChange={(e) => setFormData({...formData, id: e.target.value.toUpperCase()})}
                  placeholder="mis. CAT_LISTRIK"
                  className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-4 py-3.5 outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-colors font-bold text-sm disabled:opacity-50"
                  disabled={!!editingCategory}
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-black text-slate-400 ml-1">Nama Kategori</label>
                <input 
                  type="text" 
                  value={formData.name} 
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="e.g. Biaya Listrik Bulanan"
                  className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-4 py-3.5 outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-colors font-semibold text-sm"
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-black text-slate-400 ml-1">Tipe Transaksi</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleTypeChange('INCOME')}
                    className={cn(
                      "py-3 rounded-2xl font-bold text-sm transition-colors border-2",
                      formData.type === 'INCOME' 
                        ? "bg-emerald-50 border-emerald-500 text-emerald-700" 
                        : "bg-white border-slate-100 text-slate-400 hover:border-slate-200"
                    )}
                  >
                    PEMASUKAN
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTypeChange('EXPENSE')}
                    className={cn(
                      "py-3 rounded-2xl font-bold text-sm transition-colors border-2",
                      formData.type === 'EXPENSE' 
                        ? "bg-red-50 border-red-500 text-red-700" 
                        : "bg-white border-slate-100 text-slate-400 hover:border-slate-200"
                    )}
                  >
                    PENGELUARAN
                  </button>
                </div>
              </div>

              <div className="p-5 bg-blue-50/50 border border-blue-100 rounded-[24px] flex items-start gap-4">
                 <div className="mt-1">
                    <input 
                      type="checkbox" 
                      id="isInventory"
                      checked={formData.isInventory} 
                      onChange={(e) => setFormData({...formData, isInventory: e.target.checked})}
                      className="w-5 h-5 accent-blue-600 rounded cursor-pointer"
                    />
                 </div>
                 <label htmlFor="isInventory" className="cursor-pointer">
                    <p className="text-xs font-black text-blue-700">Gunakan Split Logic</p>
                    <p className="text-[10px] text-blue-600/70 font-medium leading-relaxed mt-0.5">
                       Aktifkan jika kategori ini adalah barang stok (beras, telur, dsb) yang dikonsumsi harian.
                    </p>
                 </label>
              </div>

              <div className="flex gap-4 pt-4">
                <button 
                  type="button" 
                  onClick={() => setShowModal(false)}
                  className="flex-1 px-4 py-4 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-2xl font-bold transition-colors text-sm"
                >
                  Batal
                </button>
                <button 
                  type="submit" 
                  className="flex-1 px-4 py-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-bold transition-colors shadow-lg shadow-emerald-100 text-sm"
                >
                  Simpan Kategori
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
