-- Migration: 0004_kelas_extensions.sql

-- 1. Table to link Guru to Kelas with specific target
CREATE TABLE IF NOT EXISTS kelas_guru (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kelas_id INTEGER NOT NULL REFERENCES kelas(id) ON DELETE CASCADE,
  guru_id INTEGER NOT NULL REFERENCES guru(id) ON DELETE CASCADE,
  target TEXT, -- e.g. "Target 30 lembar", "Khatam dalam 1 semester"
  created_at TEXT DEFAULT (datetime('now')),
  UNIQUE(kelas_id, guru_id)
);

-- 2. Table to link Kitab to Kelas (Materials)
CREATE TABLE IF NOT EXISTS kelas_kitab (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kelas_id INTEGER NOT NULL REFERENCES kelas(id) ON DELETE CASCADE,
  kitab_id INTEGER NOT NULL REFERENCES kitab(id) ON DELETE CASCADE,
  target_halaman TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  UNIQUE(kelas_id, kitab_id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_kelas_guru_kelas ON kelas_guru(kelas_id);
CREATE INDEX IF NOT EXISTS idx_kelas_kitab_kelas ON kelas_kitab(kelas_id);
