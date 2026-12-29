import { lazy, Suspense, type ReactNode } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { isLimitedAdmin } from './utils/permissions';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { LoadingSpinner } from './components/ui/LoadingSpinner';
import { LandingPage } from './pages/public/LandingPage';

// Public pages (lazy loaded)
const LoginPage = lazy(() => import('./pages/public/LoginPage').then(m => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('./pages/public/RegisterPage').then(m => ({ default: m.RegisterPage })));
const ForgotPasswordPage = lazy(() => import('./pages/public/ForgotPasswordPage').then(m => ({ default: m.ForgotPasswordPage })));
const ResetPasswordPage = lazy(() => import('./pages/public/ResetPasswordPage').then(m => ({ default: m.ResetPasswordPage })));
const PortalOrtuPage = lazy(() => import('./pages/public/PortalOrtuPage').then(m => ({ default: m.PortalOrtuPage })));

// Dashboard pages (lazy loaded)
const DashboardPage = lazy(() => import('./pages/dashboard/DashboardPage').then(m => ({ default: m.DashboardPage })));
const SantriPage = lazy(() => import('./pages/dashboard/SantriPage').then(m => ({ default: m.SantriPage })));
const ValidasiSantriPage = lazy(() => import('./pages/dashboard/ValidasiSantriPage').then(m => ({ default: m.ValidasiSantriPage })));
const GuruPage = lazy(() => import('./pages/dashboard/GuruPage').then(m => ({ default: m.GuruPage })));
const KitabPage = lazy(() => import('./pages/dashboard/KitabPage').then(m => ({ default: m.KitabPage })));
const AbsensiPage = lazy(() => import('./pages/dashboard/AbsensiPage').then(m => ({ default: m.AbsensiPage })));
const JurnalPengajianPage = lazy(() => import('./pages/dashboard/JurnalPengajianPage').then(m => ({ default: m.JurnalPengajianPage })));
const UserManagementPage = lazy(() => import('./pages/dashboard/UserManagementPage').then(m => ({ default: m.UserManagementPage })));
const LandingContentPage = lazy(() => import('./pages/dashboard/LandingContentPage').then(m => ({ default: m.LandingContentPage })));

// New Dashboard pages (lazy loaded)
const KelasDetailPage = lazy(() => import('./pages/dashboard/kelas/KelasDetailPage').then(m => ({ default: m.KelasDetailPage })));
const SesiPage = lazy(() => import('./pages/dashboard/sesi/SesiPage').then(m => ({ default: m.SesiPage })));
const TargetHarianPage = lazy(() => import('./pages/dashboard/TargetHarianPage').then(m => ({ default: m.TargetHarianPage })));
const AlumniPage = lazy(() => import('./pages/dashboard/alumni/AlumniPage').then(m => ({ default: m.AlumniPage })));
const PengajuanPage = lazy(() => import('./pages/dashboard/pengajuan/PengajuanPage').then(m => ({ default: m.PengajuanPage })));
const ProfilePage = lazy(() => import('./pages/dashboard/ProfilePage').then(m => ({ default: m.ProfilePage })));
const JadwalMengajarPage = lazy(() => import('./pages/dashboard/JadwalMengajarPage').then(m => ({ default: m.JadwalMengajarPage })));
const TerobosanPage = lazy(() => import('./pages/dashboard/TerobosanPage').then(m => ({ default: m.TerobosanPage })));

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
                    </Route>

                    <Route path="*" element={<NotFound />} />
                </Routes>
                </Suspense>
            </AuthProvider>
        </BrowserRouter>
    );
}
