import { useState, useEffect, useMemo } from 'react';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Tag,
  AlertCircle,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { API_URL } from '../lib/config';

type Category = {
  id: string;
  name: string;
  type: 'INCOME' | 'EXPENSE';
  group?: string | null;
  unit?: string | null;
  isInventory: boolean;
  isActive: boolean;
};

type FilterTab = 'ALL' | 'INCOME' | 'EXPENSE';

const SYSTEM_IDS = new Set([
  'MUTASI_KELUAR',
  'MUTASI_MASUK',
  'IN_TRANSFER',
  'OUT_TRANSFER',
  'PENYESUAIAN_MASUK',
  'PENYESUAIAN_KELUAR',
]);

function generateId(name: string, type: 'INCOME' | 'EXPENSE') {
  const prefix = type === 'INCOME' ? 'IN' : 'OUT';
  const cleanedName = name
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, '')
    .trim()
    .replace(/\s+/g, '_');
  return cleanedName ? `${prefix}_${cleanedName}` : `${prefix}_`;
}

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<FilterTab>('ALL');

  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    id: '',
    name: '',
    type: 'EXPENSE' as 'INCOME' | 'EXPENSE',
  });

  const fetchData = async () => {
    setError(null);
    try {
      const res = await fetch(`${API_URL}/api/keuangan/categories`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('myalbana_token')}` },
      });
      if (!res.ok) {
        throw new Error(`Gagal memuat kategori (status ${res.status})`);
      }
      const data = await res.json();
      setCategories(Array.isArray(data) ? data : []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal memuat daftar kategori.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();

    const handleSync = () => fetchData();
    window.addEventListener('albana:sync-data', handleSync);
    return () => window.removeEventListener('albana:sync-data', handleSync);
  }, []);

  const counts = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const c of categories) {
      if (c.type === 'INCOME') income += 1;
      else expense += 1;
    }
    return { total: categories.length, income, expense };
  }, [categories]);

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return categories
      .filter((c) => {
        if (activeTab !== 'ALL' && c.type !== activeTab) return false;
        if (!q) return true;
        return (
          c.name.toLowerCase().includes(q) ||
          c.id.toLowerCase().includes(q) ||
          (c.group || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (a.type !== b.type) return a.type === 'INCOME' ? -1 : 1;
        return a.name.localeCompare(b.name, 'id');
      });
  }, [categories, activeTab, searchQuery]);

  const openCreateModal = () => {
    setEditingCategory(null);
    setFormError(null);
    setFormData({ id: '', name: '', type: activeTab === 'INCOME' ? 'INCOME' : 'EXPENSE' });
    setShowModal(true);
  };

  const openEditModal = (cat: Category) => {
    setEditingCategory(cat);
    setFormError(null);
    setFormData({ id: cat.id, name: cat.name, type: cat.type });
    setShowModal(true);
  };

  const handleNameChange = (name: string) => {
    if (!editingCategory) {
      setFormData((prev) => ({ ...prev, name, id: generateId(name, prev.type) }));
    } else {
      setFormData((prev) => ({ ...prev, name }));
    }
  };

  const handleTypeChange = (type: 'INCOME' | 'EXPENSE') => {
    if (!editingCategory) {
      setFormData((prev) => ({ ...prev, type, id: generateId(prev.name, type) }));
    } else {
      setFormData((prev) => ({ ...prev, type }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = formData.name.trim();
    const finalId = editingCategory ? editingCategory.id : (formData.id.trim() || generateId(trimmedName, formData.type));

    if (!trimmedName) {
      setFormError('Nama kategori wajib diisi.');
      return;
    }

    setSaving(true);
    setFormError(null);

    const method = editingCategory ? 'PUT' : 'POST';
    const url = editingCategory
      ? `${API_URL}/api/keuangan/categories/${editingCategory.id}`
      : `${API_URL}/api/keuangan/categories`;

    const payload = editingCategory
      ? {
          name: trimmedName,
          type: formData.type,
          group: editingCategory.group ?? null,
          unit: editingCategory.unit || 'Rupiah',
          isInventory: editingCategory.isInventory,
          isActive: editingCategory.isActive,
        }
      : {
          id: finalId,
          name: trimmedName,
          type: formData.type,
          isInventory: false,
        };

    try {
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('myalbana_token')}`,
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        setFormError(errBody.error || 'Gagal menyimpan kategori. Pastikan kode kategori belum digunakan.');
        return;
      }

      setShowModal(false);
      setEditingCategory(null);
      setFormData({ id: '', name: '', type: 'EXPENSE' });
      await fetchData();
    } catch {
      setFormError('Terjadi kesalahan jaringan saat menyimpan kategori.');
    } finally {
      setSaving(false);
    }
  };

  const deleteCategory = async (cat: Category) => {
    if (!confirm(`Hapus kategori "${cat.name}"?`)) return;
    try {
      const res = await fetch(`${API_URL}/api/keuangan/categories/${cat.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${localStorage.getItem('myalbana_token')}` },
      });
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        alert(errBody.error || 'Gagal menghapus kategori.');
        return;
      }
      await fetchData();
    } catch {
      alert('Terjadi kesalahan jaringan saat menghapus kategori.');
    }
  };

  const tabs: Array<{ key: FilterTab; label: string; count: number }> = [
    { key: 'ALL', label: 'Semua', count: counts.total },
    { key: 'INCOME', label: 'Pemasukan', count: counts.income },
    { key: 'EXPENSE', label: 'Pengeluaran', count: counts.expense },
  ];

  return (
    <div className="min-h-full bg-canvas text-ink p-4 sm:p-6 md:p-7">
      <div className="max-w-[1440px] mx-auto space-y-5">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-bold text-ink tracking-tight">
              Master Kategori
            </h1>
            <p className="text-ink-secondary text-xs sm:text-sm">
              Kelola daftar pos pemasukan dan pengeluaran keuangan pondok.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="w-full sm:w-auto min-h-[44px] bg-brand-solid hover:bg-brand-hover active:bg-brand-active text-brand-ink px-5 py-2.5 rounded-xl font-semibold text-xs sm:text-sm transition-colors shadow-sm inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus size={17} strokeWidth={2.2} />
            Tambah Kategori
          </button>
        </header>

        {/* Compact Summary Strip */}
        <div className="grid grid-cols-3 gap-3 sm:gap-4">
          <div className="bg-surface border border-line rounded-2xl p-4 sm:px-5 sm:py-4">
            <p className="text-[11px] sm:text-xs font-medium text-ink-muted">Total kategori</p>
            <p className="text-xl sm:text-2xl font-bold text-ink tabular-nums mt-1">{counts.total}</p>
          </div>
          <div className="bg-surface border border-line rounded-2xl p-4 sm:px-5 sm:py-4">
            <p className="text-[11px] sm:text-xs font-medium text-ink-muted flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-brand flex-shrink-0" />
              Pemasukan
            </p>
            <p className="text-xl sm:text-2xl font-bold text-brand-solid tabular-nums mt-1">{counts.income}</p>
          </div>
          <div className="bg-surface border border-line rounded-2xl p-4 sm:px-5 sm:py-4">
            <p className="text-[11px] sm:text-xs font-medium text-ink-muted flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-500 flex-shrink-0" />
              Pengeluaran
            </p>
            <p className="text-xl sm:text-2xl font-bold text-rose-700 tabular-nums mt-1">{counts.expense}</p>
          </div>
        </div>

        {/* Main Card: Toolbar + Table / List */}
        <section className="bg-surface border border-line rounded-2xl overflow-hidden shadow-xs">
          {/* Toolbar */}
          <div className="p-4 sm:px-5 border-b border-line flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search size={16} className="text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama atau kode kategori…"
                className="w-full min-h-[40px] pl-10 pr-9 py-2 bg-canvas border border-line rounded-xl text-xs sm:text-sm text-ink placeholder:text-ink-muted outline-none focus:border-brand focus:ring-2 focus:ring-brand/15 transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Hapus pencarian"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-ink-muted hover:text-ink rounded-lg cursor-pointer"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <div className="inline-flex items-center gap-1 bg-surface-subtle p-1 rounded-xl border border-line self-start md:self-auto">
              {tabs.map((tab) => {
                const active = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={cn(
                      'min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap',
                      active
                        ? 'bg-surface text-ink shadow-xs border border-line'
                        : 'text-ink-secondary hover:text-ink border border-transparent'
                    )}
                  >
                    <span>{tab.label}</span>
                    <span className={cn(
                      'text-[11px] tabular-nums px-1.5 py-0.5 rounded-md',
                      active ? 'bg-surface-subtle text-ink-secondary' : 'text-ink-muted'
                    )}>
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Content */}
          {error ? (
            <div className="p-8 text-center space-y-3">
              <AlertCircle size={24} className="text-rose-600 mx-auto" />
              <p className="text-sm font-medium text-ink">{error}</p>
              <button
                type="button"
                onClick={fetchData}
                className="min-h-[40px] px-4 py-2 bg-surface-subtle hover:bg-line text-ink rounded-xl text-xs font-semibold transition-colors cursor-pointer"
              >
                Coba lagi
              </button>
            </div>
          ) : loading ? (
            <div className="flex flex-col items-center justify-center py-20 text-ink-muted gap-3">
              <div className="w-7 h-7 border-3 border-brand border-t-transparent rounded-full motion-safe:animate-spin" />
              <p className="text-xs font-medium">Memuat daftar kategori…</p>
            </div>
          ) : filteredCategories.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 px-4 text-center gap-2">
              <div className="w-11 h-11 rounded-xl bg-surface-subtle text-ink-muted flex items-center justify-center">
                <Tag size={20} />
              </div>
              <p className="text-sm font-semibold text-ink">Tidak ada kategori yang cocok</p>
              <p className="text-xs text-ink-secondary">
                {searchQuery ? 'Coba kata kunci lain atau ubah filter tipe transaksi.' : 'Tambahkan kategori baru untuk mulai mengelompokkan transaksi.'}
              </p>
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-surface-subtle border-b border-line text-ink-secondary text-xs font-semibold">
                      <th className="py-3 px-5 w-14 text-center">No</th>
                      <th className="py-3 px-4">Nama kategori</th>
                      <th className="py-3 px-4 w-72">Kode</th>
                      <th className="py-3 px-4 w-36">Tipe</th>
                      <th className="py-3 px-5 w-28 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line text-sm">
                    {filteredCategories.map((cat, idx) => {
                      const isIncome = cat.type === 'INCOME';
                      const isSystem = SYSTEM_IDS.has(cat.id);
                      return (
                        <tr key={cat.id} className="hover:bg-canvas transition-colors">
                          <td className="py-3.5 px-5 text-center text-xs text-ink-muted tabular-nums">
                            {idx + 1}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2.5">
                              <span
                                className={cn(
                                  'w-2 h-2 rounded-full flex-shrink-0',
                                  isIncome ? 'bg-brand' : 'bg-rose-500'
                                )}
                              />
                              <span className="font-semibold text-ink">{cat.name}</span>
                              {isSystem && (
                                <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-surface-subtle text-ink-muted border border-line">
                                  Sistem
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <code className="text-xs font-mono text-ink-secondary bg-canvas border border-line px-2 py-1 rounded-lg">
                              {cat.id}
                            </code>
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={cn(
                                'inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border',
                                isIncome
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-rose-50 text-rose-700 border-rose-200'
                              )}
                            >
                              {isIncome ? 'Pemasukan' : 'Pengeluaran'}
                            </span>
                          </td>
                          <td className="py-3.5 px-5 text-right">
                            <div className="inline-flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => openEditModal(cat)}
                                title={`Edit ${cat.name}`}
                                aria-label={`Edit ${cat.name}`}
                                className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-ink-muted hover:text-brand-solid hover:bg-emerald-50 transition-colors cursor-pointer"
                              >
                                <Pencil size={15} />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteCategory(cat)}
                                title={`Hapus ${cat.name}`}
                                aria-label={`Hapus ${cat.name}`}
                                className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-ink-muted hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Compact List */}
              <div className="md:hidden divide-y divide-line">
                {filteredCategories.map((cat) => {
                  const isIncome = cat.type === 'INCOME';
                  const isSystem = SYSTEM_IDS.has(cat.id);
                  return (
                    <div key={cat.id} className="p-4 flex items-center justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={cn(
                              'w-2 h-2 rounded-full flex-shrink-0',
                              isIncome ? 'bg-brand' : 'bg-rose-500'
                            )}
                          />
                          <p className="text-sm font-semibold text-ink truncate">{cat.name}</p>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 pl-4">
                          <span
                            className={cn(
                              'text-[11px] font-semibold px-2 py-0.5 rounded-full border',
                              isIncome
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-rose-50 text-rose-700 border-rose-200'
                            )}
                          >
                            {isIncome ? 'Pemasukan' : 'Pengeluaran'}
                          </span>
                          {isSystem && (
                            <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-surface-subtle text-ink-muted border border-line">
                              Sistem
                            </span>
                          )}
                          <code className="text-[11px] font-mono text-ink-muted truncate max-w-[180px]">
                            {cat.id}
                          </code>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 flex-shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditModal(cat)}
                          aria-label={`Edit ${cat.name}`}
                          className="w-10 h-10 inline-flex items-center justify-center rounded-xl text-ink-muted hover:text-brand-solid hover:bg-emerald-50 transition-colors cursor-pointer"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteCategory(cat)}
                          aria-label={`Hapus ${cat.name}`}
                          className="w-10 h-10 inline-flex items-center justify-center rounded-xl text-ink-muted hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Footer summary */}
              <div className="px-5 py-3 bg-canvas border-t border-line text-xs text-ink-muted flex justify-between items-center">
                <span>Menampilkan {filteredCategories.length} dari {counts.total} kategori</span>
              </div>
            </>
          )}
        </section>

        {/* Modal Create / Edit */}
        {showModal && (
          <div
            className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-ink/45"
            onClick={() => !saving && setShowModal(false)}
          >
            <div
              className="bg-surface border border-line w-full max-w-md rounded-2xl shadow-xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-6 py-4 border-b border-line flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-ink">
                    {editingCategory ? 'Edit kategori' : 'Tambah kategori baru'}
                  </h2>
                  <p className="text-xs text-ink-muted mt-0.5">
                    {editingCategory ? 'Perbarui nama atau tipe kategori transaksi.' : 'Kode kategori dibuat otomatis dari nama.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => !saving && setShowModal(false)}
                  aria-label="Tutup modal"
                  className="w-9 h-9 rounded-lg hover:bg-surface-subtle text-ink-muted hover:text-ink inline-flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-5">
                {formError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium flex items-start gap-2">
                    <AlertCircle size={15} className="flex-shrink-0 mt-0.5" />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label htmlFor="cat-name" className="text-xs font-semibold text-ink-secondary">
                    Nama kategori
                  </label>
                  <input
                    id="cat-name"
                    type="text"
                    value={formData.name}
                    onChange={(e) => handleNameChange(e.target.value)}
                    placeholder="Contoh: Biaya listrik bulanan"
                    className="w-full min-h-[44px] bg-canvas border border-line rounded-xl px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-brand/15 focus:border-brand transition-colors text-sm text-ink placeholder:text-ink-muted"
                    autoFocus
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-ink-secondary">
                    Tipe transaksi
                  </span>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleTypeChange('INCOME')}
                      className={cn(
                        'min-h-[44px] px-3 py-2.5 rounded-xl font-semibold text-xs transition-colors border inline-flex items-center justify-center gap-2 cursor-pointer',
                        formData.type === 'INCOME'
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-700'
                          : 'bg-surface border-line text-ink-secondary hover:bg-canvas'
                      )}
                    >
                      <span className={cn('w-2 h-2 rounded-full', formData.type === 'INCOME' ? 'bg-brand' : 'bg-line-strong')} />
                      Pemasukan
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTypeChange('EXPENSE')}
                      className={cn(
                        'min-h-[44px] px-3 py-2.5 rounded-xl font-semibold text-xs transition-colors border inline-flex items-center justify-center gap-2 cursor-pointer',
                        formData.type === 'EXPENSE'
                          ? 'bg-rose-50 border-rose-500 text-rose-700'
                          : 'bg-surface border-line text-ink-secondary hover:bg-canvas'
                      )}
                    >
                      <span className={cn('w-2 h-2 rounded-full', formData.type === 'EXPENSE' ? 'bg-rose-500' : 'bg-line-strong')} />
                      Pengeluaran
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="cat-id" className="text-xs font-semibold text-ink-secondary">
                    Kode kategori
                  </label>
                  <input
                    id="cat-id"
                    type="text"
                    value={formData.id}
                    onChange={(e) => setFormData({ ...formData, id: e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, '') })}
                    placeholder="Otomatis dari nama kategori"
                    disabled={!!editingCategory}
                    className="w-full min-h-[42px] bg-canvas border border-line rounded-xl px-3.5 py-2 font-mono text-xs text-ink-secondary outline-none focus:border-brand disabled:opacity-70"
                    required
                  />
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-line">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => setShowModal(false)}
                    className="min-h-[44px] px-4 py-2.5 bg-surface border border-line hover:bg-surface-subtle text-ink-secondary rounded-xl font-semibold transition-colors text-xs sm:text-sm cursor-pointer disabled:opacity-50"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="min-h-[44px] px-5 py-2.5 bg-brand-solid hover:bg-brand-hover active:bg-brand-active text-brand-ink rounded-xl font-semibold transition-colors text-xs sm:text-sm shadow-sm cursor-pointer disabled:opacity-50"
                  >
                    {saving ? 'Menyimpan…' : (editingCategory ? 'Simpan perubahan' : 'Simpan kategori')}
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
