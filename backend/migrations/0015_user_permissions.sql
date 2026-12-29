-- Migration: 0015_user_permissions.sql
-- Dukungan admin terbatas dengan daftar modul izin (mis. ["absensi","terobosan"])

ALTER TABLE users ADD COLUMN permissions TEXT DEFAULT NULL;
