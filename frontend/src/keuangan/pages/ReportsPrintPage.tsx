import { useEffect, useState, useRef } from 'react';
import { API_URL } from '../lib/config';

type Summary = { type: string; total: number };
type HPPStat = { date: string; totalAmount: number; hppPerSantri: number; studentCount: number };

export default function PrintReportPage() {
  const [summary, setSummary] = useState<Summary[]>([]);
  const [, setHppStats] = useState<HPPStat[]>([]);
  const [studentCount, setStudentCount] = useState(0);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [periode, setPeriode] = useState('');
  const hasPrinted = useRef(false);

  const formatIDR = (amount: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const startDate = params.get('startDate');
    const endDate = params.get('endDate');
    const label = params.get('label') || '';
    setPeriode(label);

    const token = localStorage.getItem('myalbana_token');
    if (!token) return;

    const headers = { Authorization: `Bearer ${token}` };
    const queryStr = startDate && endDate ? `?startDate=${startDate}&endDate=${endDate}` : '';

    Promise.all([
      fetch(`${API_URL}/api/keuangan/reports/cash-flow${queryStr}`, { headers }),
      fetch(`${API_URL}/api/keuangan/reports/daily-consumption${queryStr}`, { headers }),
      fetch(`${API_URL}/api/keuangan/transactions${queryStr}`, { headers }),
    ])
      .then(async ([summaryRes, hppRes, txRes]) => {
        const summaryData = await summaryRes.json();
        const hppData = await hppRes.json();
        const txData = await txRes.json();
        setSummary(summaryData);
        setHppStats(hppData);
        if (hppData.length > 0) setStudentCount(hppData[0].studentCount);
        setTransactions(txData);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  // Auto-print once data is ready
  useEffect(() => {
    if (!loading && !hasPrinted.current) {
      hasPrinted.current = true;
      setTimeout(() => window.print(), 600);
    }
  }, [loading]);

  const getCategoryTotals = () => {
    const incomes: Record<string, { name: string; total: number }> = {};
    const expenses: Record<string, { name: string; total: number }> = {};
    const filtered = transactions.filter(
      t => !['OUT_TRANSFER', 'IN_TRANSFER', 'MUTASI_KELUAR', 'MUTASI_MASUK'].includes(t.categoryId)
    );
    filtered.forEach(t => {
      const id = t.categoryId || 'OTHER';
      const name = t.category?.name || 'Lain-lain';
      const amount = Number(t.amount) || 0;
      if (t.category?.type === 'INCOME') {
        if (!incomes[id]) incomes[id] = { name, total: 0 };
        incomes[id].total += amount;
      } else {
        if (!expenses[id]) expenses[id] = { name, total: 0 };
        expenses[id].total += amount;
      }
    });
    return {
      incomes: Object.values(incomes).sort((a, b) => b.total - a.total),
      expenses: Object.values(expenses).sort((a, b) => b.total - a.total),
    };
  };

  const totalIncome = summary.find(s => s.type === 'INCOME')?.total || 0;
  const totalExpense = summary.find(s => s.type === 'EXPENSE')?.total || 0;
  const netBalance = totalIncome - totalExpense;
  const { incomes, expenses } = getCategoryTotals();
  const printDate = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

  if (loading) {
    return (
      <div className="print-loading">
        <div>Menyiapkan dokumen laporan…</div>
        <style>{`
          .print-loading {
            display: flex;
            align-items: center;
            justify-content: center;
            height: 100vh;
            font-family: sans-serif;
            color: #555;
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className="print-page">
      <style>{`
        .print-page {
          font-family: 'Times New Roman', Times, serif;
          color: #111;
          background: #fff;
          max-width: 210mm;
          margin: 0 auto;
          padding: 18mm 20mm;
        }
        .print-kop {
          text-align: center;
          border-bottom: 3px double #111;
          padding-bottom: 12pt;
          margin-bottom: 14pt;
        }
        .print-kop-title {
          font-size: 14pt;
          font-weight: bold;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          line-height: 1.3;
        }
        .print-kop-sub {
          font-size: 9pt;
          margin-top: 4pt;
          color: #333;
        }
        .print-kop-phone {
          font-size: 9pt;
          color: #333;
        }
        .print-doc-header {
          text-align: center;
          margin-bottom: 12pt;
        }
        .print-doc-title {
          font-size: 12pt;
          font-weight: bold;
          text-transform: uppercase;
          letter-spacing: 0.04em;
        }
        .print-doc-period {
          font-size: 10pt;
          margin-top: 3pt;
        }
        .print-doc-date {
          font-size: 9pt;
          color: #555;
          margin-top: 2pt;
        }
        .print-section {
          margin-bottom: 14pt;
        }
        .print-section-title {
          font-weight: bold;
          font-size: 10.5pt;
          border-bottom: 1px solid #555;
          padding-bottom: 3pt;
          margin-bottom: 6pt;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }
        .print-table {
          width: 100%;
          border-collapse: collapse;
        }
        .print-table th,
        .print-table td {
          border: 1px solid #888;
          padding: 5pt 8pt;
        }
        .print-row-alt { background: #f7f7f7; }
        .print-row-zebra { background: #fafafa; }
        .print-row-net-pos { background: #f0fdf4; }
        .print-row-net-neg { background: #fff0f0; }
        .print-head-income { background: #e8f5e9; }
        .print-head-expense { background: #fce4e4; }
        .print-total-income { background: #d4edda; font-weight: bold; }
        .print-total-expense { background: #f5c6cb; font-weight: bold; }
        .print-empty {
          padding: 8pt;
          text-align: center;
          font-style: italic;
          color: #666;
        }
        .print-signatures {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 40pt;
          margin-top: 32pt;
          text-align: center;
          font-size: 10pt;
        }
        .print-sign-role { margin-top: 2pt; color: #555; }
        .print-sign-space { height: 50pt; }
        .print-sign-line {
          border-bottom: 1px solid #333;
          width: 70%;
          margin: 0 auto;
        }
        .print-sign-name { margin-top: 4pt; font-weight: bold; }
      `}</style>

      <div className="print-kop">
        <div className="print-kop-title">PONDOK PESANTREN BURHAN ALBANA</div>
        <div className="print-kop-sub">Pujoasri, Kec. Trimurjo, Kabupaten Lampung Tengah, Lampung 34172</div>
        <div className="print-kop-phone">Telp: +62 823-7693-6354</div>
      </div>

      <div className="print-doc-header">
        <div className="print-doc-title">LAPORAN KEUANGAN</div>
        <div className="print-doc-period">
          Periode: <strong>{periode}</strong>
        </div>
        <div className="print-doc-date">Dicetak pada: {printDate}</div>
      </div>

      <div className="print-section">
        <div className="print-section-title">I. Ringkasan Keuangan</div>
        <table className="print-table">
          <tbody>
            <tr className="print-row-alt">
              <td style={{ width: '60%' }}>Total Pemasukan</td>
              <td style={{ textAlign: 'right', fontWeight: 'bold' }}>{formatIDR(totalIncome)}</td>
            </tr>
            <tr>
              <td>Total Pengeluaran</td>
              <td style={{ textAlign: 'right', fontWeight: 'bold' }}>{formatIDR(totalExpense)}</td>
            </tr>
            <tr className={netBalance >= 0 ? 'print-row-net-pos' : 'print-row-net-neg'}>
              <td style={{ fontWeight: 'bold' }}>SALDO NETTO</td>
              <td style={{ textAlign: 'right', fontWeight: 'bold', fontSize: '11pt' }}>
                {formatIDR(netBalance)}
              </td>
            </tr>
            <tr className="print-row-alt">
              <td>Jumlah Santri Aktif</td>
              <td style={{ textAlign: 'right', fontWeight: 'bold' }}>{studentCount} Santri</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="print-section">
        <div className="print-section-title">II. Rincian Pemasukan per Kategori</div>
        <table className="print-table">
          <thead>
            <tr className="print-head-income">
              <th style={{ fontWeight: 'bold', textAlign: 'left' }}>No.</th>
              <th style={{ fontWeight: 'bold', textAlign: 'left' }}>Kategori Pemasukan</th>
              <th style={{ fontWeight: 'bold', textAlign: 'right' }}>Jumlah</th>
            </tr>
          </thead>
          <tbody>
            {incomes.length > 0 ? incomes.map((c, i) => (
              <tr key={c.name} className={i % 2 === 1 ? 'print-row-zebra' : undefined}>
                <td style={{ textAlign: 'center', width: '8%' }}>{i + 1}</td>
                <td>{c.name}</td>
                <td style={{ textAlign: 'right' }}>{formatIDR(c.total)}</td>
              </tr>
            )) : (
              <tr>
                <td colSpan={3} className="print-empty">Tidak ada data pemasukan</td>
              </tr>
            )}
            <tr className="print-total-income">
              <td colSpan={2} style={{ fontWeight: 'bold' }}>TOTAL PEMASUKAN</td>
              <td style={{ textAlign: 'right', fontWeight: 'bold' }}>{formatIDR(totalIncome)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="print-section">
        <div className="print-section-title">III. Rincian Pengeluaran per Kategori</div>
        <table className="print-table">
          <thead>
            <tr className="print-head-expense">
              <th style={{ fontWeight: 'bold', textAlign: 'left' }}>No.</th>
              <th style={{ fontWeight: 'bold', textAlign: 'left' }}>Kategori Pengeluaran</th>
              <th style={{ fontWeight: 'bold', textAlign: 'right' }}>Jumlah</th>
            </tr>
          </thead>
          <tbody>
            {expenses.length > 0 ? expenses.map((c, i) => (
              <tr key={c.name} className={i % 2 === 1 ? 'print-row-zebra' : undefined}>
                <td style={{ textAlign: 'center', width: '8%' }}>{i + 1}</td>
                <td>{c.name}</td>
                <td style={{ textAlign: 'right' }}>{formatIDR(c.total)}</td>
              </tr>
            )) : (
              <tr>
                <td colSpan={3} className="print-empty">Tidak ada data pengeluaran</td>
              </tr>
            )}
            <tr className="print-total-expense">
              <td colSpan={2} style={{ fontWeight: 'bold' }}>TOTAL PENGELUARAN</td>
              <td style={{ textAlign: 'right', fontWeight: 'bold' }}>{formatIDR(totalExpense)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="print-signatures">
        <div>
          <p>Lampung Tengah, {printDate}</p>
          <p className="print-sign-role">Bendahara Pondok</p>
          <div className="print-sign-space" />
          <div className="print-sign-line" />
          <p className="print-sign-name">Bendahara Pondok Pesantren</p>
        </div>
        <div>
          <p>Mengetahui,</p>
          <p className="print-sign-role">Pimpinan Pondok Pesantren</p>
          <div className="print-sign-space" />
          <div className="print-sign-line" />
          <p className="print-sign-name">Pimpinan Pondok Pesantren</p>
        </div>
      </div>
    </div>
  );
}
