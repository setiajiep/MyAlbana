import React from 'react';
import { NavLink } from 'react-router-dom';
import {
    LayoutDashboard, Users, UserCheck, GraduationCap,
    BookOpen, ClipboardList, BookMarked, Settings,
    BookText, X
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

interface SidebarProps {
    open: boolean;
    setOpen: (open: boolean) => void;
}

const navItems = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', roles: ['admin', 'guru', 'santri'] },
    { to: '/dashboard/santri', icon: Users, label: 'Daftar Santri', roles: ['admin', 'guru'] },
    { to: '/dashboard/validasi', icon: UserCheck, label: 'Validasi Santri', roles: ['admin'] },
    { to: '/dashboard/guru', icon: GraduationCap, label: 'Daftar Guru', roles: ['admin'] },
    { to: '/dashboard/kitab', icon: BookOpen, label: 'Manajemen Kitab', roles: ['admin', 'guru', 'santri'] },
    { to: '/dashboard/absensi', icon: ClipboardList, label: 'Absensi', roles: ['admin', 'guru', 'santri'] },
    { to: '/dashboard/jurnal', icon: BookMarked, label: 'Jurnal Pengajian', roles: ['admin', 'guru', 'santri'] },
    { to: '/dashboard/users', icon: Settings, label: 'Manajemen User', roles: ['admin'] },
    { to: '/dashboard/landing', icon: BookText, label: 'Konten Landing', roles: ['admin'] },
];

export const Sidebar: React.FC<SidebarProps> = ({ open, setOpen }) => {
    const { user } = useAuth();

    const filteredNavItems = navItems.filter(item =>
        user?.role && item.roles.includes(user.role)
    );

    return (
        <aside className={`sidebar ${open ? 'open' : ''}`}>
            <div className="sidebar-logo">
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1 }}>
                    <div style={{
                        width: '32px',
                        height: '32px',
                        background: 'var(--primary)',
                        borderRadius: '8px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'white',
                        fontSize: '18px'
                    }}>
                        A
                    </div>
                    MyAlbana
                </div>
                <button
                    onClick={() => setOpen(false)}
                    className="btn-ghost"
                    style={{ padding: '4px', display: 'none' }}
                    id="sidebar-close"
                >
                    <X size={20} />
                </button>
            </div>

            <nav className="sidebar-menu">
                {filteredNavItems.map((item) => {
                    const Icon = item.icon;
                    return (
                        <NavLink
                            key={item.to}
                            to={item.to}
                            end={item.to === '/dashboard'}
                            className={({ isActive }) => `sidebar-item ${isActive ? 'active' : ''}`}
                            onClick={() => {
                                if (window.innerWidth <= 1024) setOpen(false);
                            }}
                        >
                            <Icon size={18} />
                            <span>{item.label}</span>
                        </NavLink>
                    );
                })}
            </nav>

            <div style={{ marginTop: 'auto', padding: '12px' }}>
                <div style={{
                    background: 'var(--border-light)',
                    padding: '12px',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '12px',
                    color: 'var(--text-secondary)'
                }}>
                    <p style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: '4px' }}>Pro v2.0</p>
                    <p>System Information Management for Modern Islamic Ecosystem.</p>
                </div>
            </div>

            <style>{`
        @media (max-width: 1024px) {
          #sidebar-close { display: block !important; }
        }
      `}</style>
        </aside>
    );
};
