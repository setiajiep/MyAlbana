-- Migration: 0003_new_modules.sql

-- 1. Modul Kelas
CREATE TABLE IF NOT EXISTS kelas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nama_kelas TEXT NOT NULL,
  gedung TEXT,
  keterangan TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS kelas_santri (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kelas_id INTEGER NOT NULL REFERENCES kelas(id) ON DELETE CASCADE,
  santri_id INTEGER NOT NULL REFERENCES santri(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'aktif' CHECK(status IN ('aktif', 'pindah', 'lulus')),
  created_at TEXT DEFAULT (datetime('now')),
  UNIQUE(kelas_id, santri_id)
);

-- 2. Modul Sesi
CREATE TABLE IF NOT EXISTS sesi (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nama_sesi TEXT NOT NULL,
  jam_mulai TEXT NOT NULL,
  jam_selesai TEXT NOT NULL,
  aktif INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now'))
);

-- 3. Modul Alumni
CREATE TABLE IF NOT EXISTS alumni (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  santri_id INTEGER NOT NULL UNIQUE REFERENCES santri(id) ON DELETE CASCADE,
  tahun_lulus INTEGER NOT NULL,
  kegiatan_setelah_lulus TEXT,
  pekerjaan TEXT,
  alamat TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

-- 4. Modul Pengajuan Kembali
CREATE TABLE IF NOT EXISTS pengajuan_kembali (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  alumni_id INTEGER NOT NULL REFERENCES alumni(id) ON DELETE CASCADE,
  alasan TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'diterima', 'ditolak')),
  created_at TEXT DEFAULT (datetime('now')),
  reviewed_at TEXT
);

-- 5. Penyesuaian Jurnal Pengajian -> Modul Kegiatan
-- We use a new table 'kegiatan' as requested
CREATE TABLE IF NOT EXISTS kegiatan (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tanggal TEXT NOT NULL,
  kelas_id INTEGER NOT NULL REFERENCES kelas(id),
  sesi_id INTEGER NOT NULL REFERENCES sesi(id),
  guru_id INTEGER NOT NULL REFERENCES guru(id),
  kitab_id INTEGER NOT NULL REFERENCES kitab(id),
  jilid INTEGER NOT NULL,
  halaman TEXT NOT NULL,
  catatan TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

-- 6. Penyesuaian Absensi
-- The user wants: santri_id, kelas_id, sesi_id, tanggal, status
-- We'll create a new table or modify the existing one. 
-- To avoid breaking existing code, we'll try to keep the old one but the user wants a specific structure.
-- Let's rename the old one just in case and create the new one.
ALTER TABLE absensi RENAME TO absensi_old;

CREATE TABLE IF NOT EXISTS absensi (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  santri_id INTEGER NOT NULL REFERENCES santri(id) ON DELETE CASCADE,
  kelas_id INTEGER NOT NULL REFERENCES kelas(id) ON DELETE CASCADE,
  sesi_id INTEGER NOT NULL REFERENCES sesi(id) ON DELETE CASCADE,
  tanggal TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('hadir', 'izin', 'sakit', 'alfa')),
  created_at TEXT DEFAULT (datetime('now')),
  UNIQUE(santri_id, kelas_id, sesi_id, tanggal)
);

-- Seed basic sessions
INSERT INTO sesi (nama_sesi, jam_mulai, jam_selesai) VALUES 
('Fajar', '04:30', '06:00'),
('Pagi', '08:00', '11:00'),
('Siang', '13:00', '15:00'),
('Malam', '18:30', '21:00');

-- Indexes
CREATE INDEX IF NOT EXISTS idx_kelas_santri_santri ON kelas_santri(santri_id);
CREATE INDEX IF NOT EXISTS idx_kegiatan_tanggal ON kegiatan(tanggal);
CREATE INDEX IF NOT EXISTS idx_kegiatan_kelas ON kegiatan(kelas_id);
CREATE INDEX IF NOT EXISTS idx_absensi_v2_tanggal ON absensi(tanggal);
CREATE INDEX IF NOT EXISTS idx_absensi_v2_kelas ON absensi(kelas_id);
CREATE INDEX IF NOT EXISTS idx_alumni_santri ON alumni(santri_id);
