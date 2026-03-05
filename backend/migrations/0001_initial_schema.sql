-- MyAlbana Initial Schema
-- Migration: 0001_initial_schema.sql

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('admin', 'guru', 'santri')),
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'inactive', 'pending')),
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS santri (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  nama TEXT NOT NULL,
  tanggal_lahir TEXT NOT NULL,
  alamat TEXT NOT NULL,
  daerah TEXT NOT NULL,
  desa TEXT NOT NULL,
  kelompok TEXT,
  wali TEXT NOT NULL,
  nomor_whatsapp TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'aktif', 'ditolak')),
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS guru (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  nama TEXT NOT NULL,
  nomor_whatsapp TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS kitab (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nama_kitab TEXT NOT NULL UNIQUE,
  jumlah_jilid INTEGER NOT NULL DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS kitab_jilid (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kitab_id INTEGER NOT NULL REFERENCES kitab(id) ON DELETE CASCADE,
  nomor_jilid INTEGER NOT NULL,
  halaman_awal INTEGER NOT NULL,
  halaman_akhir INTEGER NOT NULL,
  jumlah_halaman INTEGER GENERATED ALWAYS AS (halaman_akhir - halaman_awal + 1) VIRTUAL,
  UNIQUE(kitab_id, nomor_jilid)
);

CREATE TABLE IF NOT EXISTS guru_kitab (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  guru_id INTEGER NOT NULL REFERENCES guru(id) ON DELETE CASCADE,
  kitab_id INTEGER NOT NULL REFERENCES kitab(id) ON DELETE CASCADE,
  jilid_id INTEGER REFERENCES kitab_jilid(id),
  halaman_awal INTEGER,
  halaman_akhir INTEGER
);

CREATE TABLE IF NOT EXISTS absensi (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  santri_id INTEGER NOT NULL REFERENCES santri(id) ON DELETE CASCADE,
  guru_id INTEGER REFERENCES guru(id),
  tanggal TEXT NOT NULL,
  sesi TEXT NOT NULL CHECK(sesi IN ('fajar', 'pagi', 'siang', 'malam')),
  status TEXT NOT NULL CHECK(status IN ('hadir', 'izin', 'sakit', 'alfa')),
  catatan TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  UNIQUE(santri_id, tanggal, sesi)
);

CREATE TABLE IF NOT EXISTS jurnal_pengajian (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  guru_id INTEGER NOT NULL REFERENCES guru(id) ON DELETE CASCADE,
  kitab_id INTEGER REFERENCES kitab(id),
  jilid_id INTEGER REFERENCES kitab_jilid(id),
  tanggal TEXT NOT NULL,
  sesi TEXT NOT NULL CHECK(sesi IN ('fajar', 'pagi', 'siang', 'malam')),
  batas_halaman INTEGER NOT NULL,
  catatan TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS landing_content (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  section_key TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  image_url TEXT,
  sort_order INTEGER DEFAULT 0,
  is_active INTEGER DEFAULT 1,
  updated_at TEXT DEFAULT (datetime('now')),
  updated_by INTEGER REFERENCES users(id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_absensi_santri ON absensi(santri_id);
CREATE INDEX IF NOT EXISTS idx_absensi_guru ON absensi(guru_id);
CREATE INDEX IF NOT EXISTS idx_absensi_tanggal ON absensi(tanggal);
CREATE INDEX IF NOT EXISTS idx_jurnal_guru ON jurnal_pengajian(guru_id);
CREATE INDEX IF NOT EXISTS idx_jurnal_tanggal ON jurnal_pengajian(tanggal);
CREATE INDEX IF NOT EXISTS idx_santri_status ON santri(status);
CREATE INDEX IF NOT EXISTS idx_guru_kitab_guru ON guru_kitab(guru_id);
