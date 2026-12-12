-- Migration: 0012_presensi_extensions.sql
-- Adopsi Fase 2: Status 'cuti' pada absensi, Izin/Cuti Terjadwal (izin_santri), dan Koreksi Absensi (koreksi_absensi)

-- 1. Recreate absensi table to allow 'cuti' status while preserving all existing rows & waktu_absen column
CREATE TABLE IF NOT EXISTS absensi_new (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  santri_id INTEGER NOT NULL REFERENCES santri(id) ON DELETE CASCADE,
  kelas_id INTEGER NOT NULL REFERENCES kelas(id) ON DELETE CASCADE,
  sesi_id INTEGER NOT NULL REFERENCES sesi(id) ON DELETE CASCADE,
  tanggal TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('hadir', 'izin', 'sakit', 'alfa', 'cuti')),
  created_at TEXT DEFAULT (datetime('now')),
  waktu_absen TEXT,
  UNIQUE(santri_id, kelas_id, sesi_id, tanggal)
);

INSERT INTO absensi_new (id, santri_id, kelas_id, sesi_id, tanggal, status, created_at, waktu_absen)
SELECT id, santri_id, kelas_id, sesi_id, tanggal, status, created_at, waktu_absen FROM absensi;

DROP TABLE absensi;
ALTER TABLE absensi_new RENAME TO absensi;

CREATE INDEX IF NOT EXISTS idx_absensi_v2_tanggal ON absensi(tanggal);
CREATE INDEX IF NOT EXISTS idx_absensi_v2_kelas ON absensi(kelas_id);

-- 2. Tabel Izin / Cuti Terjadwal Santri
CREATE TABLE IF NOT EXISTS izin_santri (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  santri_id INTEGER NOT NULL REFERENCES santri(id) ON DELETE CASCADE,
  jenis TEXT NOT NULL CHECK(jenis IN ('izin', 'cuti')),
  tanggal_mulai TEXT NOT NULL,
  tanggal_selesai TEXT NOT NULL,
  keterangan TEXT,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_izin_santri_dates ON izin_santri(tanggal_mulai, tanggal_selesai);
CREATE INDEX IF NOT EXISTS idx_izin_santri_santri ON izin_santri(santri_id);

-- 3. Tabel Pengajuan & Approval Koreksi Absensi
CREATE TABLE IF NOT EXISTS koreksi_absensi (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  santri_id INTEGER NOT NULL REFERENCES santri(id) ON DELETE CASCADE,
  kelas_id INTEGER NOT NULL REFERENCES kelas(id) ON DELETE CASCADE,
  sesi_id INTEGER NOT NULL REFERENCES sesi(id) ON DELETE CASCADE,
  tanggal TEXT NOT NULL,
  status_lama TEXT NOT NULL CHECK(status_lama IN ('hadir', 'izin', 'sakit', 'alfa', 'cuti')),
  status_baru TEXT NOT NULL CHECK(status_baru IN ('hadir', 'izin', 'sakit', 'alfa', 'cuti')),
  alasan TEXT NOT NULL,
  diajukan_oleh INTEGER REFERENCES users(id) ON DELETE SET NULL,
  status_approval TEXT NOT NULL DEFAULT 'pending' CHECK(status_approval IN ('pending', 'disetujui', 'ditolak')),
  reviewed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  reviewed_at TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_koreksi_status ON koreksi_absensi(status_approval);
CREATE INDEX IF NOT EXISTS idx_koreksi_tanggal ON koreksi_absensi(tanggal);
