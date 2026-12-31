import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { API_URL } from './config';
import { saveOrDownloadPdf } from './downloadHelper';

export type BudgetLineItem = {
  id: number | null;
  walletId: string;
  walletName: string;
  holderName: string | null;
  month: string;
  categoryId: string;
  categoryName: string;
  uraian: string;
  budget: number | null;
  satuan: string | null;
  qty: number | null;
  unitPrice: number | null;
  spent: number;
  remaining: number;
  percentUsed: number | null;
  note: string | null;
  attachmentKey: string | null;
  isRecurring: boolean;
  isInherited: boolean;
  sourceMonth: string | null;
  isUnbudgeted: boolean;
};

export type WalletBudgetSummary = {
  walletId: string;
  walletName: string;
  holderName: string | null;
  balance: number;
  month: string;
  totalBudget: number;
  totalSpent: number;
  totalRemaining: number;
  budgetedCount: number;
  unbudgetedCount: number;
  items: BudgetLineItem[];
};

const WALLET_ORDER = [
  'ukhro_sabilillah_1787133741799',
  'makan_santri_1787133684255',
  'pengeluaran_rutin_1787133609608',
  'snack_musyawarah_1787133709750',
  'pengeluaran_non_rutin_1787133645253',
];

export const WALLET_RAB_META: Record<
  string,
  { shortLabel: string; kopLines: (monthUpper: string) => string[] }
> = {
  ukhro_sabilillah_1787133741799: {
    shortLabel: 'UKHRO',
    kopLines: (m) => [
      'UKHRO DAN BELANJA GURU & PENGURUS PPHB BURHAN ALBANA METRO',
      `UKHRO ${m}`,
    ],
  },
  makan_santri_1787133684255: {
    shortLabel: 'PENGELUARAN DAPUR',
    kopLines: (m) => [
      `RAB RUTIN BULAN ${m}`,
      'PPHB BURHAN ALBANA METRO - LAMPUNG',
      'PENGELUARAN DAPUR',
    ],
  },
  pengeluaran_rutin_1787133609608: {
    shortLabel: 'BULANAN',
    kopLines: (m) => [
      `RAB RUTIN BULAN ${m}`,
      'PPHB BURHAN ALBANA METRO - LAMPUNG',
      'BULANAN',
    ],
  },
  snack_musyawarah_1787133709750: {
    shortLabel: 'KONSUMSI',
    kopLines: (m) => [
      `RAB RUTIN BULAN ${m}`,
      'PPHB BURHAN ALBANA METRO - LAMPUNG',
      'KONSUMSI',
    ],
  },
  pengeluaran_non_rutin_1787133645253: {
    shortLabel: 'NON RUTIN',
    kopLines: (m) => [`RAB PPHB BURHAN ALBANA BULAN ${m}`, 'NON RUTIN'],
  },
};

export function sortWalletsForRab(wallets: WalletBudgetSummary[]): WalletBudgetSummary[] {
  return [...wallets].sort((a, b) => {
    const ia = WALLET_ORDER.indexOf(a.walletId);
    const ib = WALLET_ORDER.indexOf(b.walletId);
    if (ia === -1 && ib === -1) return a.walletName.localeCompare(b.walletName);
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  });
}

const formatRp = (amount: number): string =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);

const formatMonthLabel = (ym: string): string => {
  const [y, m] = ym.split('-');
  const names = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
  ];
  const idx = Number(m) - 1;
  return `${names[idx] || m} ${y}`;
};

function renderKopLines(doc: jsPDF, lines: string[], marginX = 12): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 15;
  doc.setTextColor(15, 23, 42);
  lines.forEach((line, idx) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(idx === 0 ? 11.5 : idx === lines.length - 1 ? 10.5 : 10);
    doc.text(line, pageWidth / 2, y, { align: 'center' });
    y += 5.2;
  });
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.5);
  doc.line(marginX, y - 1.5, pageWidth - marginX, y - 1.5);
  return y + 4;
}

const formatNum = (amount: number): string =>
  new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);

