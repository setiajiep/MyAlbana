# Graph Report - MyAlbana  (2026-12-21)

## Corpus Check
- 118 files · ~94,715 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 3, .sqlite 2, .toml 1)

## Summary
- 613 nodes · 1605 edges · 30 communities (28 shown, 2 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 2 edges (avg confidence: 0.95)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `3f72b495`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- react
- index.ts
- SantriEditModal.tsx
- frontend/package.json
- router.tsx
- useAuth
- DashboardPage.tsx
- KelasDetailPage
- compilerOptions
- backend/package.json
- compilerOptions
- AbsensiPage
- compilerOptions
- SesiPage
- MyAlbana - Ringkasan Proyek & Struktur Aplikasi
- GuruPage
- JurnalPengajianPage
- KitabPage
- TerobosanPage
- Input.tsx
- jwt.ts
- KelasListPage
- Draft Tugas Perbaikan: Alur Login & Registrasi (MyAlbana)
- LandingContentPage
- React + TypeScript + Vite
- PengajuanPage
- Button.tsx
- frontend/tsconfig.json
- UserManagementPage
- AlumniPage

## God Nodes (most connected - your core abstractions)
1. `react` - 49 edges
2. `lucide-react` - 39 edges
3. `KelasDetailPage()` - 38 edges
4. `ToastContainer()` - 37 edges
5. `useToast()` - 37 edges
6. `useAuth()` - 35 edges
7. `Modal()` - 33 edges
8. `AppRouter()` - 31 edges
9. `hono` - 25 edges
10. `AbsensiPage()` - 24 edges

## Surprising Connections (you probably didn't know these)
- `Keputusan Arsitektur Kunci` --references--> `errorResponse()`  [INFERRED]
  structure.md → backend/src/utils/response.ts
- `Keputusan Arsitektur Kunci` --references--> `successResponse()`  [INFERRED]
  structure.md → backend/src/utils/response.ts
- `AbsensiPage()` --calls--> `Badge()`  [EXTRACTED]
  frontend/src/pages/dashboard/AbsensiPage.tsx → frontend/src/components/ui/Badge.tsx
- `JurnalPengajianPage()` --calls--> `Badge()`  [EXTRACTED]
  frontend/src/pages/dashboard/JurnalPengajianPage.tsx → frontend/src/components/ui/Badge.tsx
- `HubCardPremium()` --calls--> `Badge()`  [EXTRACTED]
  frontend/src/pages/dashboard/kelas/KelasDetailPage.tsx → frontend/src/components/ui/Badge.tsx

## Import Cycles
- None detected.

## Communities (30 total, 2 thin omitted)

### Community 0 - "react"
Cohesion: 0.06
Nodes (83): Badge(), BadgeProps, badgeStyles, statusBadge(), statusLabel(), GenerateJadwalModal(), GenerateJadwalModalProps, EmptyState() (+75 more)

### Community 1 - "index.ts"
Cohesion: 0.12
Nodes (40): app, authMiddleware, requireRole(), absensi, alumni, auth, dashboard, guru (+32 more)

### Community 2 - "SantriEditModal.tsx"
Cohesion: 0.15
Nodes (10): resolveMediaUrl(), resolveSantriPhotoUrl(), SantriAvatar(), SantriAvatarProps, EditTab, parseProfil(), SantriEditModal(), SantriEditModalProps (+2 more)

### Community 3 - "frontend/package.json"
Cohesion: 0.06
Nodes (46): dependencies, axios@^1.13.6, lucide-react@^0.577.0, react@^19.2.0, react-dom@^19.2.0, react-router-dom@^7.13.1, tailwindcss@^4.2.1, @tailwindcss/vite@^4.2.1 (+38 more)

### Community 4 - "router.tsx"
Cohesion: 0.06
Nodes (45): App(), ErrorBoundary, ErrorBoundaryState, AuthProvider(), logout(), stopPreview(), AKTIVITAS_ITEMS, DEWAN_GURU (+37 more)

### Community 5 - "useAuth"
Cohesion: 0.07
Nodes (28): BottomNav(), DashboardLayout(), PreviewBanner(), NavItem, navItems, SECTIONS, Sidebar(), SidebarProps (+20 more)

### Community 6 - "DashboardPage.tsx"
Cohesion: 0.21
Nodes (8): AnalyticsChart(), Card(), CardProps, StatCard(), StatCardProps, DashboardPage(), renderStatCards(), dashboardService

### Community 7 - "KelasDetailPage"
Cohesion: 0.13
Nodes (22): HubCardPremium(), KelasDetailPage(), calculateKitabTotalPages(), fetchData(), handleAddAgenda(), handleAddGuru(), handleAddJadwal(), handleAddKitab() (+14 more)

### Community 8 - "compilerOptions"
Cohesion: 0.09
Nodes (21): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection, moduleResolution (+13 more)

### Community 9 - "backend/package.json"
Cohesion: 0.11
Nodes (20): dependencies, hono@^4.6.0, zod@^3.23.8, devDependencies, @cloudflare/workers-types@^4.20241127.0, typescript@^5.5.2, wrangler@^3.78.7, typescript (+12 more)

### Community 10 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+11 more)

### Community 11 - "AbsensiPage"
Cohesion: 0.18
Nodes (14): AbsensiPage(), fetchKelola(), fetchSantriInKelas(), handleAddIzin(), handleAddKoreksi(), handleAddScope(), handleDeleteIzin(), handleDeleteScope() (+6 more)

### Community 12 - "compilerOptions"
Cohesion: 0.18
Nodes (10): compilerOptions, lib, module, moduleResolution, skipLibCheck, strict, target, types (+2 more)

### Community 13 - "SesiPage"
Cohesion: 0.39
Nodes (8): SesiPage(), fetchData(), handleAgendaSubmit(), handleDeleteAgenda(), handleDeleteLiburRutin(), handleLiburRutinSubmit(), handleSesiDelete(), handleSesiSubmit()

### Community 14 - "MyAlbana - Ringkasan Proyek & Struktur Aplikasi"
Cohesion: 0.22
Nodes (8): Backend (API & Database), Deskripsi Umum, Fitur Utama, Frontend (User Interface), Manajemen Aktor & Hak Akses (Role-Based Access Control), MyAlbana - Ringkasan Proyek & Struktur Aplikasi, Struktur Direktori, Teknologi yang Digunakan (Tech Stack)

### Community 15 - "GuruPage"
Cohesion: 0.32
Nodes (4): GuruPage(), fetchData(), handleDelete(), handleSave()

### Community 16 - "JurnalPengajianPage"
Cohesion: 0.36
Nodes (6): JurnalPengajianPage(), fetchData(), handleDelete(), handleSave(), openCreateModal(), resetFormDefaults()

### Community 17 - "KitabPage"
Cohesion: 0.32
Nodes (4): KitabPage(), fetchData(), handleDelete(), handleSave()

### Community 18 - "TerobosanPage"
Cohesion: 0.32
Nodes (4): TerobosanPage(), handleDelete(), handleSave(), loadData()

### Community 19 - "Input.tsx"
Cohesion: 0.29
Nodes (3): InputProps, SelectProps, TextareaProps

### Community 20 - "jwt.ts"
Cohesion: 0.60
Nodes (5): base64UrlDecode(), base64UrlEncode(), getKey(), signJWT(), verifyJWT()

### Community 21 - "KelasListPage"
Cohesion: 0.40
Nodes (3): KelasListPage(), fetchData(), handleSubmit()

### Community 22 - "Draft Tugas Perbaikan: Alur Login & Registrasi (MyAlbana)"
Cohesion: 0.33
Nodes (5): Draft Tugas Perbaikan: Alur Login & Registrasi (MyAlbana), Langkah 1: Perbaikan Interceptor Axios (Frontend), Langkah 2: Tambahkan Mekanisme Rollback Pada Proses Registrasi (Backend), Langkah 3: Kebijakan CORS untuk Lingkungan Dev yang Fleksibel (Backend), Misi Eksekusi Kepada Agent

### Community 23 - "LandingContentPage"
Cohesion: 0.70
Nodes (5): LandingContentPage(), fetchAll(), handleSave(), switchSection(), updateForm()

### Community 24 - "React + TypeScript + Vite"
Cohesion: 0.50
Nodes (3): Expanding the ESLint configuration, React Compiler, React + TypeScript + Vite

### Community 25 - "PengajuanPage"
Cohesion: 0.83
Nodes (4): PengajuanPage(), fetchData(), handleAlumniSubmit(), handleProcess()

### Community 28 - "UserManagementPage"
Cohesion: 0.43
Nodes (5): UserManagementPage(), fetchData(), handleDelete(), handlePermanentDelete(), handleSave()

### Community 29 - "AlumniPage"
Cohesion: 0.67
Nodes (3): AlumniPage(), fetchData(), handleSubmit()

## Knowledge Gaps
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `SantriEditModal.tsx`, `frontend/package.json`, `router.tsx`, `useAuth`, `DashboardPage.tsx`, `Input.tsx`, `Button.tsx`?**
  _High betweenness centrality (0.104) - this node is a cross-community bridge._
- **Should `react` be split into smaller, more focused modules?**
  _Cohesion score 0.059576169532187126 - nodes in this community are weakly interconnected._
- **Why does `KelasDetailPage()` connect `KelasDetailPage` to `react`, `SantriEditModal.tsx`, `useAuth`?**
  _High betweenness centrality (0.058) - this node is a cross-community bridge._
- **Should `index.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11790744466800805 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `react` to `SantriEditModal.tsx`, `frontend/package.json`, `router.tsx`, `useAuth`, `DashboardPage.tsx`?**
  _High betweenness centrality (0.053) - this node is a cross-community bridge._
- **Should `frontend/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.06037414965986394 - nodes in this community are weakly interconnected._
- **Should `router.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.05565638233514821 - nodes in this community are weakly interconnected._