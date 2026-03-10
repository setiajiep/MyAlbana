# Draft Tugas Perbaikan: Alur Login & Registrasi (MyAlbana)

Kepada Agent Gemini (atau implementator),

Aplikasi saat ini mengalami kendala yakni ketika pengguna memasukkan informasi login yang salah atau gagal mendaftar, pesan error asli (seperti "Email atau password salah" atau "Email sudah terdaftar") tidak muncul, melainkan kembali ke pesan generik default ("Gagal mendaftar, coba lagi") atau halamannya malah memuat ulang (*refresh*) secara tidak wajar. Selain itu, ada risiko kegagalan beruntun pada database saat proses pendaftaran jika error terjadi di tengah jalan.

Berikut adalah 3 langkah pasti dan baris kode (*exact code*) yang **WAJIB** diterapkan untuk menyelesaikan kendala tersebut dengan tuntas:

---

### Langkah 1: Perbaikan Interceptor Axios (Frontend)
**File Target:** `frontend/src/services/api.ts`
**Masalah:** Status `401 Unauthorized` dari backend (yang menandakan password salah) dicegat secara buta oleh interceptor, lalu dipaksa untuk *redirect/reload* `window.location.href = '/login'`. Akibatnya, fungsi di `LoginPage.tsx` tidak mendapat kesempatan memperbarui teks UI error.
**Solusi:** Berikan pengecualian bagi permintaan yang memang menargetkan `/api/auth/login`.

Cari blok kode ini:
```typescript
// Response interceptor - handle auth errors
apiClient.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('myalbana_token');
            localStorage.removeItem('myalbana_user');
            window.location.href = '/login';
        }
        return Promise.reject(error);
    }
);
```
Lalu **ubah (replace)** menjadi:
```typescript
// Response interceptor - handle auth errors
apiClient.interceptors.response.use(
    (response) => response,
    (error) => {
        // [PERBAIKAN] Jangan hapus token & refresh jika asalnya dari percobaan login!
        const isLoginAttempt = error.config?.url?.includes('/api/auth/login');
        
        if (error.response?.status === 401 && !isLoginAttempt) {
            localStorage.removeItem('myalbana_token');
            localStorage.removeItem('myalbana_user');
            window.location.href = '/login';
        }
        return Promise.reject(error);
    }
);
```

---

### Langkah 2: Tambahkan Mekanisme Rollback Pada Proses Registrasi (Backend)
**File Target:** `backend/src/routes/auth.routes.ts`
**Masalah:** Route `POST /register` mensyaratkan 2 operasi `INSERT` (Satu ke tabel `users`, satu ke `santri`). Karena dipisah, jika data `santri` tidak berhasil di-*insert* karena constraint atau salah kolom, akun user akan tergantung (menjadi sampah/orphan data). Akibatnya saat mencoba re-register, pengguna mendapati error "Email sudah terdaftar" namun tidak bisa memvalidasinya.
**Solusi:** Tambahkan `try-catch` terstruktur. Jika tabel `santri` error, kita *rollback* tabel `users`-nya.

Cari blok kode di dalam `auth.post('/register', ...)` yang memuat logika `insert` tabel users sampai bawah sebelum `return successResponse(...)`.
**Ubah seluruh bagian proses insert dan return** (Baris #32 sampai #47) menjadi seperti berikut:
```typescript
        const password_hash = await hashPassword(password);
        let createdUserId: number | undefined;

        try {
            // 1. Create user with pending status
            const userResult = await c.env.DB.prepare(
                'INSERT INTO users (email, password_hash, name, role, status) VALUES (?, ?, ?, ?, ?) RETURNING id'
            ).bind(email, password_hash, nama, 'santri', 'pending').first<{ id: number }>();

            if (!userResult) return errorResponse(c, 'Database Error', 'Gagal membuat akun', 500);
            createdUserId = userResult.id;

            // 2. Create santri record
            const santriResult = await c.env.DB.prepare(
                `INSERT INTO santri (user_id, nama, tanggal_lahir, alamat, daerah, desa, kelompok, wali, nomor_whatsapp, status)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`
            ).bind(createdUserId, nama, tanggal_lahir, alamat, daerah, desa, kelompok || null, wali, nomor_whatsapp, 'pending')
             .first<{ id: number }>();

            return successResponse(c, { user_id: createdUserId, santri_id: santriResult?.id },
                'Pendaftaran berhasil! Silakan tunggu validasi admin.', 201);
                
        } catch (dbError) {
            console.error('Registration failed at linking process:', dbError);
            
            // ROLLBACK MANUAL
            if (createdUserId) {
                await c.env.DB.prepare('DELETE FROM users WHERE id = ?').bind(createdUserId).run();
            }
            return errorResponse(c, 'Database Error', 'Aplikasi gagal menyimpan data santri. Mohon periksa kelengkapan form dan ulangi.', 500);
        }
```

---

### Langkah 3: Kebijakan CORS untuk Lingkungan Dev yang Fleksibel (Backend)
**File Target:** `backend/src/index.ts`
**Masalah:** Saat menjalankan local Frontend di Vite, kadang memakan port seperti `:5174` jika `:5173` sedang tersita. Kebijakan saat ini kaku memblok port tersebut, hal mana menghasilkan "Network Error" dan front-end kembali memunculkan kalimat generik (membuat pesan dari API tertutup seutuhnya).
**Solusi:** Izinkan seluruh origin localhost secara dinamis.

Cari di file `backend/src/index.ts`:
```typescript
    origin: (origin) => {
        const allowed = ['http://localhost:5173', 'https://myalbana.pages.dev'];
        if (!origin || allowed.includes(origin) || origin.endsWith('.pages.dev')) return origin;
        return null;
    },
```
**Ubah (Replace)** menjadi:
```typescript
    origin: (origin) => {
        // [PERBAIKAN CORS] Ijinkan semua local port untuk memfasilitasi Vite dev.
        if (!origin) return 'http://localhost:5173';
        if (origin.startsWith('http://localhost:')) return origin;
        if (origin === 'https://myalbana.pages.dev' || origin.endsWith('.pages.dev')) return origin;
        return 'https://myalbana.pages.dev';
    },
```

---

### Misi Eksekusi Kepada Agent
Tugas yang harus kamu (agent) jalankan pada turn ini adalah **mengubah 3 file** di atas sesuai instruksi spesifik yang diberikan. Terapkan penggantian pada ketiga file tersebut, simpan, lalu laporkan bahwa fungsionalitas login dan error *handling* sudah diperbaiki.
