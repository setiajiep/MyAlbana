-- Migration: 0023_perizinan_kategori_lainnya.sql
-- Kolom opsional kategori_custom untuk menampung kategori izin "Lainnya" tanpa mengubah CHECK constraint kategori

ALTER TABLE perizinan_keluar ADD COLUMN kategori_custom TEXT DEFAULT NULL;
