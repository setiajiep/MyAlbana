import { useState, useEffect, useCallback } from 'react';
import {
  X,
  Plus,
  Trash2,
  Pencil,
  FileDown,
  Copy,
  ImagePlus,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import { API_URL } from '../../lib/config';
import type { WalletItem } from './WalletFormModal';
import {
  downloadRabPlanPdf,
  downloadSpjPdf,
  type BudgetLineItem,
  type WalletBudgetSummary,
} from '../../lib/budgetPdfGenerator';

type CategoryItem = {
  id: string;
  name: string;
  type: string;
  isActive?: boolean;
};

type WalletBudgetModalProps = {
  isOpen: boolean;
  wallet: WalletItem | null;
  initialMonth?: string;
  initialEditItem?: BudgetLineItem | null;
  onClose: () => void;
  onChanged?: () => void;
};

const EXCLUDED_CATS = new Set([
  'MUTASI_KELUAR',
  'MUTASI_MASUK',
  'IN_TRANSFER',
  'OUT_TRANSFER',
  'PENYESUAIAN_MASUK',
  'PENYESUAIAN_KELUAR',
]);

function getDefaultMonth() {
  const now = new Date();
  const wib = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  return wib.toISOString().slice(0, 7);
}

const formatIDR = (amount: number) =>
  `${amount < 0 ? '-' : ''}` +
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(Math.abs(amount));

export default function WalletBudgetModal({
  isOpen,
  wallet,
  initialMonth,
  initialEditItem,
  onClose,
  onChanged,
}: WalletBudgetModalProps) {
  const [month, setMonth] = useState(initialMonth || getDefaultMonth());
  const [summary, setSummary] = useState<WalletBudgetSummary | null>(null);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(false);

  // Form state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [categoryId, setCategoryId] = useState('');
  const [uraian, setUraian] = useState('');
  const [satuan, setSatuan] = useState('');
  const [qty, setQty] = useState('');
  const [unitPrice, setUnitPrice] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [isRecurring, setIsRecurring] = useState(true);
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);
  const [attachmentPreview, setAttachmentPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [copying, setCopying] = useState(false);

  // Ukhro Calculator state (for UKHRO SABILILLAH wallet)
  const isUkhroWallet = wallet?.id === 'ukhro_sabilillah_1787133741799';
  const [uPribadi, setUPribadi] = useState(780000);
  const [uPasangan, setUPasangan] = useState(60000);
  const [uAnakJml, setUAnakJml] = useState(0);
  const [uBerasKg, setUBerasKg] = useState(25);
  const [uLaukJiwa, setULaukJiwa] = useState(2);

  const parseUkhroNoteToCalc = (noteText: string | null) => {
    if (!noteText) return;
    const pribadiM = noteText.match(/Pribadi\s+(\d+)\s*rb/i);
    const pasanganM = noteText.match(/(?:Istri|Suami)\s+(\d+)\s*rb/i);
    const anakM = noteText.match(/(\d+)\s*Anak/i);
    const berasM = noteText.match(/Beras\s+(\d+)\s*kg/i);
    const laukM = noteText.match(/Lauk\s+(\d+)\s*jiwa/i);
    if (pribadiM) setUPribadi(Number(pribadiM[1]) * 1000);
    if (pasanganM) setUPasangan(Number(pasanganM[1]) * 1000);
    if (anakM) setUAnakJml(Number(anakM[1]));
    if (berasM) setUBerasKg(Number(berasM[1]));
    if (laukM) setULaukJiwa(Number(laukM[1]));
  };

  const applyUkhroCalc = (
    pribadi: number,
    pasangan: number,
    anakJml: number,
    berasKg: number,
    laukJiwa: number
  ) => {
    const anakRp = anakJml * 60000;
    const berasRp = berasKg * 15000;
    const laukRp = laukJiwa * 260000;
    const total = pribadi + pasangan + anakRp + berasRp + laukRp;
    setAmount(String(total));
    setUnitPrice(String(total));
    if (!qty) setQty('1');
    const rb = (v: number) => `${Math.round(v / 1000).toLocaleString('id-ID')}rb`;
    const pairLabel = (satuan || '').toUpperCase().includes('IBU') ? 'Suami' : 'Istri';
    setNote(
      `Pribadi ${rb(pribadi)}, ${pairLabel} ${rb(pasangan)}, ${anakJml} Anak (${rb(anakRp)}), Beras ${berasKg}kg (${rb(berasRp)}), Lauk ${laukJiwa} jiwa (${rb(laukRp)})`
    );
  };

  const setPickedFile = useCallback((file: File | null) => {
    setAttachmentFile(file);
    setAttachmentPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return file ? URL.createObjectURL(file) : null;
    });
  }, []);

  // Global clipboard paste handler while modal is open (Ctrl+V screenshot)
  useEffect(() => {
    if (!isOpen) return;
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          const blob = items[i].getAsFile();
          if (blob) {
            const ext = blob.type.split('/')[1] || 'png';
            const file = new File([blob], `screenshot-${Date.now()}.${ext}`, {
              type: blob.type,
            });
            setPickedFile(file);
            e.preventDefault();
            break;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [isOpen, setPickedFile]);

  const authHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem('myalbana_token')}`,
  });

  const loadData = useCallback(async () => {
    if (!wallet) return;
    setLoading(true);
    try {
      const [budgetRes, catRes] = await Promise.all([
        fetch(`${API_URL}/api/keuangan/wallets/${wallet.id}/budgets?month=${month}`, {
          headers: authHeaders(),
        }),
        fetch(`${API_URL}/api/keuangan/categories`, { headers: authHeaders() }),
      ]);
      if (budgetRes.ok) {
        setSummary(await budgetRes.json());
      }
      if (catRes.ok) {
        const allCats: CategoryItem[] = await catRes.json();
        setCategories(
          allCats.filter(
            (c) =>
              c.type === 'EXPENSE' &&
              c.isActive !== false &&
              !EXCLUDED_CATS.has(c.id)
          )
        );
      }
    } catch (err) {
      console.error('Failed to load wallet budgets:', err);
    } finally {
      setLoading(false);
    }
  }, [wallet, month]);

  useEffect(() => {
    if (isOpen && wallet) {
      loadData();
    }
  }, [isOpen, wallet, loadData]);

  useEffect(() => {
    if (initialMonth) setMonth(initialMonth);
  }, [initialMonth]);

  useEffect(() => {
    if (isOpen && initialEditItem) {
      setEditingId(initialEditItem.id);
      setCategoryId(initialEditItem.categoryId);
      setUraian(initialEditItem.uraian || '');
      setSatuan(initialEditItem.satuan || '');
      setQty(
        initialEditItem.qty !== null && initialEditItem.qty !== undefined
          ? String(initialEditItem.qty)
          : ''
      );
      setUnitPrice(
        initialEditItem.unitPrice !== null && initialEditItem.unitPrice !== undefined
          ? String(initialEditItem.unitPrice)
          : ''
      );
      setAmount(initialEditItem.budget !== null ? String(initialEditItem.budget) : '');
      setNote(initialEditItem.note || '');
      setIsRecurring(initialEditItem.isRecurring);
      setPickedFile(null);
      if (isUkhroWallet) parseUkhroNoteToCalc(initialEditItem.note);
    } else if (isOpen && !initialEditItem) {
      setEditingId(null);
      setCategoryId('');
      setUraian('');
      setSatuan('');
      setQty('');
      setUnitPrice('');
      setAmount('');
      setNote('');
      setIsRecurring(true);
      setPickedFile(null);
    }
  }, [isOpen, initialEditItem]);

  if (!isOpen || !wallet) return null;

  const resetForm = () => {
    setEditingId(null);
    setCategoryId('');
    setUraian('');
    setSatuan('');
    setQty('');
    setUnitPrice('');
    setAmount('');
    setNote('');
    setIsRecurring(true);
    setPickedFile(null);
  };

  const handleEditItem = (item: BudgetLineItem) => {
    setEditingId(item.id);
    setCategoryId(item.categoryId);
    setUraian(item.uraian || '');
    setSatuan(item.satuan || '');
    setQty(item.qty !== null && item.qty !== undefined ? String(item.qty) : '');
    setUnitPrice(item.unitPrice !== null && item.unitPrice !== undefined ? String(item.unitPrice) : '');
    setAmount(item.budget !== null ? String(item.budget) : '');
    setNote(item.note || '');
    setIsRecurring(item.isRecurring);
    setPickedFile(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryId || amount === '') {
      alert('Pilih kategori dan isi nominal anggaran.');
      return;
    }
    setSaving(true);
    try {
      let attachmentKey: string | null = null;
      if (attachmentFile) {
        const fd = new FormData();
        fd.append('file', attachmentFile);
        const upRes = await fetch(`${API_URL}/api/keuangan/wallets/budgets/upload`, {
          method: 'POST',
          headers: authHeaders(),
          body: fd,
        });
        if (upRes.ok) {
          const upData = await upRes.json();
          attachmentKey = upData.key;
        }
      }

      const res = await fetch(`${API_URL}/api/keuangan/wallets/${wallet.id}/budgets`, {
        method: 'PUT',
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingId,
          month,
          categoryId,
          uraian: uraian.trim() || null,
          satuan: satuan.trim() || null,
          qty: qty !== '' ? Number(qty) : null,
          unitPrice: unitPrice !== '' ? Number(unitPrice) : null,
          amount: Number(amount),
          note: note.trim() || null,
          isRecurring,
          attachmentKey,
        }),
      });
      if (res.ok) {
        resetForm();
        await loadData();
        onChanged?.();
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err.error || 'Gagal menyimpan anggaran.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: BudgetLineItem) => {
    if (!item.id) return;
    if (!confirm(`Hapus pos anggaran "${item.categoryName}" untuk bulan ${month}?`)) return;
    const res = await fetch(`${API_URL}/api/keuangan/wallets/${wallet.id}/budgets/${item.id}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    if (res.ok) {
      await loadData();
      onChanged?.();
    }
  };

  const handleCopyPrev = async () => {
    setCopying(true);
    try {
      const res = await fetch(`${API_URL}/api/keuangan/wallets/${wallet.id}/budgets/copy-prev`, {
        method: 'POST',
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ month }),
      });
      if (res.ok) {
        const data = await res.json();
        await loadData();
        onChanged?.();
        if (data.copiedCount === 0) {
          alert('Semua pos rutin sudah aktif atau belum ada anggaran rutin sebelumnya.');
        }
      }
    } finally {
      setCopying(false);
    }
  };

  const handleExportRabPdf = async () => {
    if (!summary) return;
    await downloadRabPlanPdf([summary], month, wallet.name);
  };

  const handleExportSpjPdf = async () => {
    if (!summary) return;
    await downloadSpjPdf([summary], month, wallet.name);
  };

  const budgetedItems = summary?.items.filter((i) => !i.isUnbudgeted) || [];
  const unbudgetedItems = summary?.items.filter((i) => i.isUnbudgeted) || [];
  const hasInherited = budgetedItems.some((i) => i.isInherited);

  return (
    <div className="fixed inset-0 z-[70] flex flex-col md:items-center md:justify-center p-0 md:p-6 bg-slate-900/60 backdrop-blur-sm">
      <div className="bg-white w-full h-full md:h-auto md:max-h-[92vh] md:max-w-2xl rounded-none md:rounded-3xl shadow-2xl flex flex-col overflow-hidden border-0 md:border border-slate-200">
        {/* Header */}
        <div className="px-5 py-4 bg-white border-b border-slate-100 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-slate-900 truncate">
              Anggaran: {wallet.name}
            </h2>
            <p className="text-xs text-slate-500 truncate">
              Pos anggaran bulanan (RAB) &amp; realisasi pengeluaran
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="w-11 h-11 rounded-2xl hover:bg-slate-100 bg-slate-50 flex items-center justify-center text-slate-500 shrink-0"
          >
            <X size={20} />
          </button>
        </div>

        {/* Toolbar */}
        <div className="px-5 py-3 bg-slate-50 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm font-semibold text-slate-800"
          />
          <div className="flex items-center gap-2">
            {hasInherited && (
              <button
                type="button"
                onClick={handleCopyPrev}
                disabled={copying}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white border border-emerald-200 text-emerald-700 hover:bg-emerald-50 text-xs font-semibold flex items-center gap-1.5"
              >
                <Copy size={14} />
                {copying ? 'Menyalin...' : 'Simpan Pos Rutin'}
              </button>
            )}
            <button
              type="button"
              onClick={handleExportRabPdf}
              disabled={!summary}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <FileDown size={14} />
              PDF RAB
            </button>
            <button
              type="button"
              onClick={handleExportSpjPdf}
              disabled={!summary}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <FileDown size={14} />
              PDF SPJ
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 overscroll-contain">
          {/* Summary cards */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3">
              <p className="text-[11px] font-medium text-slate-500">Anggaran</p>
              <p className="text-sm font-bold text-slate-900 tabular-nums mt-0.5">
                {formatIDR(summary?.totalBudget || 0)}
              </p>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3">
              <p className="text-[11px] font-medium text-slate-500">Realisasi</p>
              <p className="text-sm font-bold text-slate-900 tabular-nums mt-0.5">
                {formatIDR(summary?.totalSpent || 0)}
              </p>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3">
              <p className="text-[11px] font-medium text-slate-500">Selisih</p>
              <p
                className={`text-sm font-bold tabular-nums mt-0.5 ${
                  (summary?.totalRemaining || 0) < 0 ? 'text-rose-600' : 'text-emerald-700'
                }`}
              >
                {formatIDR(summary?.totalRemaining || 0)}
              </p>
            </div>
          </div>

          {/* Add / Edit form */}
          <form onSubmit={handleSave} className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
            <p className="text-xs font-bold text-slate-700">Tambah / Revisi Pos Anggaran</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-800"
                required
              >
                <option value="">Pilih kategori...</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={uraian}
                onChange={(e) => setUraian(e.target.value)}
                placeholder="Nama item / uraian (mis. BEDCOVER)"
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-800"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="number"
                min={0}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Total Rp"
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-900 tabular-nums"
                required
              />
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              <input
                type="text"
                value={satuan}
                onChange={(e) => setSatuan(e.target.value)}
                placeholder="Satuan (Paket/Orang)"
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800"
              />
              <input
                type="number"
                step="any"
                min={0}
                value={qty}
                onChange={(e) => {
                  const v = e.target.value;
                  setQty(v);
                  if (v && unitPrice) setAmount(String(Math.round(Number(v) * Number(unitPrice))));
                }}
                placeholder="Jml"
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 tabular-nums"
              />
              <input
                type="number"
                min={0}
                value={unitPrice}
                onChange={(e) => {
                  const v = e.target.value;
                  setUnitPrice(v);
                  if (qty && v) setAmount(String(Math.round(Number(qty) * Number(v))));
                }}
                placeholder="Harga satuan (Rp)"
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 tabular-nums"
              />
            </div>

            {isUkhroWallet && (
              <div className="bg-emerald-50/60 border border-emerald-200 rounded-xl p-3 space-y-2">
                <p className="text-[11px] font-bold text-emerald-800">
                  Kalkulator Ukhro &amp; Belanja (otomatis hitung total &amp; keterangan)
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                  <label className="space-y-0.5">
                    <span className="text-[10px] text-slate-600">Pribadi (Rp)</span>
                    <input
                      type="number"
                      min={0}
                      value={uPribadi}
                      onChange={(e) => {
                        const v = Number(e.target.value || 0);
                        setUPribadi(v);
                        applyUkhroCalc(v, uPasangan, uAnakJml, uBerasKg, uLaukJiwa);
                      }}
                      className="w-full bg-white border border-emerald-200 rounded-lg px-2 py-1.5 tabular-nums font-semibold"
                    />
                  </label>
                  <label className="space-y-0.5">
                    <span className="text-[10px] text-slate-600">Istri/Suami (Rp)</span>
                    <input
                      type="number"
                      min={0}
                      value={uPasangan}
                      onChange={(e) => {
                        const v = Number(e.target.value || 0);
                        setUPasangan(v);
                        applyUkhroCalc(uPribadi, v, uAnakJml, uBerasKg, uLaukJiwa);
                      }}
                      className="w-full bg-white border border-emerald-200 rounded-lg px-2 py-1.5 tabular-nums font-semibold"
                    />
                  </label>
                  <label className="space-y-0.5">
                    <span className="text-[10px] text-slate-600">Anak (×60rb)</span>
                    <input
                      type="number"
                      min={0}
                      value={uAnakJml}
                      onChange={(e) => {
                        const v = Number(e.target.value || 0);
                        setUAnakJml(v);
                        applyUkhroCalc(uPribadi, uPasangan, v, uBerasKg, uLaukJiwa);
                      }}
                      className="w-full bg-white border border-emerald-200 rounded-lg px-2 py-1.5 tabular-nums font-semibold"
                    />
                  </label>
                  <label className="space-y-0.5">
                    <span className="text-[10px] text-slate-600">Beras kg (×15rb)</span>
                    <input
                      type="number"
                      min={0}
                      value={uBerasKg}
                      onChange={(e) => {
                        const v = Number(e.target.value || 0);
                        setUBerasKg(v);
                        applyUkhroCalc(uPribadi, uPasangan, uAnakJml, v, uLaukJiwa);
                      }}
                      className="w-full bg-white border border-emerald-200 rounded-lg px-2 py-1.5 tabular-nums font-semibold"
                    />
                  </label>
                  <label className="space-y-0.5">
                    <span className="text-[10px] text-slate-600">Lauk jiwa (×260rb)</span>
                    <input
                      type="number"
                      min={0}
                      value={uLaukJiwa}
                      onChange={(e) => {
                        const v = Number(e.target.value || 0);
                        setULaukJiwa(v);
                        applyUkhroCalc(uPribadi, uPasangan, uAnakJml, uBerasKg, v);
                      }}
                      className="w-full bg-white border border-emerald-200 rounded-lg px-2 py-1.5 tabular-nums font-semibold"
                    />
                  </label>
                </div>
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Catatan / rincian (opsional)"
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-800"
              />
              <label className="flex items-center gap-2 bg-white border border-dashed border-emerald-300 rounded-xl px-3 py-2 text-xs text-slate-600 cursor-pointer hover:bg-emerald-50/40">
                <ImagePlus size={16} className="text-emerald-600 shrink-0" />
                <span className="truncate">
                  {attachmentFile ? attachmentFile.name : 'Pilih / Ctrl+V tempel screenshot'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => setPickedFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>
            {attachmentPreview && (
              <div className="flex items-center gap-3 bg-white border border-slate-200 rounded-xl p-2">
                <img
                  src={attachmentPreview}
                  alt="Preview lampiran"
                  className="w-16 h-16 object-cover rounded-lg border border-slate-200 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-slate-800 truncate">
                    {attachmentFile?.name}
                  </p>
                  <p className="text-[11px] text-emerald-700">
                    Siap diunggah saat klik Simpan Pos
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPickedFile(null)}
                  className="w-8 h-8 rounded-lg hover:bg-rose-50 text-rose-500 flex items-center justify-center shrink-0"
                  title="Hapus foto"
                >
                  <X size={14} />
                </button>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isRecurring}
                  onChange={(e) => setIsRecurring(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                <span>Anggaran rutin (terbawa otomatis ke bulan berikutnya)</span>
              </label>
              <button
                type="submit"
                disabled={saving}
                className="min-h-[40px] px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50"
              >
                <Plus size={14} />
                {saving ? 'Menyimpan...' : 'Simpan Pos'}
              </button>
            </div>
          </form>

          {/* Budgeted items */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold text-slate-600">
              Pos beranggaran ({budgetedItems.length})
            </h3>
            {loading ? (
              <div className="text-xs text-slate-400 flex items-center gap-2 py-4">
                <RefreshCw size={14} className="motion-safe:animate-spin" /> Memuat data…
              </div>
            ) : budgetedItems.length === 0 ? (
              <p className="text-xs text-slate-400 bg-slate-50 border border-dashed border-slate-200 rounded-2xl p-4 text-center">
                Belum ada pos anggaran untuk bulan {month}.
              </p>
            ) : (
              budgetedItems.map((item) => {
                const pct = item.percentUsed ?? 0;
                const barColor =
                  pct > 100 ? 'bg-rose-500' : pct === 100 ? 'bg-emerald-600' : pct >= 80 ? 'bg-amber-500' : 'bg-emerald-500';
                return (
                  <div
                    key={item.id ?? `${item.categoryId}-${item.uraian}`}
                    className="bg-white border border-slate-200 rounded-2xl p-3.5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-bold text-slate-900">
                            {item.uraian || item.categoryName}
                          </span>
                          {item.isRecurring && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                              {item.isInherited ? `Rutin (${item.sourceMonth})` : 'Rutin'}
                            </span>
                          )}
                        </div>
                        {item.note && (
                          <p className="text-xs text-slate-500 mt-0.5">{item.note}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {item.attachmentKey && (
                          <a
                            href={`${API_URL}/api/keuangan/wallets/budgets/attachment/${encodeURIComponent(item.attachmentKey)}`}
                            target="_blank"
                            rel="noreferrer"
                            title="Lihat lampiran foto"
                            className="w-8 h-8 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-500"
                          >
                            <ExternalLink size={14} />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => handleEditItem(item)}
                          title="Revisi nominal"
                          className="w-8 h-8 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-500"
                        >
                          <Pencil size={14} />
                        </button>
                        {item.id && (
                          <button
                            type="button"
                            onClick={() => handleDelete(item)}
                            title="Hapus pos bulan ini"
                            className="w-8 h-8 rounded-lg hover:bg-rose-50 flex items-center justify-center text-rose-500"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${barColor}`}
                        style={{ width: `${Math.min(pct, 100)}%` }}
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
                      <span className="text-slate-600">
                        Realisasi: <strong className="text-slate-900">{formatIDR(item.spent)}</strong> / {formatIDR(item.budget || 0)} ({pct}%)
                      </span>
                      <span className={item.remaining < 0 ? 'font-bold text-rose-600' : 'font-bold text-emerald-700'}>
                        Selisih: {formatIDR(item.remaining)}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Unbudgeted items */}
          {unbudgetedItems.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-bold text-rose-600">
                Realisasi di luar anggaran ({unbudgetedItems.length})
              </h3>
              {unbudgetedItems.map((item) => (
                <div
                  key={item.categoryId}
                  className="bg-rose-50/50 border border-rose-100 rounded-2xl p-3 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 truncate">{item.categoryName}</p>
                    <p className="text-slate-500">Anggaran: kosong</p>
                  </div>
                  <div className="text-right tabular-nums shrink-0">
                    <p className="text-slate-700">Realisasi: <strong>{formatIDR(item.spent)}</strong></p>
                    <p className="font-bold text-rose-600">Selisih: {formatIDR(item.remaining)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
