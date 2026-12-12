-- Migration: 0014_sesi_schedule.sql
-- Adopsi Penjadwalan Sesi Fleksibel (harian, mingguan, tanggal tetap, tanggal khusus)

ALTER TABLE sesi ADD COLUMN jadwal_tipe TEXT DEFAULT 'harian';
ALTER TABLE sesi ADD COLUMN jadwal_nilai TEXT DEFAULT '';
