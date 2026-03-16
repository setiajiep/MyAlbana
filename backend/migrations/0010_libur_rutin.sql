-- Migration: 0010_libur_rutin.sql

CREATE TABLE IF NOT EXISTS libur_rutin (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    hari INTEGER NOT NULL, -- 0 (Minggu) - 6 (Sabtu)
    minggu_ke INTEGER DEFAULT 0, -- 0 (Setiap Minggu), 1-5 (Minggu ke-1, 2, dst)
    sesi_id INTEGER, -- NULL = Libur Seharian, atau ID Sesi tertentu
    status TEXT NOT NULL DEFAULT 'libur', -- 'libur' atau 'aktif'
    keterangan TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (sesi_id) REFERENCES sesi(id)
);

-- Seed some examples
-- INSERT INTO libur_rutin (hari, minggu_ke, sesi_id, keterangan) VALUES (5, 0, NULL, 'Libur Rutin Jumat'); 
