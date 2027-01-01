import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Landmark, Calendar, BookMarked, ClipboardList, Wallet } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { hasAdminAccess, hasKeuanganRead, isLimitedAdmin } from '../../utils/permissions';

export const BottomNav: React.FC = () => {
    const { user } = useAuth();

    const navItems = isLimitedAdmin(user)
        ? [
            { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
            ...(hasAdminAccess(user, 'absensi') ? [{ to: '/dashboard/absensi', icon: ClipboardList, label: 'Absensi' }] : []),
            ...(hasAdminAccess(user, 'terobosan') ? [{ to: '/dashboard/terobosan', icon: BookMarked, label: 'Terobosan' }] : []),
            ...(hasKeuanganRead(user) ? [{ to: '/dashboard/keuangan', icon: Wallet, label: 'Keuangan' }] : []),
        ]
        : [
            { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
            { to: '/dashboard/kelas', icon: Landmark, label: 'Kelas' },
            { to: '/dashboard/jadwal-mengajar', icon: Calendar, label: 'Jadwal' },
            { to: '/dashboard/terobosan', icon: BookMarked, label: 'Terobosan' },
        ];

    return (
        <nav className="bottom-nav">
            {navItems.map((item) => {
                const Icon = item.icon;
                return (
                    <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.to === '/dashboard'}
                        className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}
                    >
                        <Icon size={22} strokeWidth={2} />
                        <span>{item.label}</span>
                    </NavLink>
                );
            })}
        </nav>
    );
};
