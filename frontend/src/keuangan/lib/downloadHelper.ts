import jsPDF from 'jspdf';
import * as XLSX from 'xlsx';

/**
 * Helper universal untuk unduh PDF dan Excel di AlbanaCashFlow.
 * Bekerja mulus baik di peramban web desktop/ponsel maupun di dalam aplikasi Android APK (AlbanaNative bridge).
 */

export function saveOrDownloadPdf(doc: jsPDF, fileName: string): void {
  const safeFileName = fileName.endsWith('.pdf') ? fileName : `${fileName}.pdf`;

  if (typeof window !== 'undefined' && (window as any).AlbanaNative?.downloadFile) {
    try {
      const dataUri = doc.output('datauristring');
      (window as any).AlbanaNative.downloadFile(dataUri, 'application/pdf', safeFileName);
      return;
    } catch (e) {
      console.error('Failed to trigger AlbanaNative.downloadFile:', e);
    }
  }

  if (typeof window !== 'undefined' && (window as any).AlbanaNative?.savePdf) {
    try {
      const dataUri = doc.output('datauristring');
      (window as any).AlbanaNative.savePdf(dataUri, safeFileName);
      return;
    } catch (e) {
      console.error('Failed to trigger AlbanaNative.savePdf:', e);
    }
  }

  // Fallback standar peramban web
  doc.save(safeFileName);
}

export function saveOrDownloadExcel(wb: XLSX.WorkBook, fileName: string): void {
  const safeFileName = fileName.endsWith('.xlsx') ? fileName : `${fileName}.xlsx`;

  if (typeof window !== 'undefined' && (window as any).AlbanaNative?.downloadFile) {
    try {
      const base64 = XLSX.write(wb, { bookType: 'xlsx', type: 'base64' });
      (window as any).AlbanaNative.downloadFile(
        base64,
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        safeFileName
      );
      return;
    } catch (e) {
      console.error('Failed to trigger AlbanaNative.downloadFile for Excel:', e);
    }
  }

  // Fallback standar peramban web
  XLSX.writeFile(wb, safeFileName);
}
