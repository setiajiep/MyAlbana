import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Landmark, Calendar, BookMarked } from 'lucide-react';

export const BottomNav: React.FC = () => {
    const navItems = [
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
