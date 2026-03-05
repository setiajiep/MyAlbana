import React from 'react';
import { NavLink } from 'react-router-dom';
import {
    LayoutDashboard, Users, UserCheck, GraduationCap,
    BookOpen, ClipboardList, BookMarked, Settings,
    BookText, X, Landmark, Clock, History, FileText
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

interface SidebarProps {
    open: boolean;
    setOpen: (open: boolean) => void;
    collapsed: boolean;
}

const navItems = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', roles: ['admin', 'guru', 'santri'] },
    { to: '/dashboard/santri', icon: Users, label: 'Santri', roles: ['admin', 'guru'] },
    { to: '/dashboard/validasi', icon: UserCheck, label: 'Validasi Santri', roles: ['admin'] },
    { to: '/dashboard/guru', icon: GraduationCap, label: 'Guru', roles: ['admin'] },
    { to: '/dashboard/kitab', icon: BookOpen, label: 'Kitab', roles: ['admin', 'guru', 'santri'] },
    { to: '/dashboard/kelas', icon: Landmark, label: 'Kelas', roles: ['admin'] },
    { to: '/dashboard/sesi', icon: Clock, label: 'Sesi', roles: ['admin'] },
    { to: '/dashboard/absensi', icon: ClipboardList, label: 'Absensi', roles: ['admin', 'guru', 'santri'] },
    { to: '/dashboard/jurnal', icon: BookMarked, label: 'Jurnal Pengajian', roles: ['admin', 'guru', 'santri'] },
    { to: '/dashboard/alumni', icon: History, label: 'Alumni', roles: ['admin'] },
    { to: '/dashboard/pengajuan', icon: FileText, label: 'Pengajuan Kembali', roles: ['admin', 'santri'] },
    { to: '/dashboard/users', icon: Settings, label: 'Manajemen User', roles: ['admin'] },
    { to: '/dashboard/landing', icon: BookText, label: 'Konten Landing', roles: ['admin'] },
];

export const Sidebar: React.FC<SidebarProps> = ({ open, setOpen, collapsed }) => {
    const { user } = useAuth();

    const filteredNavItems = navItems.filter(item =>
        user?.role && item.roles.includes(user.role)
    );

    return (
        <aside className={`sidebar ${open ? 'open' : ''} ${collapsed ? 'collapsed' : ''}`}>
            <div className="sidebar-header">
                <div className="sidebar-logo">
                    <img
                        src="/LOGO.png"
                        alt="MyAlbana Logo"
                        style={{ width: '32px', height: '32px', borderRadius: '8px', objectFit: 'contain' }}
                    />
                    <span>MyAlbana</span>
                </div>
                <button
                    onClick={() => setOpen(false)}
                    className="btn-ghost"
                    style={{ padding: '8px', display: 'none' }}
                    id="sidebar-close"
                >
                    <X size={20} />
                </button>
            </div>

            <div className="sidebar-menu-wrapper">
                <nav className="sidebar-menu">
                    {filteredNavItems.map((item) => {
                        const Icon = item.icon;
                        const label = (item.to === '/dashboard/pengajuan' && user?.role === 'santri')
                            ? 'Ajukan Re-Santri'
                            : item.label;

                        return (
                            <NavLink
                                key={item.to}
                                title={collapsed ? label : ''}
                                to={item.to}
                                end={item.to === '/dashboard'}
                                className={({ isActive }) => `sidebar-item ${isActive ? 'active' : ''}`}
                                onClick={() => {
                                    if (window.innerWidth <= 1024) setOpen(false);
                                }}
                            >
                                <div className="item-icon">
                                    <Icon size={20} />
                                </div>
                                <span>{label}</span>
                            </NavLink>
                        );
                    })}
                </nav>
            </div>

            <div className="sidebar-footer">
                <div style={{ padding: collapsed ? '0' : '0 12px', display: 'flex', justifyContent: collapsed ? 'center' : 'flex-start' }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>
                        {collapsed ? 'v2.0' : 'MyAlbana v2.0.4'}
                    </div>
                </div>
            </div>

            <style>{`
        @media (max-width: 1024px) {
          #sidebar-close { display: block !important; }
          .sidebar.collapsed { width: var(--sidebar-width) !important; }
          .sidebar.collapsed .sidebar-logo span,
          .sidebar.collapsed .sidebar-item span { opacity: 1 !important; pointer-events: auto !important; }
        }
      `}</style>
        </aside>
    );
};
