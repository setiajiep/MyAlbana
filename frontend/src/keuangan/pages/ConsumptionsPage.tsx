import { useState, useEffect } from 'react';
import { 
  Utensils, 
  Calendar, 
  Info,
  Clock
} from 'lucide-react';

type Consumption = {
  id: number;
  date: string;
  itemName: string;
  allocatedAmount: number;
  note?: string;
};

import { API_URL } from '../lib/config';

export default function ConsumptionsPage() {
  const [consumptions, setConsumptions] = useState<Consumption[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const res = await fetch(`${API_URL}/api/keuangan/consumptions`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('myalbana_token')}` },
      });
      const data = await res.json();
      setConsumptions(data);
    } catch (err) {
      console.error('Failed to fetch consumptions', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const formatIDR = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 sm:p-6 md:p-8 lg:p-10">
      <div className="max-w-[1600px] mx-auto space-y-6">
      <div className="mb-12">
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Laporan Konsumsi Harian</h1>
        <p className="text-slate-500 text-sm mt-1 font-medium flex items-center gap-2">
           <Info size={14} className="text-emerald-600" />
           View akrual penggunaan dana (Consumption Basis).
        </p>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-32 text-slate-400 gap-4">
           <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full motion-safe:animate-spin"></div>
           <p className="font-medium text-sm tracking-wide">Menghitung konsumsi harian...</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-[32px] overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50">
                  <th className="px-8 py-5 text-[10px] font-black text-slate-400">
                     <div className="flex items-center gap-2"><Calendar size={12} /> Tanggal</div>
                  </th>
                  <th className="px-8 py-5 text-[10px] font-black text-slate-400">
                     <div className="flex items-center gap-2"><Utensils size={12} /> Nama Item</div>
                  </th>
                  <th className="px-8 py-5 text-[10px] font-black text-slate-400 text-right">
                     <div className="flex items-center gap-2 justify-end"><Clock size={12} /> Alokasi Biaya</div>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {consumptions.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50 transition-colors group">
                    <td className="px-8 py-5 font-bold text-slate-400 text-sm">
                       {new Date(c.date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </td>
                    <td className="px-8 py-5">
                       <span className="font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">{c.itemName}</span>
                       {c.note && <p className="text-[10px] text-slate-400 italic mt-0.5">{c.note}</p>}
                    </td>
                    <td className="px-8 py-5 text-right font-black text-emerald-600 text-lg tabular-nums">
                       {formatIDR(c.allocatedAmount)}
                    </td>
                  </tr>
                ))}
                {consumptions.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-8 py-32 text-center text-slate-400 italic text-sm">Belum ada data konsumsi tercatat.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
