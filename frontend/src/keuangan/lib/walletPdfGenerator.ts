import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { API_URL } from './config';
import { saveOrDownloadPdf } from './downloadHelper';

export type WalletType = {
  id: string;
  name: string;
  holderName: string | null;
  balance?: number;
  isActive?: boolean;
};

export type MutationItem = {
  id: number;
  date: string;
  categoryId?: string | null;
  categoryName?: string;
  categoryGroup?: string | null;
  amount: number;
  isIncome: boolean;
  type?: 'INCOME' | 'EXPENSE';
  isTransfer?: boolean;
  note?: string | null;
  source?: string | null;
  createdBy?: string;
  createdAt?: string | null;
  receiptKey?: string | null;
  foodLogs?: any[];
  runningBalance: number;
};

export type StatementSummary = {
  openingBalance: number;
  totalInflow: number;
  totalOutflow: number;
  netChange: number;
  closingBalance: number;
  transactionCount?: number;
};

export interface GeneratePdfOptions {
  wallet: WalletType;
  summary: StatementSummary;
  mutations: MutationItem[];
  periodLabel: string;
  startDate?: string;
  endDate?: string;
}

// Format IDR Helper
export const formatCurrencyIDR = (amount: number): string => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
};

export function generateWalletStatementPdf({
  wallet,
  summary,
  mutations,
  periodLabel,
  startDate: _startDate,
  endDate: _endDate,
}: GeneratePdfOptions): jsPDF {
  // A4 size: 210mm x 297mm
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const marginX = 14;
  let currentY = 16;

  // 1. KOP SURAT RESMI
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42); // #0f172a
  doc.text('YAYASAN PONDOK PESANTREN BURHAN ALBANA', pageWidth / 2, currentY, { align: 'center' });

  currentY += 5.5;
  doc.setFontSize(11);
  doc.setTextColor(5, 150, 105); // #059669
  doc.text('LAPORAN REKENING KORAN & MUTASI KAS DOMPET', pageWidth / 2, currentY, { align: 'center' });

  currentY += 4.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139); // #64748b
  doc.text('Sistem Pengelolaan Kas Santri & Pondok | Albana Cash Flow', pageWidth / 2, currentY, { align: 'center' });

  currentY += 3.5;
  // Header Horizontal Divider Line
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.6);
  doc.line(marginX, currentY, pageWidth - marginX, currentY);

  doc.setDrawColor(5, 150, 105);
  doc.setLineWidth(0.2);
  doc.line(marginX, currentY + 0.8, pageWidth - marginX, currentY + 0.8);

  currentY += 6;

  // 2. INFORMASI DOMPET & PERIODE (2 Kolom Elegan)
  const leftColX = marginX;
  const rightColX = pageWidth / 2 + 5;
  const printDateStr = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  doc.setFontSize(8.5);

  // Kiri
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('Nama Dompet', leftColX, currentY);
  doc.text(':', leftColX + 32, currentY);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(wallet.name || '-', leftColX + 35, currentY);

  // Kanan
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('Periode Laporan', rightColX, currentY);
  doc.text(':', rightColX + 28, currentY);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(periodLabel || 'Semua Riwayat', rightColX + 31, currentY);

  currentY += 4.5;

  // Kiri
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text('Penanggung Jawab', leftColX, currentY);
  doc.text(':', leftColX + 32, currentY);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  doc.text(wallet.holderName || 'Belum Ditentukan', leftColX + 35, currentY);

  // Kanan
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text('Tanggal Unduh', rightColX, currentY);
  doc.text(':', rightColX + 28, currentY);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  doc.text(printDateStr, rightColX + 31, currentY);

  currentY += 4.5;

  // Kiri
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text('Status Dompet', leftColX, currentY);
  doc.text(':', leftColX + 32, currentY);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(5, 150, 105);
  doc.text(wallet.isActive !== false ? 'AKTIF' : 'NON-AKTIF', leftColX + 35, currentY);

  // Kanan
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text('Jumlah Mutasi', rightColX, currentY);
  doc.text(':', rightColX + 28, currentY);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(`${mutations.length} Transaksi`, rightColX + 31, currentY);

  currentY += 7;

  // 3. RINGKASAN FINANSIAL (KOTAK CARD RESMI)
  const boxWidth = pageWidth - (marginX * 2);
  const boxHeight = 15;
  const colWidth = boxWidth / 4;

  // Background Box
  doc.setFillColor(248, 250, 252); // #f8fafc
  doc.setDrawColor(203, 213, 225); // #cbd5e1
  doc.setLineWidth(0.3);
  doc.roundedRect(marginX, currentY, boxWidth, boxHeight, 2, 2, 'FD');

  const cardY = currentY + 4.5;

  // Kolom 1: Saldo Awal
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('Saldo Awal Periode', marginX + 4, cardY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text(formatCurrencyIDR(summary.openingBalance), marginX + 4, cardY + 5.5);

  // Divider 1
  doc.setDrawColor(226, 232, 240);
  doc.line(marginX + colWidth, currentY + 2, marginX + colWidth, currentY + boxHeight - 2);

  // Kolom 2: Total Masuk (Kredit)
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('Total Masuk (Kredit)', marginX + colWidth + 4, cardY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(4, 120, 87); // emerald-700
  doc.text(formatCurrencyIDR(summary.totalInflow), marginX + colWidth + 4, cardY + 5.5);

  // Divider 2
  doc.line(marginX + (colWidth * 2), currentY + 2, marginX + (colWidth * 2), currentY + boxHeight - 2);

  // Kolom 3: Total Keluar (Debit)
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('Total Keluar (Debit)', marginX + (colWidth * 2) + 4, cardY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(185, 28, 28); // red-700
  doc.text(formatCurrencyIDR(summary.totalOutflow), marginX + (colWidth * 2) + 4, cardY + 5.5);

  // Divider 3
  doc.line(marginX + (colWidth * 3), currentY + 2, marginX + (colWidth * 3), currentY + boxHeight - 2);

  // Kolom 4: Saldo Akhir
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('Saldo Akhir Periode', marginX + (colWidth * 3) + 4, cardY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(formatCurrencyIDR(summary.closingBalance), marginX + (colWidth * 3) + 4, cardY + 5.5);

  currentY += boxHeight + 6;

  // 4. TABEL MUTASI TRANSAKSI
  const tableData = mutations.map((m, idx) => {
    let desc = m.categoryName || '-';
    if (m.note) {
      desc += `\n${m.note}`;
    }
    if (m.foodLogs && m.foodLogs.length > 0) {
      const items = m.foodLogs.map(f => `${f.foodItem?.name || 'Item'} (${f.qty} ${f.unit})`).join(', ');
      desc += `\nRincian: ${items}`;
    }

    const kredit = m.isIncome ? formatCurrencyIDR(m.amount) : '-';
    const debit = !m.isIncome ? formatCurrencyIDR(m.amount) : '-';
    const running = formatCurrencyIDR(m.runningBalance);

    return [
      (idx + 1).toString(),
      m.date || '-',
      desc,
      kredit,
      debit,
      running,
    ];
  });

  autoTable(doc, {
    startY: currentY,
    head: [['No', 'Tanggal', 'Kategori & Uraian Transaksi', 'Masuk (Kredit)', 'Keluar (Debit)', 'Saldo Berjalan']],
    body: tableData.length > 0 ? tableData : [['-', '-', 'Tidak ada transaksi mutasi pada periode ini', '-', '-', '-']],
    margin: { left: marginX, right: marginX, bottom: 20 },
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 7.5,
      textColor: [30, 41, 59], // slate-800
      lineColor: [226, 232, 240], // slate-200
      lineWidth: 0.2,
      cellPadding: 2.2,
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: [15, 23, 42], // slate-900
      textColor: [255, 255, 255],
      fontSize: 8,
      fontStyle: 'bold',
      halign: 'center',
      valign: 'middle',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252], // slate-50
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 9 }, // No
      1: { halign: 'center', cellWidth: 20 }, // Tanggal
      2: { halign: 'left', cellWidth: 'auto' }, // Uraian
      3: { halign: 'right', cellWidth: 28, fontStyle: 'bold', textColor: [4, 120, 87] }, // Kredit (Hijau)
      4: { halign: 'right', cellWidth: 28, fontStyle: 'bold', textColor: [185, 28, 28] }, // Debit (Merah)
      5: { halign: 'right', cellWidth: 30, fontStyle: 'bold', textColor: [15, 23, 42] }, // Saldo Berjalan
    },
    didDrawPage: (data) => {
      // Footer Nomor Halaman & Keterangan Otomasi di Tiap Halaman
      const pageNum = data.pageNumber;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(148, 163, 184); // slate-400

      // Garis footer
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.2);
      doc.line(marginX, pageHeight - 10, pageWidth - marginX, pageHeight - 10);

      doc.text(
        'AlbanaCashFlow — Sistem Pengelolaan Kas Pesantren Burhan Albana',
        marginX,
        pageHeight - 6.5
      );

      doc.text(
        `Halaman ${pageNum}`,
        pageWidth - marginX,
        pageHeight - 6.5,
        { align: 'right' }
      );
    },
  });

  // 5. LEMBAR PENGESAHAN / TANDA TANGAN
  const lastTable = (doc as any).lastAutoTable;
  let finalY = lastTable ? lastTable.finalY + 8 : currentY + 20;

  // Jika terlalu mepet ke bawah, tambah halaman baru untuk tanda tangan
  if (finalY > pageHeight - 45) {
    doc.addPage();
    finalY = 25;
  }

  const sigColWidth = (pageWidth - (marginX * 2)) / 2;

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);

  // Kiri: Penanggung Jawab
  doc.text('Mengetahui,', marginX + (sigColWidth / 2), finalY, { align: 'center' });
  doc.text('Penanggung Jawab (Dapukan)', marginX + (sigColWidth / 2), finalY + 4, { align: 'center' });

  // Kanan: Bendahara Pondok
  doc.text('Memeriksa & Menyetujui,', marginX + sigColWidth + (sigColWidth / 2), finalY, { align: 'center' });
  doc.text('Bendahara Pondok Pesantren', marginX + sigColWidth + (sigColWidth / 2), finalY + 4, { align: 'center' });

  const sigLineY = finalY + 22;

  // Garis tanda tangan kiri
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.3);
  doc.line(marginX + (sigColWidth / 2) - 25, sigLineY, marginX + (sigColWidth / 2) + 25, sigLineY);
  doc.setFont('helvetica', 'bold');
  doc.text(wallet.holderName || wallet.name || 'Penanggung Jawab', marginX + (sigColWidth / 2), sigLineY + 4, { align: 'center' });

  // Garis tanda tangan kanan
  doc.line(marginX + sigColWidth + (sigColWidth / 2) - 25, sigLineY, marginX + sigColWidth + (sigColWidth / 2) + 25, sigLineY);
  doc.setFont('helvetica', 'bold');
  doc.text('Ust. Setiaji / Pengurus Kas', marginX + sigColWidth + (sigColWidth / 2), sigLineY + 4, { align: 'center' });

  return doc;
}

