-- Migration: 0018_penitipan_barang.sql
-- Modul Penitipan Barang Santri (default HP, terintegrasi RFID, kontrol belum kembali & analitik)

CREATE TABLE IF NOT EXISTS barang_kategori (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kode TEXT NOT NULL UNIQUE,
  nama TEXT NOT NULL,
  wajib_titip INTEGER NOT NULL DEFAULT 1,
  is_default INTEGER NOT NULL DEFAULT 0,
  aktif INTEGER NOT NULL DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now'))
);

INSERT OR IGNORE INTO barang_kategori (kode, nama, wajib_titip, is_default, aktif) VALUES
  ('HP', 'Handphone (HP)', 1, 1, 1),
  ('LAPTOP', 'Laptop', 1, 0, 1),
  ('TABLET', 'Tablet', 1, 0, 1);

CREATE TABLE IF NOT EXISTS barang_titipan (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  santri_id INTEGER NOT NULL REFERENCES santri(id) ON DELETE CASCADE,
  kategori_id INTEGER NOT NULL REFERENCES barang_kategori(id) ON DELETE RESTRICT,
  label_barang TEXT NOT NULL DEFAULT '',
  kode_loker TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'dititipkan' CHECK(status IN ('dititipkan', 'diambil', 'nonaktif')),
  catatan TEXT DEFAULT '',
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_barang_titipan_santri ON barang_titipan(santri_id, status);
CREATE INDEX IF NOT EXISTS idx_barang_titipan_kategori ON barang_titipan(kategori_id, status);

CREATE TABLE IF NOT EXISTS penitipan_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  barang_id INTEGER NOT NULL REFERENCES barang_titipan(id) ON DELETE CASCADE,
  santri_id INTEGER NOT NULL REFERENCES santri(id) ON DELETE CASCADE,
  waktu_ambil TEXT NOT NULL,
  estimasi_kembali TEXT,
  waktu_kembali TEXT,
  durasi_menit INTEGER,
  terlambat INTEGER NOT NULL DEFAULT 0,
  keperluan TEXT DEFAULT '',
  metode_ambil TEXT NOT NULL DEFAULT 'manual' CHECK(metode_ambil IN ('rfid', 'manual')),
  metode_kembali TEXT CHECK(metode_kembali IN ('rfid', 'manual')),
  petugas_ambil_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  petugas_kembali_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'diambil' CHECK(status IN ('diambil', 'dikembalikan')),
  catatan_kembali TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_penitipan_log_santri ON penitipan_log(santri_id, waktu_ambil);
CREATE INDEX IF NOT EXISTS idx_penitipan_log_status ON penitipan_log(status, estimasi_kembali);
CREATE INDEX IF NOT EXISTS idx_penitipan_log_barang ON penitipan_log(barang_id, status);
