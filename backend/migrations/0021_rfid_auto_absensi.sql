-- Migration: 0021_rfid_auto_absensi.sql
-- Kolom keterangan waktu hadir/terlambat di absensi (tanpa mengubah CHECK constraint status)
-- serta jendela absensi opsional di sesi (khusus sesi Pagi: 08:00–08:30 hadir, >08:30 terlambat)

ALTER TABLE absensi ADD COLUMN keterangan_waktu TEXT DEFAULT NULL;
ALTER TABLE absensi ADD COLUMN menit_terlambat INTEGER DEFAULT NULL;

ALTER TABLE sesi ADD COLUMN absen_mulai TEXT DEFAULT NULL;
ALTER TABLE sesi ADD COLUMN absen_batas_tepat TEXT DEFAULT NULL;

UPDATE sesi
SET absen_mulai = '08:00', absen_batas_tepat = '08:30'
WHERE LOWER(nama_sesi) = 'pagi';
