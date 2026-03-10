# MyAlbana - Ringkasan Proyek & Struktur Aplikasi

## Deskripsi Umum
**MyAlbana** adalah Sistem Informasi Manajemen untuk Pondok Pesantren Burhan Albana. Aplikasi ini mendigitalkan proses administratif pesantren, termasuk pencatatan data santri, absensi, jurnal pengajian, manajemen kitab, serta informasi publik pesantren melalui landing page yang dinamis.

## Teknologi yang Digunakan (Tech Stack)

### Frontend (User Interface)
- **Framework:** React 19 dengan TypeScript
- **Build Tool:** Vite
- **Styling:** Premium UI Design (Vanilla CSS dengan variabel modern, Glassmorphism, Dynamic Transitions)
- **Routing:** React Router DOM v7
- **Icon:** Lucide React
- **API Client:** Axios
- **Deployment:** Cloudflare Pages
- **URL Produksi:** `https://myalbana.pages.dev`

### Backend (API & Database)
- **Runtime:** Cloudflare Workers (Edge runtime)
- **Framework REST API:** Hono.js
- **Database:** Cloudflare D1 (Serverless SQLite)
- **Autentikasi:** JWT (JSON Web Tokens) dengan algoritma HMAC-SHA256 (Web Crypto API)
- **Password Hashing:** PBKDF2 (Web Crypto API)
- **Deployment:** Wrangler / Cloudflare API
- **URL Produksi:** `https://api-myalbana.setiajiekaputra00.workers.dev`

## Manajemen Aktor & Hak Akses (Role-Based Access Control)

Sistem ini membagi pengguna ke dalam tiga peran (role) utama:
1. **Admin (`admin`):**
   - Memiliki akses penuh ke seluruh sistem.
   - Mengelola data master (Guru, Kitab, Santri).
   - Memvalidasi pendaftaran santri baru.
   - Melihat rekapitulasi data dan dashboard penuh.
   - Mengelola konten CMS untuk Landing Page.
   - Mengelola Manajemen User (Admin dapat menonaktifkan akun).

2. **Guru (`guru`):**
   - Input dan monitoring absensi santri di kelas yang diajarnya.
   - Mengisi dan mengelola Jurnal Pengajian berdasarkan kitab yang diampu.
   - Melihat daftar santri aktif.
   - Dashboard disesuaikan untuk menampilkan metrik pribadinya (Absensi hari ini, Jurnal saya, Kitab yang diajar).

3. **Santri (`santri`):**
   - Akses sangat terbatas, fokus pada data personal.
   - Hanya dapat melihat rekap absensi dirinya sendiri.
   - Melihat riwayat jurnal pengajian dari kelas yang diikutinya.
   - Tidak memiliki hak input atau edit untuk absensi maupun jurnal.

## Fitur Utama

1. **Autentikasi & Registrasi:**
   - Login menggunakan email dan password.
   - Registrasi santri baru dengan alur form multi-langkah.
   - Akun santri baru otomatis berstatus `pending` dan menunggu validasi admin.

2. **Dashboard:**
   - Ringkasan data statistik real-time sesuai role (Jumlah Santri, Target Absensi, dsb).

3. **Manajemen Santri:**
   - **Daftar Santri:** Melihat selutuh santri, filter berdasarkan status dan pencarian nama.
   - **Validasi Santri:** Menu khusus Admin untuk menyetujui (`aktif`) atau menolak (`ditolak`) pendaftaran santri baru.

4. **Manajemen Guru & Kitab:**
   - CRUD data Guru dan Kitab.
   - Mapping spesialisasi guru terhadap materi tertentu.

5. **Pelaksanaan Pendidikan:**
    - **Absensi Kegiatan:** Mencatat kehadiran santri per sesi (fajar, pagi, siang, malam).
   - **Jurnal Pengajian:** Catatan progress pembelajaran harian.

6. **Manajemen Kelas (Modul Baru):**
   - CRUD data Kelas (Nama Kelas, Gedung, Keterangan).
    - Detail Kelas Berbasis Tab:
      - **Santri:** Daftar santri yang tergabung dalam kelas.
      - **Progres Guru:** Visualisasi progress bar capaian pengajaran guru terhadap target halaman per kitab.
      - **Progres Materi:** Visualisasi progress bar capaian kitab secara keseluruhan dalam satu kelas.
      - **Config Guru:** Pengaturan target halaman spesifik (Start/End Page) serta target waktu (Tanggal & Sesi Mulai sampai Khatam).
      - **Config Materi:** Penetapan kitab dan total halaman target di kelas tersebut.
      - **Sesi & Kalender:** Pengaturan jadwal sesi harian dan kalender kegiatan untuk menghitung target ideal (Target Seharusnya) secara otomatis.
      - **Absensi & Jurnal:** Shortcut navigasi untuk mencatatkan kehadiran dan log harian.

7. **Alumni & Pengajuan Kembali:**
   - Pencatatan data santri yang sudah lulus (Alumni).
   - Modul pengajuan untuk santri lama yang ingin aktif kembali.

8. **Manajemen Landing Page (CMS):**
   - Profil, Visi_Misi, Info_Pendaftaran, Berita. Markdown support.

## Struktur Direktori

```text
NewMyAlbanav2/
├── backend/                  # Kode sumber API (Cloudflare Workers)
│   ├── migrations/           # SQL Migrations (0001-0005: Schema, Seed, Extensions, Progress)
│   ├── src/
│   │   ├── middleware/       # Middleware Hono (Auth, Roles)
│   │   ├── routes/           # Domain Routes: auth, santri, guru, kelas, kegiatan, absensi, alumni, pengajuan, landing
│   │   └── index.ts          # Root Hono App
│   └── wrangler.toml         # Workers Config & D1 Bindings
│
├── frontend/                 # Kode sumber UI (React Vite)
│   ├── src/
│   │   ├── components/
│   │   │   ├── layout/       # Sidebar (Collapsible), Topbar, DashboardLayout
│   │   │   └── ui/           # Modal, Badge, LoadingSpinner, Toast, StatCard
│   │   ├── pages/
│   │   │   ├── dashboard/    # Absensi, Jurnal, Kelas (List & Detail), Alumni, Pengajuan, Users
│   │   │   └── public/       # Landing, Login, Register
│   │   ├── services/         # API Layer (Axios)
│   │   └── router.tsx        # App Routing
│   └── index.css             # Design System (Custom Props, Sidebar Styles, Layout Utilities)
└── structure.md              # File referensi ini
```

## Keputusan Arsitektur Kunci
1. **API Response:** Konsisten melalui `successResponse` dan `errorResponse`.
2. **React 19 & TypeScript Strict:** ES Module modern tanpa import default React.
3. **Optimisasi CSS:** Vanilla CSS dengan variabel di `:root`.
4. **Cloudflare D1:** SQLite serverless dengan bind parameter untuk security.
5. **CORS:** Diatur via `FRONTEND_URL` di `wrangler.toml`.
6. **Progress Logic:** Kalkulasi persentase di backend (`/api/kelas/:id/progress`) berdasarkan `MAX(halaman)` di tabel kegiatan.
