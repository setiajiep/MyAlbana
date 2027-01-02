import React, { useState, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
    LayoutDashboard, Users, UserCheck, GraduationCap,
    BookOpen, Settings, ClipboardList,
    BookText, Landmark, History, FileText,
    ChevronDown, ChevronRight, X, Calendar, BookMarked, NotebookPen, User, DoorOpen, Smartphone,
    Wallet, ArrowRightLeft, WalletCards, PieChart, Layers3, UtensilsCrossed, FileBarChart2, TrendingUp, LayoutGrid
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { hasAdminAccess, hasKeuanganRead, isLimitedAdmin } from '../../utils/permissions';

interface SidebarProps {
    open: boolean;
    setOpen: (open: boolean) => void;
    collapsed: boolean;
}

interface NavItem {
    to: string;
    icon: React.ComponentType<{ size: number }>;
    label: string;
    roles: string[];
    permission?: string;
    section: 'Utama' | 'Akademik' | 'Keuangan' | 'Administrasi';
    submenu?: NavItem[];
}

const navItems: NavItem[] = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', roles: ['admin', 'guru', 'santri'], section: 'Utama' },
    { to: '/dashboard/profile', icon: User, label: 'Profil', roles: ['admin', 'guru', 'santri'], section: 'Utama' },
    { to: '/dashboard/kelas', icon: Landmark, label: 'Kelas', roles: ['admin', 'guru', 'santri'], section: 'Akademik' },
    { to: '/dashboard/absensi', icon: ClipboardList, label: 'Absensi', roles: ['admin', 'guru', 'santri'], permission: 'absensi', section: 'Akademik' },
    { to: '/dashboard/absensi-guru', icon: UserCheck, label: 'Absensi Guru', roles: ['admin', 'guru'], permission: 'absensi', section: 'Akademik' },
    { to: '/dashboard/jurnal', icon: NotebookPen, label: 'Jurnal Pengajian', roles: ['admin', 'guru', 'santri'], section: 'Akademik' },
    { to: '/dashboard/jadwal-mengajar', icon: Calendar, label: 'Jadwal Mengajar', roles: ['admin', 'guru', 'santri'], section: 'Akademik' },
    { to: '/dashboard/terobosan', icon: BookMarked, label: 'Lembar Terobosan', roles: ['admin', 'guru', 'santri'], permission: 'terobosan', section: 'Akademik' },
    { to: '/dashboard/kitab', icon: BookOpen, label: 'Kitab', roles: ['admin', 'guru', 'santri'], section: 'Akademik' },
    { to: '/dashboard/santri', icon: Users, label: 'Santri', roles: ['admin', 'guru'], section: 'Akademik' },
    { to: '/dashboard/guru', icon: GraduationCap, label: 'Guru', roles: ['admin'], section: 'Akademik' },
    {
        to: '/dashboard/keuangan',
        icon: Wallet,
        label: 'Keuangan',
        roles: ['admin'],
        permission: 'keuangan',
        section: 'Keuangan',
        submenu: [
            { to: '/dashboard/keuangan', icon: LayoutGrid, label: 'Ringkasan', roles: ['admin'], permission: 'keuangan', section: 'Keuangan' },
            { to: '/dashboard/keuangan/transaksi', icon: ArrowRightLeft, label: 'Transaksi', roles: ['admin'], permission: 'keuangan', section: 'Keuangan' },
            { to: '/dashboard/keuangan/dompet', icon: WalletCards, label: 'Dompet & Kas', roles: ['admin'], permission: 'keuangan', section: 'Keuangan' },
            { to: '/dashboard/keuangan/anggaran', icon: PieChart, label: 'Anggaran (RAB)', roles: ['admin'], permission: 'keuangan', section: 'Keuangan' },
            { to: '/dashboard/keuangan/kategori', icon: Layers3, label: 'Kategori Akun', roles: ['admin'], permission: 'keuangan', section: 'Keuangan' },
            { to: '/dashboard/keuangan/hpp', icon: GraduationCap, label: 'HPP & Log Santri', roles: ['admin'], permission: 'keuangan', section: 'Keuangan' },
            { to: '/dashboard/keuangan/dapur', icon: UtensilsCrossed, label: 'Bahan Dapur', roles: ['admin'], permission: 'keuangan', section: 'Keuangan' },
            { to: '/dashboard/keuangan/konsumsi', icon: ClipboardList, label: 'Konsumsi', roles: ['admin'], permission: 'keuangan', section: 'Keuangan' },
            { to: '/dashboard/keuangan/laporan', icon: FileBarChart2, label: 'Laporan Keuangan', roles: ['admin'], permission: 'keuangan', section: 'Keuangan' },
            { to: '/dashboard/keuangan/grafik', icon: TrendingUp, label: 'Analitik & Grafik', roles: ['admin'], permission: 'keuangan', section: 'Keuangan' },
        ],
    },
    { to: '/dashboard/validasi', icon: UserCheck, label: 'Validasi Santri', roles: ['admin'], section: 'Administrasi' },
    { to: '/dashboard/perizinan', icon: DoorOpen, label: 'Izin Keluar & Sambang', roles: ['admin', 'guru', 'santri'], permission: 'absensi', section: 'Administrasi' },
    { to: '/dashboard/penitipan', icon: Smartphone, label: 'Penitipan Barang', roles: ['admin', 'guru', 'santri'], permission: 'absensi', section: 'Administrasi' },
    { to: '/dashboard/alumni', icon: History, label: 'Alumni', roles: ['admin'], section: 'Administrasi' },
    { to: '/dashboard/pengajuan', icon: FileText, label: 'Pengajuan Kembali', roles: ['admin', 'santri'], permission: 'pengajuan', section: 'Administrasi' },
    { to: '/dashboard/sesi', icon: Calendar, label: 'Jam / Sesi', roles: ['admin'], section: 'Administrasi' },
    { to: '/dashboard/users', icon: Settings, label: 'Manajemen User', roles: ['admin'], section: 'Administrasi' },
    { to: '/dashboard/landing', icon: BookText, label: 'Konten Landing', roles: ['admin'], section: 'Administrasi' },
];

