-- Seed data for MyAlbana
-- Migration: 0002_seed.sql

-- Default admin user (password: Admin@123)
-- bcrypt hash generated with 10 rounds
INSERT OR IGNORE INTO users (email, password_hash, name, role, status)
VALUES (
  'admin@myalbana.id',
  '$2a$10$rQnHdJZk5MQh7xfJq4pTp.OhZvqGHHGdFfWFdC5jxdqmOigjGl3Ry',
  'Administrator',
  'admin',
  'active'
);

-- Default landing content sections
INSERT OR IGNORE INTO landing_content (section_key, title, content, sort_order, is_active)
VALUES 
  ('profil', 'Profil Pesantren', 'Pondok Pesantren Burhan Albana adalah lembaga pendidikan Islam yang berdiri untuk mencetak generasi Qurani yang berakhlak mulia. Berdiri sejak tahun 2005, pesantren ini telah melahirkan ratusan santri yang tersebar di berbagai penjuru negeri.', 1, 1),
  ('visi_misi', 'Visi & Misi', '**Visi:** Menjadi lembaga pendidikan Islam terkemuka yang melahirkan generasi Qurani, berilmu, dan berakhlak mulia.\n\n**Misi:**\n1. Menyelenggarakan pendidikan Al-Quran dan kitab kuning secara sistematis\n2. Membentuk karakter santri yang islami dan mandiri\n3. Mengembangkan potensi santri dalam bidang ilmu agama dan umum\n4. Membangun lingkungan pesantren yang kondusif dan islami', 2, 1),
  ('info_pendaftaran', 'Informasi Pendaftaran', '**Persyaratan Pendaftaran:**\n- Usia minimal 12 tahun\n- Telah khatam Al-Quran\n- Surat izin orang tua/wali\n- Foto 3x4 (2 lembar)\n- Fotokopi KTP orang tua/wali\n\n**Waktu Pendaftaran:**\nDibuka sepanjang tahun. Santri baru dapat mendaftar kapan saja dan akan diproses oleh admin.\n\n**Biaya:**\nHubungi pesantren untuk informasi biaya bulanan.', 3, 1),
  ('berita', 'Berita & Pengumuman', '**Pengumuman Terbaru**\n\nSelamat datang di sistem informasi Pondok Pesantren Burhan Albana. Sistem ini membantu pengelolaan administrasi santri, absensi, dan jurnal pengajian secara digital.\n\nUntuk informasi lebih lanjut, silakan hubungi pengurus pesantren.', 4, 1);

-- Seed kitab data
INSERT OR IGNORE INTO kitab (nama_kitab, jumlah_jilid) VALUES
  ('Jurumiyah', 1),
  ('Imrithi', 1),
  ('Alfiyah Ibnu Malik', 2),
  ('Safinatun Naja', 1),
  ('Fathul Qorib', 2),
  ('Taqrib', 1),
  ('Bulughul Maram', 1),
  ('Riyadhus Shalihin', 2),
  ('Ihya Ulumiddin', 4),
  ('Tafsir Jalalain', 2);

INSERT OR IGNORE INTO kitab_jilid (kitab_id, nomor_jilid, halaman_awal, halaman_akhir) VALUES
  (1, 1, 1, 80),
  (2, 1, 1, 120),
  (3, 1, 1, 200),
  (3, 2, 201, 400),
  (4, 1, 1, 60),
  (5, 1, 1, 250),
  (5, 2, 251, 500),
  (6, 1, 1, 180),
  (7, 1, 1, 350),
  (8, 1, 1, 300),
  (8, 2, 301, 600),
  (9, 1, 1, 400),
  (9, 2, 401, 700),
  (9, 3, 701, 1000),
  (9, 4, 1001, 1400),
  (10, 1, 1, 350),
  (10, 2, 351, 700);
