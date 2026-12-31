import { Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { API_URL } from '../lib/config';

export default function PublicPortal() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${API_URL}/api/public/keuangan/summary`)
      .then(async res => {
        if (!res.ok) {
          throw new Error(`Gagal memuat portal transparansi (status: ${res.status})`);
        }
        return res.json();
      })
      .then(d => {
        setData(d);
        setLoading(false);
      })
      .catch(err => {
        console.error('Failed to load public portal:', err);
        setError(err.message || 'Gagal memuat data');
        setLoading(false);
      });
  }, []);

  const formatIDR = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-white font-sans">
        <nav className="border-b border-slate-800 bg-slate-900 sticky top-0 z-50">
          <div className="max-w-5xl mx-auto px-6 py-4 flex justify-between items-center">
            <span className="text-lg font-bold tracking-tight text-emerald-500">Portal Keuangan Albana</span>
            <div className="w-28 h-6 bg-slate-800/80 rounded-full motion-safe:animate-pulse"></div>
          </div>
        </nav>
        <main className="max-w-5xl mx-auto px-6 py-12 motion-safe:animate-pulse space-y-12">
          <header className="text-center space-y-3">
            <div className="w-64 h-8 bg-slate-800/80 rounded-2xl mx-auto"></div>
            <div className="w-80 h-4 bg-slate-850 rounded-lg mx-auto"></div>
          </header>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="p-8 bg-slate-900/90 border border-slate-800 rounded-3xl h-40 flex flex-col justify-between">
              <div className="w-36 h-4 bg-slate-800/70 rounded-lg mx-auto"></div>
              <div className="w-48 h-10 bg-slate-800/70 rounded-2xl mx-auto"></div>
            </div>
            <div className="p-8 bg-slate-900/90 border border-slate-800 rounded-3xl h-40 flex flex-col justify-between">
              <div className="w-36 h-4 bg-slate-800/70 rounded-lg mx-auto"></div>
              <div className="w-48 h-10 bg-slate-800/70 rounded-2xl mx-auto"></div>
            </div>
          </div>
          <div className="space-y-4">
            <div className="w-40 h-6 bg-slate-800/80 rounded-lg mb-6"></div>
            {[1, 2, 3].map((i) => (
              <div key={i} className="p-5 bg-slate-900/80 border border-slate-800/80 rounded-2xl h-20 flex justify-between items-center">
                <div className="space-y-2">
                  <div className="w-36 h-4 bg-slate-800 rounded-lg"></div>
                  <div className="w-24 h-3 bg-slate-800/60 rounded-lg"></div>
                </div>
                <div className="w-28 h-6 bg-slate-800/80 rounded-lg"></div>
              </div>
            ))}
          </div>
        </main>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-white p-6">
        <div className="max-w-md text-center bg-slate-900 border border-slate-800 p-8 rounded-3xl">
          <h2 className="text-xl font-bold text-red-400 mb-2">Terjadi Kendala</h2>
          <p className="text-sm text-slate-400 mb-6">{error || 'Data portal tidak tersedia saat ini.'}</p>
          <button 
            onClick={() => window.location.reload()}
            className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 rounded-xl font-bold text-sm transition-colors"
          >
            Muat Ulang Halaman
          </button>
        </div>
      </div>
    );
  }

  const income = data.cashFlow?.find((s: any) => s.type === 'INCOME')?.total || 0;
  const expense = data.cashFlow?.find((s: any) => s.type === 'EXPENSE')?.total || 0;
  const saldo = income - expense;
  const lastTxs = data.lastTransactions || [];

  return (
    <div className="min-h-screen bg-slate-950 text-white font-sans">
      <nav className="border-b border-slate-800 bg-slate-900 sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-6 py-4 flex justify-between items-center">
          <Link to="/" className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-emerald-400">
            <img src="/LOGO.png" alt="Logo PP Burhan Albana" className="w-8 h-8 rounded-lg object-contain bg-white/5 p-0.5" />
            <span>Portal Keuangan Albana</span>
          </Link>
          <span className="text-xs bg-emerald-500/10 text-emerald-400 px-3 py-1 rounded-full font-semibold">Laporan Publik</span>
        </div>
      </nav>

      <main className="max-w-5xl mx-auto px-6 py-12">
        <header className="mb-12 text-center">
          <h1 className="text-3xl font-bold text-white mb-3">Laporan Transparansi Dana</h1>
          <p className="text-slate-400">Ringkasan penerimaan dan penggunaan dana operasional Pondok Pesantren Burhan Albana.</p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <div className="p-7 bg-slate-900 border border-slate-800 rounded-3xl text-center">
            <h2 className="text-slate-400 text-sm font-semibold mb-2">Total Donasi Masuk</h2>
            <p className="text-3xl font-bold text-emerald-400 tabular-nums">{formatIDR(income)}</p>
          </div>
          <div className="p-7 bg-slate-900 border border-slate-800 rounded-3xl text-center">
            <h2 className="text-slate-400 text-sm font-semibold mb-2">Total Dana Terpakai</h2>
            <p className="text-3xl font-bold text-red-400 tabular-nums">{formatIDR(expense)}</p>
          </div>
          <div className="p-7 bg-slate-900 border border-emerald-500/30 rounded-3xl text-center">
            <h2 className="text-slate-400 text-sm font-semibold mb-2">Saldo Bersih Tercatat</h2>
            <p className={`text-3xl font-bold tabular-nums ${saldo >= 0 ? 'text-white' : 'text-red-400'}`}>{formatIDR(saldo)}</p>
          </div>
        </div>

        <section>
          <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
            <span className="w-1.5 h-6 bg-emerald-500 rounded-full"></span>
            Transaksi Terakhir
          </h3>
          <div className="space-y-4">
            {lastTxs.length === 0 ? (
              <p className="text-slate-500 text-sm italic">Belum ada transaksi publik tercatat.</p>
            ) : (
              lastTxs.map((tx: any) => (
                <div key={tx.id} className="bg-slate-900/50 border border-slate-800 p-4 rounded-2xl flex justify-between items-center">
                  <div>
                    <p className="font-bold">{tx.category?.name || 'Transaksi'}</p>
                    <p className="text-xs text-slate-500">{tx.date} • {tx.note || 'Tanpa catatan'}</p>
                  </div>
                  <p className={`font-bold ${tx.category?.type === 'INCOME' ? 'text-emerald-400' : 'text-red-400'}`}>
                    {tx.category?.type === 'INCOME' ? '+' : '-'}{formatIDR(tx.amount)}
                  </p>
                </div>
              ))
            )}
          </div>
        </section>

        <footer className="mt-20 text-center text-slate-500 text-sm">
          <p>Pondok Pesantren Burhan Albana</p>
          <p className="mt-1">&copy; 2026 Albana Cash Flow</p>
        </footer>
      </main>
    </div>
  );
}
