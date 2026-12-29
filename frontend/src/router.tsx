import { lazy, Suspense, type ComponentType, type ReactNode } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { isLimitedAdmin } from './utils/permissions';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { LoadingSpinner } from './components/ui/LoadingSpinner';
import { LandingPage } from './pages/public/LandingPage';

function lazyWithRetry<T>(
    factory: () => Promise<T>,
    pick: (m: T) => ComponentType
) {
    return lazy(async () => {
        const key = 'myalbana_chunk_reloaded';
        try {
            const mod = await factory();
            if (!mod) throw new Error('Empty module');
            const comp = pick(mod);
            if (!comp) throw new Error('Missing component export');
            sessionStorage.removeItem(key);
            return { default: comp };
        } catch (err) {
            if (!sessionStorage.getItem(key)) {
                sessionStorage.setItem(key, '1');
                const url = new URL(window.location.href);
                url.searchParams.set('_r', String(Date.now()));
                window.location.replace(url.toString());
                return new Promise<{ default: ComponentType }>(() => {});
            }
            sessionStorage.removeItem(key);
            throw err;
        }
    });
}

// Public pages (lazy loaded)
const LoginPage = lazyWithRetry(() => import('./pages/public/LoginPage'), m => m.LoginPage);
const RegisterPage = lazyWithRetry(() => import('./pages/public/RegisterPage'), m => m.RegisterPage);
const ForgotPasswordPage = lazyWithRetry(() => import('./pages/public/ForgotPasswordPage'), m => m.ForgotPasswordPage);
const ResetPasswordPage = lazyWithRetry(() => import('./pages/public/ResetPasswordPage'), m => m.ResetPasswordPage);
const PortalOrtuPage = lazyWithRetry(() => import('./pages/public/PortalOrtuPage'), m => m.PortalOrtuPage);

// Dashboard pages (lazy loaded)
const DashboardPage = lazyWithRetry(() => import('./pages/dashboard/DashboardPage'), m => m.DashboardPage);
const SantriPage = lazyWithRetry(() => import('./pages/dashboard/SantriPage'), m => m.SantriPage);
const ValidasiSantriPage = lazyWithRetry(() => import('./pages/dashboard/ValidasiSantriPage'), m => m.ValidasiSantriPage);
const GuruPage = lazyWithRetry(() => import('./pages/dashboard/GuruPage'), m => m.GuruPage);
const KitabPage = lazyWithRetry(() => import('./pages/dashboard/KitabPage'), m => m.KitabPage);
const AbsensiPage = lazyWithRetry(() => import('./pages/dashboard/AbsensiPage'), m => m.AbsensiPage);
const JurnalPengajianPage = lazyWithRetry(() => import('./pages/dashboard/JurnalPengajianPage'), m => m.JurnalPengajianPage);
const UserManagementPage = lazyWithRetry(() => import('./pages/dashboard/UserManagementPage'), m => m.UserManagementPage);
const LandingContentPage = lazyWithRetry(() => import('./pages/dashboard/LandingContentPage'), m => m.LandingContentPage);

// New Dashboard pages (lazy loaded)
const KelasDetailPage = lazyWithRetry(() => import('./pages/dashboard/kelas/KelasDetailPage'), m => m.KelasDetailPage);
const SesiPage = lazyWithRetry(() => import('./pages/dashboard/sesi/SesiPage'), m => m.SesiPage);
const TargetHarianPage = lazyWithRetry(() => import('./pages/dashboard/TargetHarianPage'), m => m.TargetHarianPage);
const AlumniPage = lazyWithRetry(() => import('./pages/dashboard/alumni/AlumniPage'), m => m.AlumniPage);
const PengajuanPage = lazyWithRetry(() => import('./pages/dashboard/pengajuan/PengajuanPage'), m => m.PengajuanPage);
const ProfilePage = lazyWithRetry(() => import('./pages/dashboard/ProfilePage'), m => m.ProfilePage);
const JadwalMengajarPage = lazyWithRetry(() => import('./pages/dashboard/JadwalMengajarPage'), m => m.JadwalMengajarPage);
const TerobosanPage = lazyWithRetry(() => import('./pages/dashboard/TerobosanPage'), m => m.TerobosanPage);
const PerizinanPage = lazyWithRetry(() => import('./pages/dashboard/PerizinanPage'), m => m.PerizinanPage);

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

function RoleGuard({ roles, children }: { roles: string[]; children: ReactNode }) {
    const { user } = useAuth();
    if (user?.role && !roles.includes(user.role)) {
        return <Navigate to="/dashboard" replace />;
    }
    if (user?.role === 'admin' && isLimitedAdmin(user) && roles.length === 1 && roles[0] === 'admin') {
        return <Navigate to="/dashboard" replace />;
    }
    return <>{children}</>;
}

export function AppRouter() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <Suspense fallback={<LoadingSpinner fullPage message="Memuat halaman MyAlbana..." />}>
                    <Routes>
                    {/* Public routes */}
                    <Route path="/" element={<LandingPage />} />
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/daftar" element={<RegisterPage />} />
                    <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                    <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
                    <Route path="/ortu" element={<PortalOrtuPage />} />

                    {/* Dashboard routes */}
                    <Route path="/dashboard" element={<DashboardLayout />}>
                        <Route index element={<DashboardPage />} />
                        <Route path="santri" element={<RoleGuard roles={['admin', 'guru']}><SantriPage /></RoleGuard>} />
                        <Route path="validasi" element={<RoleGuard roles={['admin']}><ValidasiSantriPage /></RoleGuard>} />
                        <Route path="guru" element={<RoleGuard roles={['admin']}><GuruPage /></RoleGuard>} />
                        <Route path="kitab" element={<KitabPage />} />
                        <Route path="absensi" element={<AbsensiPage />} />
                        <Route path="jurnal" element={<RoleGuard roles={['admin', 'guru']}><JurnalPengajianPage /></RoleGuard>} />
                        <Route path="users" element={<RoleGuard roles={['admin']}><UserManagementPage /></RoleGuard>} />
                        <Route path="landing" element={<RoleGuard roles={['admin']}><LandingContentPage /></RoleGuard>} />

                        {/* New Modules */}
                        <Route path="kelas" element={<KelasDetailPage />} />
                        <Route path="kelas/:id" element={<KelasDetailPage />} />
                        <Route path="sesi" element={<RoleGuard roles={['admin']}><SesiPage /></RoleGuard>} />
                        <Route path="kelas/:id/target-harian" element={<TargetHarianPage />} />
                        <Route path="alumni" element={<RoleGuard roles={['admin']}><AlumniPage /></RoleGuard>} />
                        <Route path="pengajuan" element={<PengajuanPage />} />
                        <Route path="profile" element={<ProfilePage />} />
                        <Route path="jadwal-mengajar" element={<JadwalMengajarPage />} />
                        <Route path="terobosan" element={<TerobosanPage />} />
                        <Route path="perizinan" element={<PerizinanPage />} />
                    </Route>

                    <Route path="*" element={<NotFound />} />
                </Routes>
                </Suspense>
            </AuthProvider>
        </BrowserRouter>
    );
}
