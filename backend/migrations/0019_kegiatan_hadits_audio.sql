-- Add hadits range and kajian audio recording columns to kegiatan (Jurnal Pengajian)
ALTER TABLE kegiatan ADD COLUMN hadits_dari INTEGER;
ALTER TABLE kegiatan ADD COLUMN hadits_sampai INTEGER;
ALTER TABLE kegiatan ADD COLUMN audio_url TEXT;
ALTER TABLE kegiatan ADD COLUMN audio_name TEXT;
ALTER TABLE kegiatan ADD COLUMN audio_duration INTEGER;
