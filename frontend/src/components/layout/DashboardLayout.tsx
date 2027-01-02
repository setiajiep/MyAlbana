import { useState } from 'react';
import { Outlet, Navigate } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { BottomNav } from './BottomNav';
import { PreviewBanner } from './PreviewBanner';
import { GlobalRfidListener } from '../absensi/GlobalRfidListener';
import { useAuth } from '../../contexts/AuthContext';
import { LoadingSpinner } from '../ui/LoadingSpinner';

export function DashboardLayout() {
    const { isAuthenticated, isLoading } = useAuth();
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

    if (isLoading) return <LoadingSpinner fullPage message="Memuat Akun..." />;
    if (!isAuthenticated) return <Navigate to="/login" replace />;

    return (
        <div className="dashboard-container">
            {sidebarOpen && (
                <div
                    className="sidebar-overlay"
                    onClick={() => setSidebarOpen(false)}
                />
            )}
            <Sidebar
                open={sidebarOpen}
                setOpen={setSidebarOpen}
                collapsed={sidebarCollapsed}
            />

            <div className="main-content">
                <Topbar
                    onMenuClick={() => setSidebarOpen(true)}
                    onCollapseToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
                />
                <PreviewBanner />
                <GlobalRfidListener />
                <main className="page-container animate-fade-in">
                    <Outlet />
                </main>
                <BottomNav />
            </div>
        </div>
    );
}
