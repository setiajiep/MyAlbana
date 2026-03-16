-- Migration: 0009_hadits_data.sql

-- 1. Sunan Ibnu Majah (3 Jilid)
INSERT INTO kitab (nama_kitab, jumlah_jilid) VALUES ('Sunan Ibnu Majah (3 Jilid)', 3);
INSERT INTO kitab_jilid (kitab_id, nomor_jilid, halaman_awal, halaman_akhir) SELECT id, 1, 1, 428 FROM kitab WHERE nama_kitab = 'Sunan Ibnu Majah (3 Jilid)';
INSERT INTO kitab_jilid (kitab_id, nomor_jilid, halaman_awal, halaman_akhir) SELECT id, 2, 1, 407 FROM kitab WHERE nama_kitab = 'Sunan Ibnu Majah (3 Jilid)';
INSERT INTO kitab_jilid (kitab_id, nomor_jilid, halaman_awal, halaman_akhir) SELECT id, 3, 1, 358 FROM kitab WHERE nama_kitab = 'Sunan Ibnu Majah (3 Jilid)';

-- 2. Sunan At-Tirmidzi (4 Jilid)
INSERT INTO kitab (nama_kitab, jumlah_jilid) VALUES ('Sunan At-Tirmidzi (4 Jilid)', 4);
INSERT INTO kitab_jilid (kitab_id, nomor_jilid, halaman_awal, halaman_akhir) SELECT id, 1, 1, 398 FROM kitab WHERE nama_kitab = 'Sunan At-Tirmidzi (4 Jilid)';
INSERT INTO kitab_jilid (kitab_id, nomor_jilid, halaman_awal, halaman_akhir) SELECT id, 2, 1, 441 FROM kitab WHERE nama_kitab = 'Sunan At-Tirmidzi (4 Jilid)';
INSERT INTO kitab_jilid (kitab_id, nomor_jilid, halaman_awal, halaman_akhir) SELECT id, 3, 1, 458 FROM kitab WHERE nama_kitab = 'Sunan At-Tirmidzi (4 Jilid)';
INSERT INTO kitab_jilid (kitab_id, nomor_jilid, halaman_awal, halaman_akhir) SELECT id, 4, 1, 479 FROM kitab WHERE nama_kitab = 'Sunan At-Tirmidzi (4 Jilid)';

-- 3. Sunan Abu Daud (4 Jilid)
INSERT INTO kitab (nama_kitab, jumlah_jilid) VALUES ('Sunan Abu Daud (4 Jilid)', 4);
INSERT INTO kitab_jilid (kitab_id, nomor_jilid, halaman_awal, halaman_akhir) SELECT id, 1, 1, 436 FROM kitab WHERE nama_kitab = 'Sunan Abu Daud (4 Jilid)';
INSERT INTO kitab_jilid (kitab_id, nomor_jilid, halaman_awal, halaman_akhir) SELECT id, 2, 1, 417 FROM kitab WHERE nama_kitab = 'Sunan Abu Daud (4 Jilid)';
INSERT INTO kitab_jilid (kitab_id, nomor_jilid, halaman_awal, halaman_akhir) SELECT id, 3, 1, 367 FROM kitab WHERE nama_kitab = 'Sunan Abu Daud (4 Jilid)';
INSERT INTO kitab_jilid (kitab_id, nomor_jilid, halaman_awal, halaman_akhir) SELECT id, 4, 1, 364 FROM kitab WHERE nama_kitab = 'Sunan Abu Daud (4 Jilid)';

-- 4. Shohih Muslim (4 Jilid - Darul Hadits)
INSERT INTO kitab (nama_kitab, jumlah_jilid) VALUES ('Shohih Muslim (4 Jilid - Darul Hadits)', 4);
INSERT INTO kitab_jilid (kitab_id, nomor_jilid, halaman_awal, halaman_akhir) SELECT id, 1, 1, 559 FROM kitab WHERE nama_kitab = 'Shohih Muslim (4 Jilid - Darul Hadits)';
INSERT INTO kitab_jilid (kitab_id, nomor_jilid, halaman_awal, halaman_akhir) SELECT id, 2, 1, 533 FROM kitab WHERE nama_kitab = 'Shohih Muslim (4 Jilid - Darul Hadits)';
INSERT INTO kitab_jilid (kitab_id, nomor_jilid, halaman_awal, halaman_akhir) SELECT id, 3, 1, 513 FROM kitab WHERE nama_kitab = 'Shohih Muslim (4 Jilid - Darul Hadits)';
INSERT INTO kitab_jilid (kitab_id, nomor_jilid, halaman_awal, halaman_akhir) SELECT id, 4, 1, 565 FROM kitab WHERE nama_kitab = 'Shohih Muslim (4 Jilid - Darul Hadits)';

-- 5. Shohih Al-Bukhori (4 Jilid - Darul Hadits)
INSERT INTO kitab (nama_kitab, jumlah_jilid) VALUES ('Shohih Al-Bukhori (4 Jilid - Darul Hadits)', 4);
INSERT INTO kitab_jilid (kitab_id, nomor_jilid, halaman_awal, halaman_akhir) SELECT id, 1, 1, 500 FROM kitab WHERE nama_kitab = 'Shohih Al-Bukhori (4 Jilid - Darul Hadits)';
INSERT INTO kitab_jilid (kitab_id, nomor_jilid, halaman_awal, halaman_akhir) SELECT id, 2, 1, 529 FROM kitab WHERE nama_kitab = 'Shohih Al-Bukhori (4 Jilid - Darul Hadits)';
INSERT INTO kitab_jilid (kitab_id, nomor_jilid, halaman_awal, halaman_akhir) SELECT id, 3, 1, 506 FROM kitab WHERE nama_kitab = 'Shohih Al-Bukhori (4 Jilid - Darul Hadits)';
INSERT INTO kitab_jilid (kitab_id, nomor_jilid, halaman_awal, halaman_akhir) SELECT id, 4, 1, 492 FROM kitab WHERE nama_kitab = 'Shohih Al-Bukhori (4 Jilid - Darul Hadits)';

-- 6. Sunan An-Nasai
INSERT INTO kitab (nama_kitab, jumlah_jilid) VALUES ('Sunan An-Nasai', 4);
INSERT INTO kitab_jilid (kitab_id, nomor_jilid, halaman_awal, halaman_akhir) SELECT id, 1, 1, 349 FROM kitab WHERE nama_kitab = 'Sunan An-Nasai';
INSERT INTO kitab_jilid (kitab_id, nomor_jilid, halaman_awal, halaman_akhir) SELECT id, 2, 1, 352 FROM kitab WHERE nama_kitab = 'Sunan An-Nasai';
INSERT INTO kitab_jilid (kitab_id, nomor_jilid, halaman_awal, halaman_akhir) SELECT id, 3, 1, 387 FROM kitab WHERE nama_kitab = 'Sunan An-Nasai';
INSERT INTO kitab_jilid (kitab_id, nomor_jilid, halaman_awal, halaman_akhir) SELECT id, 4, 1, 371 FROM kitab WHERE nama_kitab = 'Sunan An-Nasai';
