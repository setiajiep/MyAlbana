-- Migration: 0013_scopes_and_portal_ortu.sql
-- Adopsi Fase 3: Cakupan PJ Absen & Wali Gedung (user_scopes) + Kode Akses Portal Orang Tua (santri.kode_akses)

ALTER TABLE santri ADD COLUMN kode_akses TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_santri_kode_akses ON santri(kode_akses);

CREATE TABLE IF NOT EXISTS user_scopes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  scope_type TEXT NOT NULL CHECK(scope_type IN ('pj_absen', 'wali_gedung')),
  kelas_id INTEGER REFERENCES kelas(id) ON DELETE CASCADE,
  gedung TEXT,
  sesi_id INTEGER REFERENCES sesi(id) ON DELETE CASCADE,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_user_scopes_user ON user_scopes(user_id);
