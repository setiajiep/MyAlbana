import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { DashboardLayout } from './components/layout/DashboardLayout';

// Public pages
import { LandingPage } from './pages/public/LandingPage';
import { LoginPage } from './pages/public/LoginPage';
import { RegisterPage } from './pages/public/RegisterPage';
import { ForgotPasswordPage } from './pages/public/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/public/ResetPasswordPage';

// Dashboard pages
import { DashboardPage } from './pages/dashboard/DashboardPage';
import { SantriPage } from './pages/dashboard/SantriPage';
import { ValidasiSantriPage } from './pages/dashboard/ValidasiSantriPage';
import { GuruPage } from './pages/dashboard/GuruPage';
import { KitabPage } from './pages/dashboard/KitabPage';
import { AbsensiPage } from './pages/dashboard/AbsensiPage';
import { JurnalPengajianPage } from './pages/dashboard/JurnalPengajianPage';
import { UserManagementPage } from './pages/dashboard/UserManagementPage';
import { LandingContentPage } from './pages/dashboard/LandingContentPage';

// New Dashboard pages
import { KelasListPage } from './pages/dashboard/kelas/KelasListPage';
import { KelasDetailPage } from './pages/dashboard/kelas/KelasDetailPage';
import { SesiPage } from './pages/dashboard/sesi/SesiPage';
import { TargetHarianPage } from './pages/dashboard/TargetHarianPage';
import { AlumniPage } from './pages/dashboard/alumni/AlumniPage';
import { PengajuanPage } from './pages/dashboard/pengajuan/PengajuanPage';
import { ProfilePage } from './pages/dashboard/ProfilePage';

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
            <a href="/" className="btn btn-primary btn-md">Kembali ke Beranda</a>
        </div>
    );
}

export function AppRouter() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <Routes>
                    {/* Public routes */}
                    <Route path="/" element={<LandingPage />} />
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/daftar" element={<RegisterPage />} />
                    <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                    <Route path="/reset-password/:token" element={<ResetPasswordPage />} />

                    {/* Dashboard routes */}
                    <Route path="/dashboard" element={<DashboardLayout />}>
                        <Route index element={<DashboardPage />} />
                        <Route path="santri" element={<SantriPage />} />
                        <Route path="validasi" element={<ValidasiSantriPage />} />
                        <Route path="guru" element={<GuruPage />} />
                        <Route path="kitab" element={<KitabPage />} />
                        <Route path="absensi" element={<AbsensiPage />} />
                        <Route path="jurnal" element={<JurnalPengajianPage />} />
                        <Route path="users" element={<UserManagementPage />} />
                        <Route path="landing" element={<LandingContentPage />} />

                        {/* New Modules */}
                        <Route path="kelas" element={<KelasListPage />} />
                        <Route path="kelas/:id" element={<KelasDetailPage />} />
                        <Route path="sesi" element={<SesiPage />} />
                        <Route path="kelas/:id/target-harian" element={<TargetHarianPage />} />
                        <Route path="alumni" element={<AlumniPage />} />
                        <Route path="pengajuan" element={<PengajuanPage />} />
                        <Route path="profile" element={<ProfilePage />} />
                    </Route>

                    <Route path="*" element={<NotFound />} />
                </Routes>
            </AuthProvider>
        </BrowserRouter>
    );
}