async function fetchImageDataUrl(key: string): Promise<{ dataUrl: string; format: 'JPEG' | 'PNG' } | null> {
  try {
    const url = `${API_URL}/api/keuangan/wallets/budgets/attachment/${encodeURIComponent(key)}`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    const format: 'JPEG' | 'PNG' = blob.type.includes('png') ? 'PNG' : 'JPEG';
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
    return { dataUrl, format };
  } catch {
    return null;
  }
}

/**
 * PDF RAB (Rencana Anggaran Biaya):
 * - Halaman 1: LAMPIRAN (Ringkasan RAB 5 pos)
 * - Setiap dompet 1 halaman sendiri dengan kop judul sesuai Excel
 * - Gambar produk di-embed rapi di dalam kolom GAMBAR
 * - TANPA kolom Realisasi / Selisih / nama PJ
 */
export async function generateRabPlanPdfAsync(
  wallets: WalletBudgetSummary[],
  month: string,
  titleSuffix?: string
): Promise<jsPDF> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const marginX = 12;
  const monthUpper = formatMonthLabel(month).toUpperCase();

  const budgetedWallets = sortWalletsForRab(wallets)
    .map((w) => ({
      ...w,
      planItems: w.items.filter((i) => !i.isUnbudgeted && i.budget !== null),
    }))
    .filter((w) => w.planItems.length > 0);

  // Pre-fetch all attachment images in parallel
  const imgCache = new Map<string, { dataUrl: string; format: 'JPEG' | 'PNG' }>();
  const allKeys = Array.from(
    new Set(
      budgetedWallets.flatMap((w) =>
        w.planItems.map((i) => i.attachmentKey).filter((k): k is string => Boolean(k))
      )
    )
  );
  await Promise.all(
    allKeys.map(async (key) => {
      const loaded = await fetchImageDataUrl(key);
      if (loaded) imgCache.set(key, loaded);
    })
  );

  let isFirstPage = true;

  // Page 1: LAMPIRAN (only when exporting all wallets)
  if (!titleSuffix && budgetedWallets.length > 1) {
    isFirstPage = false;
    const y = renderKopLines(doc, [
      `RAB OPERASIONAL BULAN ${monthUpper}`,
      'PPHB BURHAN ALBANA - METRO LAMPUNG',
    ]);
    const grandTotal = budgetedWallets.reduce((s, w) => s + w.totalBudget, 0);
    autoTable(doc, {
      startY: y + 4,
      margin: { left: marginX, right: marginX },
      theme: 'grid',
      styles: {
        fontSize: 10,
        cellPadding: 3.5,
        lineColor: [15, 23, 42],
        lineWidth: 0.25,
        textColor: [15, 23, 42],
      },
      headStyles: {
        fillColor: [241, 245, 249],
        textColor: [15, 23, 42],
        fontStyle: 'bold',
        halign: 'center',
      },
      head: [['NO', 'URAIAN', 'JUMLAH']],
      body: [
        ...budgetedWallets.map((w, idx) => [
          String(idx + 1),
          WALLET_RAB_META[w.walletId]?.shortLabel || w.walletName,
          formatRp(w.totalBudget),
        ]),
        [
          { content: '', styles: { fillColor: [241, 245, 249] } },
          { content: 'JUMLAH', styles: { fontStyle: 'bold', fillColor: [241, 245, 249] } },
          { content: formatRp(grandTotal), styles: { fontStyle: 'bold', fillColor: [241, 245, 249], halign: 'right' } },
        ],
      ],
      columnStyles: {
        0: { cellWidth: 16, halign: 'center' },
        1: { cellWidth: 118 },
        2: { cellWidth: 52, halign: 'right' },
      },
    });
  }

  // One dedicated page per wallet
  for (const w of budgetedWallets) {
    const isUkhro = w.walletId === 'ukhro_sabilillah_1787133741799';
    if (!isFirstPage) {
      doc.addPage('a4', isUkhro ? 'landscape' : 'portrait');
    } else if (isUkhro) {
      doc.addPage('a4', 'landscape');
      doc.deletePage(1);
    }
    isFirstPage = false;

    const meta = WALLET_RAB_META[w.walletId];
    const kopLines = meta
      ? meta.kopLines(monthUpper)
      : [`RAB BULAN ${monthUpper}`, 'PPHB BURHAN ALBANA METRO - LAMPUNG', w.walletName];
    const startY = renderKopLines(doc, kopLines, marginX);

    const hasAnyImage = w.planItems.some((i) => i.attachmentKey && imgCache.has(i.attachmentKey));

    if (isUkhro) {
      const parseUkhro = (note: string | null) => {
        const txt = note || '';
        const pM = txt.match(/Pribadi\s+([\d.]+)\s*rb/i);
        const sM = txt.match(/(?:Istri|Suami)\s+([\d.]+)\s*rb/i);
        const aM = txt.match(/(\d+)\s*Anak/i);
        const bM = txt.match(/Beras\s+(\d+)\s*kg/i);
        const lM = txt.match(/Lauk\s+(\d+)\s*jiwa/i);
        const pribadi = pM ? Number(pM[1].replace(/\./g, '')) * 1000 : 0;
        const pasangan = sM ? Number(sM[1].replace(/\./g, '')) * 1000 : 0;
        const anakJml = aM ? Number(aM[1]) : 0;
        const anakRp = anakJml * 60000;
        const berasKg = bM ? Number(bM[1]) : 0;
        const berasRp = berasKg * 15000;
        const laukJiwa = lM ? Number(lM[1]) : 0;
        const laukRp = laukJiwa * 260000;
        return { pribadi, pasangan, anakJml, anakRp, berasKg, berasRp, laukJiwa, laukRp };
      };

      const parsedRows = w.planItems.map((item) => parseUkhro(item.note));
      const sumPribadi = parsedRows.reduce((s, r) => s + r.pribadi, 0);
      const sumPasangan = parsedRows.reduce((s, r) => s + r.pasangan, 0);
      const sumAnak = parsedRows.reduce((s, r) => s + r.anakRp, 0);
      const sumBeras = parsedRows.reduce((s, r) => s + r.berasRp, 0);
      const sumLauk = parsedRows.reduce((s, r) => s + r.laukRp, 0);

      autoTable(doc, {
        startY,
        margin: { left: marginX, right: marginX },
        theme: 'grid',
        styles: {
          fontSize: 8.5,
          cellPadding: 2.6,
          valign: 'middle',
          lineColor: [148, 163, 184],
          lineWidth: 0.25,
          textColor: [15, 23, 42],
        },
        headStyles: {
          fillColor: [15, 23, 42],
          textColor: [255, 255, 255],
          fontStyle: 'bold',
          fontSize: 8,
          halign: 'center',
        },
        head: [
          [
            { content: 'NO', rowSpan: 2 },
            { content: 'NAMA', rowSpan: 2 },
            { content: 'DAPUKAN', rowSpan: 2 },
            { content: 'UKHRO', colSpan: 4 },
            { content: 'BELANJA', colSpan: 4 },
            { content: 'TOTAL (Rp)', rowSpan: 2 },
          ],
          [
            'PRIBADI',
            'ISTRI/SUAMI',
            'ANAK',
            'JUMLAH',
            'BERAS (Kg)',
            'JUMLAH',
            'LAUK (Jiwa)',
            'JUMLAH',
          ],
        ],
        body: [
          ...w.planItems.map((item, idx) => {
            const p = parsedRows[idx];
            return [
              String(idx + 1),
              item.uraian || item.categoryName,
              item.satuan || '',
              p.pribadi ? formatNum(p.pribadi) : '-',
              p.pasangan ? formatNum(p.pasangan) : '-',
              String(p.anakJml),
              p.anakRp ? formatNum(p.anakRp) : '-',
              p.berasKg ? String(p.berasKg) : '-',
              p.berasRp ? formatNum(p.berasRp) : '-',
              p.laukJiwa ? String(p.laukJiwa) : '-',
              p.laukRp ? formatNum(p.laukRp) : '-',
              formatRp(item.budget || 0),
            ];
          }),
          [
            { content: 'JUMLAH', colSpan: 3, styles: { fontStyle: 'bold', fillColor: [241, 245, 249], halign: 'right' } },
            { content: formatNum(sumPribadi), styles: { fontStyle: 'bold', fillColor: [241, 245, 249], halign: 'right' } },
            { content: formatNum(sumPasangan), styles: { fontStyle: 'bold', fillColor: [241, 245, 249], halign: 'right' } },
            { content: '', styles: { fillColor: [241, 245, 249] } },
            { content: formatNum(sumAnak), styles: { fontStyle: 'bold', fillColor: [241, 245, 249], halign: 'right' } },
            { content: '', styles: { fillColor: [241, 245, 249] } },
            { content: formatNum(sumBeras), styles: { fontStyle: 'bold', fillColor: [241, 245, 249], halign: 'right' } },
            { content: '', styles: { fillColor: [241, 245, 249] } },
            { content: formatNum(sumLauk), styles: { fontStyle: 'bold', fillColor: [241, 245, 249], halign: 'right' } },
            { content: formatRp(w.totalBudget), styles: { fontStyle: 'bold', fillColor: [241, 245, 249], halign: 'right' } },
          ],
        ],
        columnStyles: {
          0: { cellWidth: 10, halign: 'center' },
          1: { cellWidth: 46, fontStyle: 'bold' },
          2: { cellWidth: 25, halign: 'center' },
          3: { cellWidth: 22, halign: 'right' },
          4: { cellWidth: 23, halign: 'right' },
          5: { cellWidth: 12, halign: 'center' },
          6: { cellWidth: 22, halign: 'right' },
          7: { cellWidth: 17, halign: 'center' },
          8: { cellWidth: 22, halign: 'right' },
          9: { cellWidth: 17, halign: 'center' },
          10: { cellWidth: 23, halign: 'right' },
          11: { cellWidth: 34, halign: 'right', fontStyle: 'bold' },
        },
      });
    } else {
      const rowImages: Array<{ dataUrl: string; format: 'JPEG' | 'PNG' } | null> =
        w.planItems.map((item) =>
          item.attachmentKey ? imgCache.get(item.attachmentKey) || null : null
        );

      autoTable(doc, {
        startY,
        margin: { left: marginX, right: marginX },
        theme: 'grid',
        styles: {
          fontSize: 7.5,
          cellPadding: 2,
          valign: 'middle',
          lineColor: [148, 163, 184],
          lineWidth: 0.2,
          textColor: [15, 23, 42],
        },
        headStyles: {
          fillColor: [15, 23, 42],
          textColor: [255, 255, 255],
          fontStyle: 'bold',
          fontSize: 7.5,
          halign: 'center',
        },
        head: hasAnyImage
          ? [['NO', 'URAIAN', 'SATUAN', 'JML', 'HARGA', 'Rp', 'KETERANGAN', 'GAMBAR']]
          : [['NO', 'URAIAN', 'SATUAN', 'JML', 'HARGA', 'Rp', 'KETERANGAN']],
        body: [
          ...w.planItems.map((item, idx) => {
            const base = [
              String(idx + 1),
              item.uraian || item.categoryName,
              item.satuan || '',
              item.qty !== null && item.qty !== undefined ? String(item.qty) : '',
              item.unitPrice !== null && item.unitPrice !== undefined ? formatRp(item.unitPrice) : '',
              formatRp(item.budget || 0),
              item.note || '',
            ];
            if (hasAnyImage) base.push('');
            return base;
          }),
          [
            {
              content: 'JUMLAH',
              colSpan: 5,
              styles: { fontStyle: 'bold', fillColor: [241, 245, 249], halign: 'right' },
            },
            {
              content: formatRp(w.totalBudget),
              styles: { fontStyle: 'bold', fillColor: [241, 245, 249], halign: 'right' },
            },
            { content: '', colSpan: hasAnyImage ? 2 : 1, styles: { fillColor: [241, 245, 249] } },
          ],
        ],
        columnStyles: hasAnyImage
          ? {
              0: { cellWidth: 8, halign: 'center' },
              1: { cellWidth: 38 },
              2: { cellWidth: 16, halign: 'center' },
              3: { cellWidth: 10, halign: 'center' },
              4: { cellWidth: 24, halign: 'right' },
              5: { cellWidth: 26, halign: 'right' },
              6: { cellWidth: 42 },
              7: { cellWidth: 22, minCellHeight: 17, halign: 'center' },
            }
          : {
              0: { cellWidth: 8, halign: 'center' },
              1: { cellWidth: 46 },
              2: { cellWidth: 18, halign: 'center' },
              3: { cellWidth: 11, halign: 'center' },
              4: { cellWidth: 25, halign: 'right' },
              5: { cellWidth: 27, halign: 'right' },
              6: { cellWidth: 51 },
            },
        didDrawCell: (data) => {
          if (hasAnyImage && data.section === 'body' && data.column.index === 7) {
            const img = rowImages[data.row.index];
            if (img) {
              const pad = 1.5;
              const maxW = data.cell.width - pad * 2;
              const maxH = data.cell.height - pad * 2;
              const box = Math.min(maxW, maxH, 16);
              const x = data.cell.x + (data.cell.width - box) / 2;
              const y = data.cell.y + (data.cell.height - box) / 2;
              try {
                doc.addImage(img.dataUrl, img.format, x, y, box, box, undefined, 'FAST');
              } catch {
                // ignore malformed image
              }
            }
          }
        },
      });
    }
  }

  return doc;
}