// Helper untuk fetch & langsung unduh PDF dompet secara instan
export async function downloadWalletStatementPdfDirectly({
  wallet,
  periodPreset = 'this_month',
  customStartDate,
  customEndDate,
  token,
}: {
  wallet: WalletType;
  periodPreset?: 'this_month' | 'last_month' | 'last_3_months' | 'all' | 'custom';
  customStartDate?: string;
  customEndDate?: string;
  token?: string | null;
}): Promise<void> {
  const now = new Date();
  let startDate = '';
  let endDate = '';
  let periodLabel = 'Semua Riwayat';

  if (periodPreset === 'this_month') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    startDate = start.toLocaleDateString('sv').split(' ')[0];
    endDate = end.toLocaleDateString('sv').split(' ')[0];
    periodLabel = `Bulan Ini (${start.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })})`;
  } else if (periodPreset === 'last_month') {
    const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const end = new Date(now.getFullYear(), now.getMonth(), 0);
    startDate = start.toLocaleDateString('sv').split(' ')[0];
    endDate = end.toLocaleDateString('sv').split(' ')[0];
    periodLabel = `Bulan Lalu (${start.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })})`;
  } else if (periodPreset === 'last_3_months') {
    const start = new Date(now.getFullYear(), now.getMonth() - 2, 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    startDate = start.toLocaleDateString('sv').split(' ')[0];
    endDate = end.toLocaleDateString('sv').split(' ')[0];
    periodLabel = `3 Bulan Terakhir (${startDate} s/d ${endDate})`;
  } else if (periodPreset === 'custom' && customStartDate && customEndDate) {
    startDate = customStartDate;
    endDate = customEndDate;
    periodLabel = `${startDate} s/d ${endDate}`;
  }

  const authToken = token || (typeof window !== 'undefined' ? localStorage.getItem('myalbana_token') : null);
  const headers: Record<string, string> = {};
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  let summary: StatementSummary = {
    openingBalance: 0,
    totalInflow: 0,
    totalOutflow: 0,
    netChange: 0,
    closingBalance: wallet.balance || 0,
    transactionCount: 0,
  };
  let mutations: MutationItem[] = [];

  try {
    let url = `${API_URL}/api/keuangan/wallets/${wallet.id}/statement?`;
    if (startDate) url += `startDate=${startDate}&`;
    if (endDate) url += `endDate=${endDate}&`;

    const res = await fetch(url, { headers });
    if (res.ok) {
      const data = await res.json();
      summary = data.summary;
      mutations = data.mutations || [];
    } else {
      throw new Error('Gagal mengambil data dari server');
    }
  } catch (err) {
    console.warn('Dedicated statement endpoint failed, fallback to /api/keuangan/transactions:', err);

    // Fallback manual query
    const txRes = await fetch(`${API_URL}/api/keuangan/transactions?limit=1000`, { headers });
    if (txRes.ok) {
      const allTransactions = await txRes.json();
      const walletTxs = allTransactions.filter((tx: any) =>
        (tx.walletId === wallet.id || (tx.wallet && tx.wallet.id === wallet.id)) && !tx.deletedAt
      );

      walletTxs.sort((a: any, b: any) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return (a.id || 0) - (b.id || 0);
      });

      let totalDelta = 0;
      for (const tx of walletTxs) {
        const isIncome = tx.category?.type === 'INCOME' || tx.categoryId === 'MUTASI_MASUK';
        totalDelta += isIncome ? Number(tx.amount || 0) : -Number(tx.amount || 0);
      }
      const baseBalance = (wallet.balance || 0) - totalDelta;

      let currentRunning = baseBalance;
      const enriched: MutationItem[] = walletTxs.map((tx: any) => {
        const isIncome = tx.category?.type === 'INCOME' || tx.categoryId === 'MUTASI_MASUK';
        const amt = Number(tx.amount || 0);
        currentRunning += isIncome ? amt : -amt;
        const isTransfer = tx.categoryId === 'MUTASI_MASUK' || tx.categoryId === 'MUTASI_KELUAR' || tx.source === 'transfer';
        return {
          id: tx.id,
          date: tx.date,
          categoryId: tx.categoryId,
          categoryName: tx.category?.name || (tx.categoryId === 'MUTASI_MASUK' ? 'Mutasi Masuk' : tx.categoryId === 'MUTASI_KELUAR' ? 'Mutasi Keluar' : 'Lainnya'),
          categoryGroup: tx.category?.group || null,
          amount: amt,
          isIncome,
          type: isIncome ? 'INCOME' : 'EXPENSE',
          isTransfer,
          note: tx.note,
          source: tx.source,
          createdBy: tx.createdBy,
          createdAt: tx.createdAt,
          receiptKey: tx.receiptKey,
          foodLogs: tx.foodLogs || [],
          runningBalance: currentRunning,
        };
      });

      let opening = baseBalance;
      let periodItems = enriched;

      if (startDate) {
        const txsBefore = enriched.filter(t => t.date < startDate);
        if (txsBefore.length > 0) {
          opening = txsBefore[txsBefore.length - 1].runningBalance;
        }
        periodItems = periodItems.filter(t => t.date >= startDate);
      }

      if (endDate) {
        periodItems = periodItems.filter(t => t.date <= endDate);
      }

      const totalIn = periodItems.filter(t => t.isIncome).reduce((sum, t) => sum + t.amount, 0);
      const totalOut = periodItems.filter(t => !t.isIncome).reduce((sum, t) => sum + t.amount, 0);
      const net = totalIn - totalOut;
      const closing = opening + net;

      summary = {
        openingBalance: opening,
        totalInflow: totalIn,
        totalOutflow: totalOut,
        netChange: net,
        closingBalance: closing,
        transactionCount: periodItems.length,
      };

      mutations = [...periodItems].reverse();
    }
  }

  const doc = generateWalletStatementPdf({
    wallet,
    summary,
    mutations,
    periodLabel,
    startDate,
    endDate,
  });

  const safeWalletName = wallet.name.replace(/[^a-zA-Z0-9_-]/g, '_');
  const safePeriod = (startDate && endDate ? `${startDate}_sd_${endDate}` : periodPreset).replace(/[^a-zA-Z0-9_-]/g, '_');
  const fileName = `Laporan_Mutasi_${safeWalletName}_${safePeriod}.pdf`;

  saveOrDownloadPdf(doc, fileName);
}
