-- Migration: 0020_custom_roles.sql
-- Tabel master role dinamis agar admin dapat mengatur hak akses, menambah, dan menghapus role dengan mudah

CREATE TABLE IF NOT EXISTS roles (
    key TEXT PRIMARY KEY,
    label TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    base_role TEXT NOT NULL DEFAULT 'admin' CHECK(base_role IN ('admin', 'guru', 'santri')),
    permissions TEXT DEFAULT NULL,
    is_system INTEGER NOT NULL DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

ALTER TABLE users ADD COLUMN role_key TEXT DEFAULT NULL;

-- Role sistem (tidak dapat dihapus)
INSERT OR IGNORE INTO roles (key, label, description, base_role, permissions, is_system) VALUES
    ('admin', 'Admin Utama', 'Akses penuh ke seluruh menu dan pengaturan sistem', 'admin', NULL, 1),
    ('guru', 'Guru / Asatidz', 'Akses akademik: kelas, absensi, jurnal, jadwal, terobosan, perizinan, penitipan, dan lihat santri', 'guru', NULL, 1),
    ('santri', 'Santri', 'Akses santri: dashboard, kelas, kehadiran sendiri, jurnal, jadwal, terobosan, izin, dan re-santri', 'santri', NULL, 1);

-- Role contoh / operasional (bisa diubah & dihapus oleh admin)
INSERT OR IGNORE INTO roles (key, label, description, base_role, permissions, is_system) VALUES
    ('bendahara', 'Bendahara', 'Kelola penuh modul Keuangan (transaksi, dompet, RAB, dapur, laporan)', 'admin', '["keuangan"]', 0),
    ('pengawas_keuangan', 'Pengawas Keuangan', 'Akses baca saja modul Keuangan untuk monitoring dan audit', 'admin', '["keuangan_view"]', 0),
    ('pj_absen', 'PJ Absensi & Terobosan', 'Kelola absensi, izin keluar & sambang, penitipan barang, dan lembar terobosan', 'admin', '["absensi","terobosan"]', 0);

-- Sinkronkan role_key untuk user eksisting
UPDATE users
SET role_key = 'pj_absen'
WHERE role = 'admin'
  AND permissions = '["absensi","terobosan"]'
  AND (role_key IS NULL OR role_key = '');

UPDATE users
SET role_key = 'admin'
WHERE role = 'admin'
  AND (permissions IS NULL OR permissions = '')
  AND (role_key IS NULL OR role_key = '');

UPDATE users
SET role_key = 'guru'
WHERE role = 'guru'
  AND (role_key IS NULL OR role_key = '');

UPDATE users
SET role_key = 'santri'
WHERE role = 'santri'
  AND (role_key IS NULL OR role_key = '');