/**
 * PDF SPJ (Surat Pertanggungjawaban): Anggaran, Realisasi, dan Selisih.
 */
export function generateSpjBudgetPdf(
  wallets: WalletBudgetSummary[],
  month: string,
  titleSuffix?: string
): jsPDF {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const marginX = 12;
  const monthUpper = formatMonthLabel(month).toUpperCase();
  const title = titleSuffix
    ? `LAPORAN SPJ ANGGARAN & REALISASI — ${titleSuffix.toUpperCase()}`
    : `LAPORAN SPJ BULAN ${monthUpper}`;
  let y = renderKopLines(doc, [title, 'PPHB BURHAN ALBANA METRO - LAMPUNG']);

  const ordered = sortWalletsForRab(wallets);
  const grandBudget = ordered.reduce((s, w) => s + w.totalBudget, 0);
  const grandSpent = ordered.reduce((s, w) => s + w.totalSpent, 0);
  const grandRemaining = grandBudget - grandSpent;

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5, halign: 'center' },
    headStyles: { fillColor: [241, 245, 249], textColor: [51, 65, 85], fontStyle: 'bold' },
    head: [['Total Anggaran', 'Total Realisasi', 'Total Selisih (Anggaran - Realisasi)']],
    body: [[
      formatRp(grandBudget),
      formatRp(grandSpent),
      `${grandRemaining < 0 ? '-' : ''}${formatRp(Math.abs(grandRemaining))}`,
    ]],
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index === 2) {
        data.cell.styles.textColor = grandRemaining < 0 ? [185, 28, 28] : [5, 150, 105];
        data.cell.styles.fontStyle = 'bold';
      }
    },
  });

  y = (doc as any).lastAutoTable.finalY + 5;

  const tableBody: any[] = [];
  let rowNo = 1;

  for (const w of ordered) {
    if (w.items.length === 0) continue;

    tableBody.push([
      {
        content: WALLET_RAB_META[w.walletId]?.shortLabel || w.walletName,
        colSpan: 7,
        styles: {
          fillColor: [236, 253, 245],
          textColor: [6, 95, 70],
          fontStyle: 'bold',
          fontSize: 8.5,
        },
      },
    ]);

    for (const item of w.items) {
      const catLabel = item.uraian || item.categoryName;
      const budgetStr = item.budget !== null ? formatRp(item.budget) : '';
      const spentStr = formatRp(item.spent);
      const remStr = `${item.remaining < 0 ? '-' : ''}${formatRp(Math.abs(item.remaining))}`;
      const pctStr = item.percentUsed !== null ? `${item.percentUsed}%` : '';
      const noteParts: string[] = [];
      if (item.note) noteParts.push(item.note);
      if (item.isUnbudgeted) noteParts.push('Di luar anggaran');

      tableBody.push([
        String(rowNo++),
        catLabel,
        budgetStr,
        spentStr,
        remStr,
        pctStr,
        noteParts.join(' · '),
      ]);
    }

    const wRemStr = `${w.totalRemaining < 0 ? '-' : ''}${formatRp(Math.abs(w.totalRemaining))}`;
    const wPctStr = w.totalBudget > 0 ? `${Math.round((w.totalSpent / w.totalBudget) * 100)}%` : '';
    tableBody.push([
      {
        content: `Subtotal ${WALLET_RAB_META[w.walletId]?.shortLabel || w.walletName}`,
        colSpan: 2,
        styles: { fontStyle: 'bold', fillColor: [248, 250, 252], halign: 'right' },
      },
      { content: formatRp(w.totalBudget), styles: { fontStyle: 'bold', fillColor: [248, 250, 252], halign: 'right' } },
      { content: formatRp(w.totalSpent), styles: { fontStyle: 'bold', fillColor: [248, 250, 252], halign: 'right' } },
      {
        content: wRemStr,
        styles: {
          fontStyle: 'bold',
          fillColor: [248, 250, 252],
          halign: 'right',
          textColor: w.totalRemaining < 0 ? [185, 28, 28] : [5, 150, 105],
        },
      },
      { content: wPctStr, styles: { fontStyle: 'bold', fillColor: [248, 250, 252], halign: 'center' } },
      { content: '', styles: { fillColor: [248, 250, 252] } },
    ]);
  }

  const gRemStr = `${grandRemaining < 0 ? '-' : ''}${formatRp(Math.abs(grandRemaining))}`;
  const gPctStr = grandBudget > 0 ? `${Math.round((grandSpent / grandBudget) * 100)}%` : '';
  tableBody.push([
    {
      content: 'GRAND TOTAL SPJ',
      colSpan: 2,
      styles: { fontStyle: 'bold', fillColor: [15, 23, 42], textColor: [255, 255, 255], halign: 'right' },
    },
    { content: formatRp(grandBudget), styles: { fontStyle: 'bold', fillColor: [15, 23, 42], textColor: [255, 255, 255], halign: 'right' } },
    { content: formatRp(grandSpent), styles: { fontStyle: 'bold', fillColor: [15, 23, 42], textColor: [255, 255, 255], halign: 'right' } },
    { content: gRemStr, styles: { fontStyle: 'bold', fillColor: [15, 23, 42], textColor: [255, 255, 255], halign: 'right' } },
    { content: gPctStr, styles: { fontStyle: 'bold', fillColor: [15, 23, 42], textColor: [255, 255, 255], halign: 'center' } },
    { content: '', styles: { fillColor: [15, 23, 42] } },
  ]);

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    theme: 'grid',
    styles: {
      fontSize: 7.5,
      cellPadding: 2,
      lineColor: [203, 213, 225],
      lineWidth: 0.2,
      textColor: [15, 23, 42],
    },
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 7.5,
      halign: 'center',
    },
    head: [['No', 'Uraian / Pos', 'Anggaran', 'Realisasi', 'Selisih', '%', 'Keterangan']],
    body: tableBody,
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 44 },
      2: { cellWidth: 26, halign: 'right' },
      3: { cellWidth: 26, halign: 'right' },
      4: { cellWidth: 26, halign: 'right' },
      5: { cellWidth: 11, halign: 'center' },
      6: { cellWidth: 45 },
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index === 4 && typeof data.cell.raw === 'string') {
        if (data.cell.raw.startsWith('-')) {
          data.cell.styles.textColor = [185, 28, 28];
          data.cell.styles.fontStyle = 'bold';
        }
      }
    },
  });

  return doc;
}

export async function downloadRabPlanPdf(
  wallets: WalletBudgetSummary[],
  month: string,
  filenameSuffix?: string
) {
  const doc = await generateRabPlanPdfAsync(wallets, month, filenameSuffix);
  const safeSuffix = (filenameSuffix || 'SEMUA_DOMPET').replace(/[^a-zA-Z0-9_-]/g, '_');
  await saveOrDownloadPdf(doc, `RAB_Albana_${month}_${safeSuffix}.pdf`);
}

export async function downloadSpjPdf(
  wallets: WalletBudgetSummary[],
  month: string,
  filenameSuffix?: string
) {
  const doc = generateSpjBudgetPdf(wallets, month, filenameSuffix);
  const safeSuffix = (filenameSuffix || 'SEMUA_DOMPET').replace(/[^a-zA-Z0-9_-]/g, '_');
  await saveOrDownloadPdf(doc, `SPJ_Albana_${month}_${safeSuffix}.pdf`);
}

export const downloadRabBudgetPdf = downloadSpjPdf;
