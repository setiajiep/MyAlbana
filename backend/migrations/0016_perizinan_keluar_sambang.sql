-- Migration: 0016_perizinan_keluar_sambang.sql
-- Modul Perizinan Keluar Pondok & Sambang (Kunjungan Wali Santri)

CREATE TABLE IF NOT EXISTS perizinan_keluar (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  santri_id INTEGER NOT NULL REFERENCES santri(id) ON DELETE CASCADE,
  kategori TEXT NOT NULL CHECK(kategori IN ('keluar', 'pulang', 'sakit')),
  tujuan TEXT NOT NULL,
  penjemput TEXT DEFAULT '',
  waktu_keluar TEXT NOT NULL,
  estimasi_kembali TEXT NOT NULL,
  waktu_kembali TEXT,
  status TEXT NOT NULL DEFAULT 'keluar' CHECK(status IN ('pending', 'keluar', 'kembali', 'ditolak')),
  catatan_kembali TEXT DEFAULT '',
  disetujui_oleh INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_perizinan_keluar_santri ON perizinan_keluar(santri_id);
CREATE INDEX IF NOT EXISTS idx_perizinan_keluar_status ON perizinan_keluar(status);
CREATE INDEX IF NOT EXISTS idx_perizinan_keluar_waktu ON perizinan_keluar(waktu_keluar);

CREATE TABLE IF NOT EXISTS sambang_santri (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  santri_id INTEGER NOT NULL REFERENCES santri(id) ON DELETE CASCADE,
  nama_penjenguk TEXT NOT NULL,
  hubungan TEXT NOT NULL,
  no_hp TEXT DEFAULT '',
  tanggal TEXT NOT NULL,
  waktu_datang TEXT NOT NULL,
  waktu_pulang TEXT,
  keperluan TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'berlangsung' CHECK(status IN ('berlangsung', 'selesai')),
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_sambang_santri_id ON sambang_santri(santri_id);
CREATE INDEX IF NOT EXISTS idx_sambang_tanggal ON sambang_santri(tanggal);
CREATE INDEX IF NOT EXISTS idx_sambang_status ON sambang_santri(status);