const SECTIONS: Array<NavItem['section']> = ['Utama', 'Akademik', 'Keuangan', 'Administrasi'];

export const Sidebar: React.FC<SidebarProps> = ({ open, setOpen, collapsed }) => {
    const { user } = useAuth();
    const { pathname } = useLocation();
    const [expandedMenus, setExpandedMenus] = useState<Set<string>>(() => {
        const initial = new Set<string>();
        if (typeof window !== 'undefined' && window.location.pathname.startsWith('/dashboard/keuangan')) {
            initial.add('/dashboard/keuangan');
        }
        return initial;
    });

    useEffect(() => {
        if (pathname.startsWith('/dashboard/keuangan')) {
            setExpandedMenus(prev => (prev.has('/dashboard/keuangan') ? prev : new Set(prev).add('/dashboard/keuangan')));
        }
    }, [pathname]);

    const canSeeItem = (item: NavItem) => {
        if (!user?.role || !item.roles.includes(user.role)) return false;
        if (item.permission === 'keuangan') {
            return hasKeuanganRead(user);
        }
        if (user.role === 'admin' && isLimitedAdmin(user)) {
            if (item.to === '/dashboard' || item.to === '/dashboard/profile') {
                return true;
            }
            return hasAdminAccess(user, item.permission);
        }
        return true;
    };

    const filteredNavItems = navItems.filter(canSeeItem);

    const filterSubmenuItems = (submenu: NavItem[] | undefined) => {
        if (!submenu) return [];
        return submenu.filter(canSeeItem);
    };

    const toggleMenu = (to: string) => {
        setExpandedMenus(prev => {
            const next = new Set(prev);
            if (next.has(to)) {
                next.delete(to);
            } else {
                next.add(to);
            }
            return next;
        });
    };

    const isMenuExpanded = (to: string) => expandedMenus.has(to);

    const handleNavClick = (hasSubmenu: boolean) => {
        if (!hasSubmenu && window.innerWidth <= 1024) {
            setOpen(false);
        }
    };

    const userInitials = (user?.name || user?.email || 'MA')
        .split(' ')
        .slice(0, 2)
        .map((part: string) => part[0]?.toUpperCase() || '')
        .join('');

    return (
        <>
            <aside className={`sidebar ${open ? 'open' : ''} ${collapsed ? 'collapsed' : ''}`}>
                <div className="sidebar-header">
                    <div className="sidebar-logo">
                        <div className="sidebar-logo-mark">
                            <img src="/LOGO.png" alt="MyAlbana Logo" />
                        </div>
                        <div className="sidebar-brand-text">
                            <span className="sidebar-brand-name">MyAlbana</span>
                            <span className="sidebar-brand-sub">Burhan Albana</span>
                        </div>
                    </div>
                    <button
                        type="button"
                        className="sidebar-close-btn"
                        aria-label="Tutup Menu"
                        onClick={() => setOpen(false)}
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="sidebar-menu-wrapper">
                    <nav className="sidebar-menu">
                        {SECTIONS.map((section) => {
                            const sectionItems = filteredNavItems.filter(item => item.section === section);
                            if (sectionItems.length === 0) return null;

                            return (
                                <div key={section} className="sidebar-section">
                                    <div className="sidebar-section-label">{section}</div>
                                    {sectionItems.map((item) => {
                                        const Icon = item.icon;
                                        const hasSubmenu = item.submenu && filterSubmenuItems(item.submenu).length > 0;
                                        const isExpanded = isMenuExpanded(item.to);
                                        const label = (item.to === '/dashboard/pengajuan' && user?.role === 'santri')
                                            ? 'Ajukan Re-Santri'
                                            : (item.to === '/dashboard/absensi' && user?.role === 'santri')
                                                ? 'Kehadiran Saya'
                                                : item.label;

                                        if (hasSubmenu) {
                                            return (
                                                <div key={item.to} className="menu-group">
                                                    <button
                                                        type="button"
                                                        title={collapsed ? label : undefined}
                                                        className={`sidebar-item menu-toggle ${isExpanded ? 'expanded' : ''}`}
                                                        onClick={() => toggleMenu(item.to)}
                                                    >
                                                        <div className="item-left">
                                                            <div className="item-icon">
                                                                <Icon size={20} />
                                                            </div>
                                                            <span className="item-label">{label}</span>
                                                        </div>
                                                        <div className="item-chevron">
                                                            {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                                                        </div>
                                                    </button>

                                                    {isExpanded && (
                                                        <div className="submenu-container expanded">
                                                            {filterSubmenuItems(item.submenu).map((subItem) => {
                                                                const SubIcon = subItem.icon;
                                                                return (
                                                                    <NavLink
                                                                        key={subItem.to}
                                                                        to={subItem.to}
                                                                        end={subItem.to === '/dashboard/kelas' || subItem.to === '/dashboard/keuangan'}
                                                                        className={({ isActive }) => `submenu-item ${isActive ? 'active' : ''}`}
                                                                        onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            handleNavClick(false);
                                                                        }}
                                                                    >
                                                                        <div className="submenu-icon">
                                                                            <SubIcon size={18} />
                                                                        </div>
                                                                        <span className="submenu-label">{subItem.label}</span>
                                                                    </NavLink>
                                                                );
                                                            })}
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        }

                                        return (
                                            <NavLink
                                                key={item.to}
                                                to={item.to}
                                                title={collapsed ? label : undefined}
                                                end={item.to === '/dashboard'}
                                                className={({ isActive }) => `sidebar-item ${isActive ? 'active' : ''}`}
                                                onClick={() => handleNavClick(false)}
                                            >
                                                <div className="item-left">
                                                    <div className="item-icon">
                                                        <Icon size={20} />
                                                    </div>
                                                    <span className="item-label">{label}</span>
                                                </div>
                                            </NavLink>
                                        );
                                    })}
                                </div>
                            );
                        })}
                    </nav>
                </div>

                <div className="sidebar-footer">
                    <NavLink
                        to="/dashboard/profile"
                        className="sidebar-user-card"
                        title={collapsed ? (user?.name || user?.email || 'Profil') : undefined}
                        onClick={() => handleNavClick(false)}
                    >
                        <div className="sidebar-user-avatar">{userInitials}</div>
                        <div className="sidebar-user-info">
                            <span className="sidebar-user-name">{user?.name || user?.email || 'Pengguna'}</span>
                            <span className="sidebar-user-role">{user?.role || 'santri'} · v2.0.5</span>
                        </div>
                    </NavLink>
                </div>
            </aside>

            <style>{`
                @media (max-width: 1024px) {
                    .sidebar.collapsed { width: var(--sidebar-width) !important; }
                    .sidebar.collapsed .item-label {
                        opacity: 1 !important;
                        visibility: visible !important;
                    }
                }

                .item-left {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    flex: 1;
                    min-width: 0;
                }

                .item-chevron {
                    display: flex;
                    align-items: center;
                    transition: transform 0.2s ease;
                    color: var(--text-muted);
                }

                .sidebar-item.expanded .item-chevron {
                    transform: rotate(90deg);
                }

                .submenu-container {
                    max-height: 0;
                    overflow: hidden;
                    padding: 0 0 0 20px;
                    margin: 0 8px;
                    transition: max-height 0.25s ease, padding 0.25s ease;
                }

                .submenu-container.expanded {
                    max-height: 500px;
                    padding: 4px 0 8px 20px;
                }

                .sidebar-item:focus-visible,
                .submenu-item:focus-visible,
                .sidebar-close-btn:focus-visible,
                .sidebar-user-card:focus-visible {
                    outline: 2px solid var(--primary);
                    outline-offset: 2px;
                }

                .submenu-item {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    padding: 9px 12px;
                    border-radius: 10px;
                    color: var(--text-secondary);
                    font-weight: 500;
                    font-size: 13px;
                    transition: var(--transition);
                    margin-bottom: 2px;
                }

                .submenu-item:hover {
                    background: var(--surface-hover);
                    color: var(--text-primary);
                }

                .submenu-item.active {
                    background: var(--primary-glow);
                    color: var(--primary);
                    font-weight: 600;
                }

                .submenu-icon {
                    flex-shrink: 0;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    width: 32px;
                    height: 32px;
                    border-radius: 8px;
                    background: var(--surface-hover);
                    color: var(--text-muted);
                    transition: var(--transition);
                }

                .submenu-item:hover .submenu-icon {
                    background: var(--primary-glow);
                    color: var(--primary);
                }

                .submenu-item.active .submenu-icon {
                    background: var(--primary-glow);
                    color: var(--primary);
                }
            `}</style>
        </>
    );
};
