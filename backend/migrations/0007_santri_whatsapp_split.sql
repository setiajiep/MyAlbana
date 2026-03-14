-- Migration: 0007_santri_whatsapp_split.sql
ALTER TABLE santri ADD COLUMN no_hp_santri TEXT;
ALTER TABLE santri ADD COLUMN no_hp_wali TEXT;

-- Migrate existing data if any
UPDATE santri SET no_hp_wali = nomor_whatsapp WHERE no_hp_wali IS NULL;
