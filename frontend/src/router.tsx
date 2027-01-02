import { type ReactNode } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { isLimitedAdmin, hasAdminAccess, hasKeuanganRead, canManagePengajuan } from './utils/permissions';
import { lazy, Suspense } from 'react';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { LandingPage } from './pages/public/LandingPage';
import { LoginPage } from './pages/public/LoginPage';
import { MagicLoginPage } from './pages/public/MagicLoginPage';
import { RegisterPage } from './pages/public/RegisterPage';
import { ForgotPasswordPage } from './pages/public/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/public/ResetPasswordPage';
import { PortalOrtuPage } from './pages/public/PortalOrtuPage';
import { DashboardPage } from './pages/dashboard/DashboardPage';
import { SantriPage } from './pages/dashboard/SantriPage';
import { ValidasiSantriPage } from './pages/dashboard/ValidasiSantriPage';
import { GuruPage } from './pages/dashboard/GuruPage';
import { KitabPage } from './pages/dashboard/KitabPage';
import { AbsensiPage } from './pages/dashboard/AbsensiPage';
import { AbsensiGuruPage } from './pages/dashboard/AbsensiGuruPage';
import { JurnalPengajianPage } from './pages/dashboard/JurnalPengajianPage';
import { UserManagementPage } from './pages/dashboard/UserManagementPage';
import { LandingContentPage } from './pages/dashboard/LandingContentPage';
import { KelasDetailPage } from './pages/dashboard/kelas/KelasDetailPage';
import { SesiPage } from './pages/dashboard/sesi/SesiPage';
import { TargetHarianPage } from './pages/dashboard/TargetHarianPage';
import { AlumniPage } from './pages/dashboard/alumni/AlumniPage';
import { PengajuanPage } from './pages/dashboard/pengajuan/PengajuanPage';
import { ProfilePage } from './pages/dashboard/ProfilePage';
import { JadwalMengajarPage } from './pages/dashboard/JadwalMengajarPage';
import { TerobosanPage } from './pages/dashboard/TerobosanPage';
import { PerizinanPage } from './pages/dashboard/PerizinanPage';
import { PenitipanBarangPage } from './pages/dashboard/PenitipanBarangPage';

// Lazy-load modul Keuangan agar bundle utama MyAlbana tetap ringan
const KeuanganDashboardPage = lazy(() => import('./keuangan/pages/KeuanganDashboardPage'));
const KeuanganTransactionsPage = lazy(() => import('./keuangan/pages/TransactionsPage'));
const KeuanganWalletsPage = lazy(() => import('./keuangan/pages/WalletsPage'));
const KeuanganBudgetsPage = lazy(() => import('./keuangan/pages/BudgetsPage'));
const KeuanganCategoriesPage = lazy(() => import('./keuangan/pages/CategoriesPage'));
const KeuanganStudentsPage = lazy(() => import('./keuangan/pages/StudentsPage'));
const KeuanganFoodPage = lazy(() => import('./keuangan/pages/FoodPage'));
const KeuanganConsumptionsPage = lazy(() => import('./keuangan/pages/ConsumptionsPage'));
const KeuanganReportsPage = lazy(() => import('./keuangan/pages/ReportsPage'));
const KeuanganReportsPrintPage = lazy(() => import('./keuangan/pages/ReportsPrintPage'));
const KeuanganChartsPage = lazy(() => import('./keuangan/pages/ChartsPage'));
const PortalTransparansiPage = lazy(() => import('./keuangan/pages/PortalTransparansiPage'));

function KeuanganFallback() {
    return (
        <div style={{ minHeight: '40vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>
            Memuat modul keuangan...
        </div>
    );
}

function KeuanganGuard({ children }: { children: ReactNode }) {
    const { user } = useAuth();
    if (!hasKeuanganRead(user)) {
        return <Navigate to="/dashboard" replace />;
    }
    return <Suspense fallback={<KeuanganFallback />}>{children}</Suspense>;
}

function NotFound() {
    return (
        <div style={{
            minHeight: '100vh', display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center',
            background: 'var(--bg)',
        }}>
            <div style={{ fontSize: 80, marginBottom: 16 }}>404</div>
            <h1 style={{ fontSize: 24, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8 }}>Halaman Tidak Ditemukan</h1>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 24 }}>Halaman yang Anda cari tidak ada.</p>
            <a href="/" className="btn btn-primary btn-md focus-visible:outline-2 focus-visible:outline-offset-2 active:scale-95">Kembali ke Beranda</a>
        </div>
    );
}

function RootEntry() {
    const { isAuthenticated } = useAuth();
    return <Navigate to={isAuthenticated ? '/dashboard' : '/login'} replace />;
}

function RoleGuard({ roles, permission, children }: { roles: string[]; permission?: string; children: ReactNode }) {
    const { user } = useAuth();
    if (user?.role && !roles.includes(user.role)) {
        return <Navigate to="/dashboard" replace />;
    }
    if (user?.role === 'admin' && isLimitedAdmin(user)) {
        if (!permission || !hasAdminAccess(user, permission)) {
            return <Navigate to="/dashboard" replace />;
        }
    }
    return <>{children}</>;
}

function PengajuanGuard({ children }: { children: ReactNode }) {
    const { user } = useAuth();
    if (user?.role === 'santri' || canManagePengajuan(user)) {
        return <>{children}</>;
    }
    return <Navigate to="/dashboard" replace />;
}

