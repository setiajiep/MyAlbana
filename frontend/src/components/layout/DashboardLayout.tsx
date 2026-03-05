import { useState } from 'react';
import { Outlet, Navigate } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { useAuth } from '../../contexts/AuthContext';
import { LoadingSpinner } from '../ui/LoadingSpinner';

export function DashboardLayout() {
    const { isAuthenticated, isLoading } = useAuth();
    const [sidebarOpen, setSidebarOpen] = useState(false);

    if (isLoading) return <LoadingSpinner fullPage message="Memuat Akun..." />;
    if (!isAuthenticated) return <Navigate to="/login" replace />;

    return (
        <div className="dashboard-container">
            <Sidebar open={sidebarOpen} setOpen={setSidebarOpen} />

            <div className="main-content">
                <Topbar onMenuClick={() => setSidebarOpen(true)} />
                <main className="page-container animate-fade-in">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
