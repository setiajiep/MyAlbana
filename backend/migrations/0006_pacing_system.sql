-- Add session order for sorting
ALTER TABLE sesi ADD COLUMN urutan INTEGER DEFAULT 0;

-- Table for calendar exceptions (e.g., holidays, special session cancellations)
CREATE TABLE kalender_kegiatan (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tanggal TEXT NOT NULL, -- YYYY-MM-DD
    sesi_id INTEGER, -- If NULL, means entire day is OFF
    status TEXT NOT NULL, -- 'aktif', 'libur'
    keterangan TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(tanggal, sesi_id)
);

-- Refine kelas_kitab for time-based pacing
-- Drop and recreate because we need more reliable structure
DROP TABLE IF EXISTS kelas_kitab;
CREATE TABLE kelas_kitab (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kelas_id INTEGER NOT NULL,
    kitab_id INTEGER NOT NULL,
    total_halaman INTEGER NOT NULL,
    start_date TEXT, -- Deployment or Teaching start date
    start_sesi_id INTEGER,
    target_date TEXT, -- Khatam target date
    target_sesi_id INTEGER,
    keterangan TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (kelas_id) REFERENCES kelas(id),
    FOREIGN KEY (kitab_id) REFERENCES kitab(id),
    FOREIGN KEY (start_sesi_id) REFERENCES sesi(id),
    FOREIGN KEY (target_sesi_id) REFERENCES sesi(id),
    UNIQUE(kelas_id, kitab_id)
);

-- Refine kelas_guru for time-based pacing per teacher segment
DROP TABLE IF EXISTS kelas_guru;
CREATE TABLE kelas_guru (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kelas_id INTEGER NOT NULL,
    guru_id INTEGER NOT NULL,
    kitab_id INTEGER,
    start_page INTEGER,
    end_page INTEGER,
    start_date TEXT,
    start_sesi_id INTEGER,
    target_date TEXT,
    target_sesi_id INTEGER,
    target_label TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (kelas_id) REFERENCES kelas(id),
    FOREIGN KEY (guru_id) REFERENCES guru(id),
    FOREIGN KEY (kitab_id) REFERENCES kitab(id),
    FOREIGN KEY (start_sesi_id) REFERENCES sesi(id),
    FOREIGN KEY (target_sesi_id) REFERENCES sesi(id)
);