export function AppRouter() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <Routes>
                    {/* Public routes */}
                    <Route path="/" element={<RootEntry />} />
                    <Route path="/beranda" element={<LandingPage />} />
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/magic-login/:token" element={<MagicLoginPage />} />
                    <Route path="/daftar" element={<RegisterPage />} />
                    <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                    <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
                    <Route path="/ortu" element={<PortalOrtuPage />} />
                    <Route path="/transparansi" element={<Suspense fallback={<KeuanganFallback />}><PortalTransparansiPage /></Suspense>} />

                    {/* Dashboard routes */}
                    <Route path="/dashboard" element={<DashboardLayout />}>
                        <Route index element={<DashboardPage />} />
                        <Route path="santri" element={<RoleGuard roles={['admin', 'guru']}><SantriPage /></RoleGuard>} />
                        <Route path="validasi" element={<RoleGuard roles={['admin']}><ValidasiSantriPage /></RoleGuard>} />
                        <Route path="guru" element={<RoleGuard roles={['admin']}><GuruPage /></RoleGuard>} />
                        <Route path="kitab" element={<RoleGuard roles={['admin', 'guru', 'santri']}><KitabPage /></RoleGuard>} />
                        <Route path="absensi" element={<RoleGuard roles={['admin', 'guru', 'santri']} permission="absensi"><AbsensiPage /></RoleGuard>} />
                        <Route path="absensi-guru" element={<RoleGuard roles={['admin', 'guru']} permission="absensi"><AbsensiGuruPage /></RoleGuard>} />
                        <Route path="jurnal" element={<RoleGuard roles={['admin', 'guru', 'santri']}><JurnalPengajianPage /></RoleGuard>} />
                        <Route path="users" element={<RoleGuard roles={['admin']}><UserManagementPage /></RoleGuard>} />
                        <Route path="landing" element={<RoleGuard roles={['admin']}><LandingContentPage /></RoleGuard>} />

                        {/* New Modules */}
                        <Route path="kelas" element={<RoleGuard roles={['admin', 'guru', 'santri']}><KelasDetailPage /></RoleGuard>} />
                        <Route path="kelas/:id" element={<RoleGuard roles={['admin', 'guru', 'santri']}><KelasDetailPage /></RoleGuard>} />
                        <Route path="sesi" element={<RoleGuard roles={['admin']}><SesiPage /></RoleGuard>} />
                        <Route path="kelas/:id/target-harian" element={<RoleGuard roles={['admin', 'guru', 'santri']}><TargetHarianPage /></RoleGuard>} />
                        <Route path="alumni" element={<RoleGuard roles={['admin']}><AlumniPage /></RoleGuard>} />
                        <Route path="pengajuan" element={<PengajuanGuard><PengajuanPage /></PengajuanGuard>} />
                        <Route path="profile" element={<ProfilePage />} />
                        <Route path="jadwal-mengajar" element={<RoleGuard roles={['admin', 'guru', 'santri']}><JadwalMengajarPage /></RoleGuard>} />
                        <Route path="terobosan" element={<RoleGuard roles={['admin', 'guru', 'santri']} permission="terobosan"><TerobosanPage /></RoleGuard>} />
                        <Route path="perizinan" element={<RoleGuard roles={['admin', 'guru', 'santri']} permission="absensi"><PerizinanPage /></RoleGuard>} />
                        <Route path="penitipan" element={<RoleGuard roles={['admin', 'guru', 'santri']} permission="absensi"><PenitipanBarangPage /></RoleGuard>} />

                        {/* Modul Keuangan (ex Albana CashFlow) */}
                        <Route path="keuangan" element={<KeuanganGuard><KeuanganDashboardPage /></KeuanganGuard>} />
                        <Route path="keuangan/transaksi" element={<KeuanganGuard><KeuanganTransactionsPage /></KeuanganGuard>} />
                        <Route path="keuangan/dompet" element={<KeuanganGuard><KeuanganWalletsPage /></KeuanganGuard>} />
                        <Route path="keuangan/anggaran" element={<KeuanganGuard><KeuanganBudgetsPage /></KeuanganGuard>} />
                        <Route path="keuangan/kategori" element={<KeuanganGuard><KeuanganCategoriesPage /></KeuanganGuard>} />
                        <Route path="keuangan/hpp" element={<KeuanganGuard><KeuanganStudentsPage /></KeuanganGuard>} />
                        <Route path="keuangan/dapur" element={<KeuanganGuard><KeuanganFoodPage /></KeuanganGuard>} />
                        <Route path="keuangan/konsumsi" element={<KeuanganGuard><KeuanganConsumptionsPage /></KeuanganGuard>} />
                        <Route path="keuangan/laporan" element={<KeuanganGuard><KeuanganReportsPage /></KeuanganGuard>} />
                        <Route path="keuangan/grafik" element={<KeuanganGuard><KeuanganChartsPage /></KeuanganGuard>} />
                    </Route>

                    <Route path="/dashboard/keuangan/laporan/cetak" element={<KeuanganGuard><KeuanganReportsPrintPage /></KeuanganGuard>} />

                    <Route path="*" element={<NotFound />} />
                </Routes>
            </AuthProvider>
        </BrowserRouter>
    );
}
