-- Migration: 0022_absensi_guru.sql
-- Tambah kolom rfid_uid di tabel guru dan buat tabel absensi_guru (terpisah dari absensi santri)

ALTER TABLE guru ADD COLUMN rfid_uid TEXT DEFAULT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_guru_rfid_uid
ON guru(rfid_uid)
WHERE rfid_uid IS NOT NULL AND TRIM(rfid_uid) != '';

CREATE TABLE IF NOT EXISTS absensi_guru (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    guru_id INTEGER NOT NULL REFERENCES guru(id) ON DELETE CASCADE,
    sesi_id INTEGER NOT NULL REFERENCES sesi(id) ON DELETE CASCADE,
    tanggal TEXT NOT NULL,
    status TEXT NOT NULL CHECK(status IN ('hadir', 'izin', 'sakit', 'alfa')),
    waktu_absen TEXT DEFAULT NULL,
    keterangan_waktu TEXT DEFAULT NULL,
    menit_terlambat INTEGER DEFAULT NULL,
    sesuai_jadwal INTEGER NOT NULL DEFAULT 1,
    catatan TEXT DEFAULT NULL,
    created_at TEXT DEFAULT (datetime('now')),
    UNIQUE(guru_id, sesi_id, tanggal)
);

CREATE INDEX IF NOT EXISTS idx_absensi_guru_tanggal ON absensi_guru(tanggal);
CREATE INDEX IF NOT EXISTS idx_absensi_guru_guru_tanggal ON absensi_guru(guru_id, tanggal);
