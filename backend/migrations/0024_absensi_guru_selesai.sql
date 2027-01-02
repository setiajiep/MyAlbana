-- Migration: 0024_absensi_guru_selesai.sql
-- Tambah kolom absen selesai (check-out), durasi mengajar, dan keterangan selesai pada absensi_guru

ALTER TABLE absensi_guru ADD COLUMN waktu_selesai TEXT DEFAULT NULL;
ALTER TABLE absensi_guru ADD COLUMN durasi_menit INTEGER DEFAULT NULL;
ALTER TABLE absensi_guru ADD COLUMN keterangan_selesai TEXT DEFAULT NULL;
ALTER TABLE absensi_guru ADD COLUMN menit_lebih_awal INTEGER DEFAULT NULL;
