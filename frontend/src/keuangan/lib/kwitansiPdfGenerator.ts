import jsPDF from 'jspdf';
import { saveOrDownloadPdf } from './downloadHelper';

export interface KwitansiData {
  id: number | string;
  date: string;
  amount: number;
  source?: string | null; // Nama Penyetor (Donatur, Dari Pusat, dll)
  categoryName?: string;
  walletName?: string;
  note?: string | null;
  createdBy?: string | null;
}

// Helper Angka Terbilang Bahasa Indonesia
export function angkaTerbilang(nilai: number): string {
  const bilangan = [
    '', 'Satu', 'Dua', 'Tiga', 'Empat', 'Lima', 'Enam', 'Tujuh', 'Delapan', 'Sembilan', 'Sepuluh', 'Sebelas'
  ];
  const num = Math.floor(Math.abs(nilai));
  if (num === 0) return 'Nol Rupiah';

  function sebut(n: number): string {
    if (n < 12) return bilangan[n];
    if (n < 20) return `${sebut(n - 10)} Belas`;
    if (n < 100) return `${sebut(Math.floor(n / 10))} Puluh ${sebut(n % 10)}`.trim();
    if (n < 200) return `Seratus ${sebut(n - 100)}`.trim();
    if (n < 1000) return `${sebut(Math.floor(n / 100))} Ratus ${sebut(n % 100)}`.trim();
    if (n < 2000) return `Seribu ${sebut(n - 1000)}`.trim();
    if (n < 1000000) return `${sebut(Math.floor(n / 1000))} Ribu ${sebut(n % 1000)}`.trim();
    if (n < 1000000000) return `${sebut(Math.floor(n / 1000000))} Juta ${sebut(n % 1000000)}`.trim();
    if (n < 1000000000000) return `${sebut(Math.floor(n / 1000000000))} Miliar ${sebut(n % 1000000000)}`.trim();
    return `${sebut(Math.floor(n / 1000000000000))} Triliun ${sebut(n % 1000000000000)}`.trim();
  }

  return `${sebut(num)} Rupiah`;
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function generateKwitansiPdf(data: KwitansiData): jsPDF {
  // A5 Landscape: 210mm x 148mm
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a5',
  });

  const pageWidth = 210;
  const pageHeight = 148;
  const marginX = 12;
  const contentWidth = pageWidth - (marginX * 2);

  // 1. FRAME / BORDER LUAR & DALAM
  doc.setDrawColor(5, 150, 105); // emerald-600
  doc.setLineWidth(0.8);
  doc.roundedRect(marginX - 2, 8, contentWidth + 4, pageHeight - 16, 3, 3, 'S');

  doc.setDrawColor(203, 213, 225); // slate-300
  doc.setLineWidth(0.3);
  doc.roundedRect(marginX, 10, contentWidth, pageHeight - 20, 2, 2, 'S');

  let currentY = 16;

  // 2. KOP RESMI LEMBAGA
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42); // slate-900
  doc.text('YAYASAN PONDOK PESANTREN BURHAN ALBANA', marginX + 4, currentY);

  currentY += 4.5;
  doc.setFontSize(9);
  doc.setTextColor(5, 150, 105); // emerald-600
  doc.text('BENDAHARA & UNIT PENGELOLA KAS PONDOK', marginX + 4, currentY);

  currentY += 4;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139); // slate-500
  doc.text('Kota Metro, Lampung | Sistem Keuangan Pondok Pesantren Burhan Albana', marginX + 4, currentY);

  // Kanan Header: Nomor & Tanggal Kwitansi
  const txDate = new Date(data.date);
  const dateFormatted = isNaN(txDate.getTime()) 
    ? data.date 
    : txDate.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  const rawDateStr = isNaN(txDate.getTime()) 
    ? '00000000' 
    : txDate.toISOString().slice(0, 10).replace(/-/g, '');
  const noKwitansi = `KW/ALB/${rawDateStr}/${String(data.id).padStart(4, '0')}`;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text('No. Bukti', pageWidth - marginX - 45, 16);
  doc.text(':', pageWidth - marginX - 31, 16);
  doc.setTextColor(15, 23, 42);
  doc.text(noKwitansi, pageWidth - marginX - 28, 16);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text('Tanggal', pageWidth - marginX - 45, 20.5);
  doc.text(':', pageWidth - marginX - 31, 20.5);
  doc.setTextColor(15, 23, 42);
  doc.text(dateFormatted, pageWidth - marginX - 28, 20.5);

  currentY += 4;
  // Header divider
  doc.setDrawColor(5, 150, 105);
  doc.setLineWidth(0.5);
  doc.line(marginX + 4, currentY, pageWidth - marginX - 4, currentY);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.2);
  doc.line(marginX + 4, currentY + 0.6, pageWidth - marginX - 4, currentY + 0.6);

  currentY += 6;

  // 3. JUDUL DOKUMEN KWITANSI
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(5, 150, 105);
  doc.text('KWITANSI TANDA TERIMA PEMBAYARAN / SETORAN', pageWidth / 2, currentY, { align: 'center' });

  currentY += 7;

  // 4. BADAN KWITANSI
  const penyetor = data.source && data.source.trim() !== '' && data.source.trim() !== 'web' 
    ? data.source.trim() 
    : 'Donatur / Pihak Penyetor Terkait';
  const labelX = marginX + 6;
  const colonX = labelX + 40;
  const valueX = colonX + 4;
  const maxValWidth = pageWidth - marginX - valueX - 6;

  // Telah Diterima Dari
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text('Telah Diterima Dari', labelX, currentY);
  doc.text(':', colonX, currentY);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(9.5);
  doc.text(penyetor, valueX, currentY);

  currentY += 6;

  // Uang Sejumlah (Terbilang)
  const terbilangStr = angkaTerbilang(data.amount);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text('Uang Sejumlah', labelX, currentY);
  doc.text(':', colonX, currentY);

  // Box Terbilang
  doc.setFillColor(241, 245, 249); // slate-100
  doc.setDrawColor(226, 232, 240); // slate-200
  doc.roundedRect(valueX - 1, currentY - 4, maxValWidth + 1, 9, 1.5, 1.5, 'FD');
  
  doc.setFont('helvetica', 'bolditalic');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`# ${terbilangStr} #`, valueX + 2, currentY + 1.8, { maxWidth: maxValWidth - 4 });

  currentY += 12;

  // Untuk Pembayaran
  let untukPembayaran = data.categoryName || 'Setoran Kas Pondok';
  if (data.note && data.note.trim()) {
    untukPembayaran += ` — ${data.note.trim()}`;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text('Untuk Pembayaran', labelX, currentY);
  doc.text(':', colonX, currentY);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(30, 41, 59);
  const splitNote = doc.splitTextToSize(untukPembayaran, maxValWidth);
  doc.text(splitNote, valueX, currentY);

  currentY += (splitNote.length * 4.5) + 2;

  // Disetorkan Ke Dompet
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text('Penyetoran Ke Akun', labelX, currentY);
  doc.text(':', colonX, currentY);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(5, 150, 105);
  doc.text(data.walletName || 'Kas Utama Pondok', valueX, currentY);

  // 5. FOOTER: KOTAK NOMINAL & KOLOM TANDA TANGAN
  const footerY = 106;

  // Kotak Nominal di Kiri Bawah
  doc.setFillColor(236, 253, 245); // emerald-50
  doc.setDrawColor(5, 150, 105); // emerald-600
  doc.setLineWidth(0.6);
  doc.roundedRect(labelX, footerY, 65, 15, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(5, 150, 105);
  doc.text('JUMLAH SETORAN :', labelX + 4, footerY + 5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(6, 95, 70); // emerald-800
  doc.text(formatRupiah(data.amount), labelX + 4, footerY + 11.5);

  // Watermark Status
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(16, 185, 129);
  doc.text('✓ DITERIMA & LUNAS', labelX + 4, footerY + 19.5);

  // Tanda Tangan: Penyetor (Tengah) & Penerima (Kanan)
  const ttdY = footerY - 2;
  const colPenyetorX = 105;
  const colPenerimaX = 165;

  // Penyetor
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('Penyetor / Donatur,', colPenyetorX, ttdY, { align: 'center' });

  // Penerima / Bendahara
  doc.text(`Metro, ${dateFormatted}`, colPenerimaX, ttdY - 4, { align: 'center' });
  doc.text('Penerima / Bendahara Pondok,', colPenerimaX, ttdY, { align: 'center' });

  // Garis Tangan
  const lineY = footerY + 18;
  doc.setDrawColor(148, 163, 184); // slate-400
  doc.setLineWidth(0.3);
  doc.line(colPenyetorX - 22, lineY, colPenyetorX + 22, lineY);
  doc.line(colPenerimaX - 24, lineY, colPenerimaX + 24, lineY);

  // Nama di bawah garis
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text(`( ${penyetor.length > 25 ? penyetor.substring(0, 23) + '..' : penyetor} )`, colPenyetorX, lineY + 4, { align: 'center' });
  
  const penerimaNama = data.createdBy && data.createdBy.trim() ? data.createdBy.trim() : 'Bendahara Pondok';
  doc.text(`( ${penerimaNama} )`, colPenerimaX, lineY + 4, { align: 'center' });

  return doc;
}

export function downloadKwitansiPdf(data: KwitansiData): void {
  const doc = generateKwitansiPdf(data);
  const cleanId = String(data.id).padStart(4, '0');
  const safeName = `Kwitansi_Setoran_${cleanId}_Albana.pdf`;
  saveOrDownloadPdf(doc, safeName);
}
