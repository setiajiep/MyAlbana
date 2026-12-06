import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { LayoutDashboard, Landmark, Calendar, BookMarked } from 'lucide-react';

export const BottomNav: React.FC = () => {
    const location = useLocation();
    const searchParams = new URLSearchParams(location.search);
    const activeTab = searchParams.get('tab');

    const navItems = [
        { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', match: () => location.pathname === '/dashboard' },
        { to: '/dashboard/kelas', icon: Landmark, label: 'Kelas', match: () => location.pathname.startsWith('/dashboard/kelas') && activeTab !== 'jadwal_mengajar' && activeTab !== 'terobosan' },
        { to: '/dashboard/kelas/1?tab=jadwal_mengajar', icon: Calendar, label: 'Jadwal', match: () => location.pathname.startsWith('/dashboard/kelas') && activeTab === 'jadwal_mengajar' },
        { to: '/dashboard/kelas/1?tab=terobosan', icon: BookMarked, label: 'Terobosan', match: () => location.pathname.startsWith('/dashboard/kelas') && activeTab === 'terobosan' },
    ];

    return (
        <nav className="bottom-nav">
            {navItems.map((item) => {
                const Icon = item.icon;
                const active = item.match();
                return (
                    <NavLink
                        key={item.to}
                        to={item.to}
                        className={() => `bottom-nav-item ${active ? 'active' : ''}`}
                    >
                        <Icon size={22} strokeWidth={2} />
                        <span>{item.label}</span>
                    </NavLink>
                );
            })}
        </nav>
    );
};
