-- Refine targets for progress tracking
DROP TABLE IF EXISTS kelas_guru;
CREATE TABLE kelas_guru (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kelas_id INTEGER NOT NULL,
    guru_id INTEGER NOT NULL,
    kitab_id INTEGER,
    start_page INTEGER,
    end_page INTEGER,
    target_label TEXT, -- e.g. "Bab 1 - 5"
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (kelas_id) REFERENCES kelas(id),
    FOREIGN KEY (guru_id) REFERENCES guru(id),
    FOREIGN KEY (kitab_id) REFERENCES kitab(id)
);

DROP TABLE IF EXISTS kelas_kitab;
CREATE TABLE kelas_kitab (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kelas_id INTEGER NOT NULL,
    kitab_id INTEGER NOT NULL,
    total_halaman INTEGER,
    keterangan TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (kelas_id) REFERENCES kelas(id),
    FOREIGN KEY (kitab_id) REFERENCES kitab(id),
    UNIQUE(kelas_id, kitab_id)
);
