# MyAlbana - Ringkasan Proyek & Struktur Aplikasi

## Deskripsi Umum
**MyAlbana** adalah Sistem Informasi Manajemen untuk Pondok Pesantren Burhan Albana. Aplikasi ini mendigitalkan proses administratif pesantren, termasuk pencatatan data santri, absensi, jurnal pengajian, manajemen kitab, serta informasi publik pesantren melalui landing page yang dinamis.

## Teknologi yang Digunakan (Tech Stack)

### Frontend (User Interface)
- **Framework:** React 19 dengan TypeScript
- **Build Tool:** Vite
- **Styling:** CSS Vanilla (Berdasarkan desain modern dengan custom properties/variabel)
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
   - Registrasi santri baru dengan alur form multi-langkah (Data Pribadi, Data Orang Tua, Alamat Lengkap).
   - Akun santri baru otomatis berstatus `pending` dan menunggu validasi admin.

2. **Dashboard:**
   - Ringkasan data statistik real-time sesuai role (Jumlah Santri, Target Absensi, dsb).

3. **Manajemen Santri:**
   - **Daftar Santri:** Melihat selutuh santri, filter berdasarkan status dan pencarian nama.
   - **Validasi Santri:** Menu khusus Admin untuk menyetujui (`aktif`) atau menolak (`ditolak`) pendaftaran santri baru.

4. **Manajemen Guru & Kitab:**
   - CRUD data Guru, termasuk mapping spesialisasi (Kitab apa saja yang diajar).
   - CRUD data Kitab, termasuk fleksibilitas menambahkan Jilid/Juz pada Kitab yang tebal (misal: Jilid 1 hal 1-50).

5. **Pelaksanaan Pendidikan:**
   - **Absensi:** Mencatat kehadiran santri per sesi (fajar, pagi, siang, malam). Admin/Guru bisa melakukan set-all status. Santri hanya bisa melihat rekap di tab sebelah (Input tab disembunyikan untuk role santri).
   - **Jurnal Pengajian:** Catatan progress pembelajaran. Guru memasukkan tanggal, guru, kitab, jilid (opsional), dan halaman terakhir yang dicapai.

6. **Manajemen Landing Page (CMS):**
   - Halaman publik (Landing Page) yang kontennya dapat diubah langsung oleh Admin tanpa perlu deployment ulang.
   - Terdiri dari section: Profil, Visi_Misi, Info_Pendaftaran, Berita. Teks mendukung formatting dasar markdown.

## Struktur Direktori

\`\`\`text
NewMyAlbanav2/
├── backend/                  # Kode sumber API (Cloudflare Workers)
│   ├── migrations/           # File SQL untuk skema database (D1) dan data awal (seed)
│   ├── src/
│   │   ├── middleware/       # Middleware Hono (Autentikasi JWT, validasi error)
│   │   ├── routes/           # Routing API terpisah per domain modul (auth, santri, guru, absensi, dll)
│   │   ├── types/            # Tipe data TypeScript untuk Worker (Env variables)
│   │   ├── utils/            # Helper fungsi (hashing password, sign/verify JWT, custom response formatter)
│   │   └── index.ts          # Entry point aplikasi Hono. Menggabungkan semua routes.
│   └── wrangler.toml         # Konfigurasi Cloudflare Workers (CORS URL, nama DB, binding variables)
│
├── frontend/                 # Kode sumber UI (React Vite)
│   ├── public/               # Asset statis (Logo, favicon, gambar)
│   ├── src/
│   │   ├── components/
│   │   │   ├── layout/       # Komponen layout dasar (Sidebar, Topbar, DashboardLayout)
│   │   │   └── ui/           # Komponen UI Reusable (Modal, Badge, Pagination, LoadingSpinner, Toast)
│   │   ├── contexts/         # React Context untuk State Global (AuthContext untuk sesi JWT)
│   │   ├── hooks/            # Custom React hooks (useToast, useDebounce, dll)
│   │   ├── pages/            # Halaman aplikasi
│   │   │   ├── dashboard/    # Halaman-halaman untuk user yang login (Admin/Guru/Santri)
│   │   │   └── public/       # Halaman Landing, Login, dan Register
│   │   ├── services/         # Layer komunikasi API (Axios wrapper memanggil backend endpoints)
│   │   ├── types/            # Definisi Interface/Tipe global untuk Frontend
│   │   ├── App.tsx           # Entry point React
│   │   ├── index.css         # Styling global menggunakan pattern modern CSS Variables
│   │   ├── main.tsx          # Root rendering React DOM
│   │   └── router.tsx        # Konfigurasi rute menggunakan BrowserRouter, beserta pelindung ProtectedRoute
│   ├── .env                  # Environment Variables untuk dev (VITE_API_URL)
│   └── .env.production       # Environment Variables untuk build production
│
├── myalbana_technical_specification.md.resolved # Dokumen rujukan awal (bisa diabaikan oleh kode)
└── structure.md              # File referensi ini
\`\`\`

## Keputusan Arsitektur Kunci (Catatan untuk AI/Agen Lain)
1. **API Response:** Seluruh standar respon API didefinisikan secara statis melalui fungsi pembantu (helper) `successResponse` dan `errorResponse` di sisi backend agar bentuk JSON response konsisten di frontend.
2. **React 19 & TypeScript Strict:** Komponen React tidak menggunakan import default `import React` karena telah mematuhi sintaks ES Module modern (react jsx runtime). Selalu pasang tipe data yang spesifik (misal: `import { FormEvent } from 'react'`). 
3. **Optimisasi CSS:** Menghindari utility class besar jika tidak perlu, lebih sering menggunakan file `index.css` atau properti *style* inline jika butuh fleksibilitas. Desain sangat bergantung pada variabel CSS di `:root` (contoh: `var(--primary)`).
4. **Cloudflare D1:** D1 adalah SQLite yang beroperasi secara *serverless*. Pastikan setiap query dibungkus dengan metode mitigasi injeksi yang aman (`.bind()`), hindari string concat pada parameter SQL.
5. **CORS:** Cloudflare Worker / API sangat berhati-hati dengan aturan CORS. Konfigurasi asalnya di set melalui `FRONTEND_URL` di `wrangler.toml` yang dibaca middleware. Pastikan konsisten antara link *dev* dan *production*.
