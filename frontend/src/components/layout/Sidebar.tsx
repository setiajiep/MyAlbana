import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
    LayoutDashboard, Users, UserCheck, GraduationCap,
    BookOpen, Settings,
    BookText, Landmark, History, FileText,
    ChevronDown, ChevronRight
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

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
    submenu?: NavItem[];
}

const navItems: NavItem[] = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', roles: ['admin', 'guru', 'santri'] },
    { to: '/dashboard/santri', icon: Users, label: 'Santri', roles: ['admin', 'guru'] },
    { to: '/dashboard/validasi', icon: UserCheck, label: 'Validasi Santri', roles: ['admin'] },
    { to: '/dashboard/guru', icon: GraduationCap, label: 'Guru', roles: ['admin'] },
    { to: '/dashboard/kitab', icon: BookOpen, label: 'Kitab', roles: ['admin', 'guru', 'santri'] },
    { to: '/dashboard/kelas', icon: Landmark, label: 'Kelas', roles: ['admin', 'guru', 'santri'] },
    { to: '/dashboard/alumni', icon: History, label: 'Alumni', roles: ['admin'] },
    { to: '/dashboard/pengajuan', icon: FileText, label: 'Pengajuan Kembali', roles: ['admin', 'santri'] },
    { to: '/dashboard/users', icon: Settings, label: 'Manajemen User', roles: ['admin'] },
    { to: '/dashboard/landing', icon: BookText, label: 'Konten Landing', roles: ['admin'] },
];

export const Sidebar: React.FC<SidebarProps> = ({ open, setOpen, collapsed }) => {
    const { user } = useAuth();
    const [expandedMenus, setExpandedMenus] = useState<Set<string>>(new Set());

    const filteredNavItems = navItems.filter(item =>
        user?.role && item.roles.includes(user.role)
    );

    const filterSubmenuItems = (submenu: NavItem[] | undefined) => {
        if (!submenu) return [];
        return submenu.filter(item => user?.role && item.roles.includes(user.role));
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

    return (
        <>
            <aside className={`sidebar ${open ? 'open' : ''} ${collapsed ? 'collapsed' : ''}`}>
                <div className="sidebar-header" style={{ height: '72px', borderBottom: 'none' }}>
                    <div className="sidebar-logo" style={{ gap: '12px' }}>
                        <div style={{ 
                            background: 'var(--primary-glow)', 
                            padding: '8px', 
                            borderRadius: '12px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            boxShadow: '0 4px 12px rgba(22, 163, 74, 0.1)'
                        }}>
                            <img src="/LOGO.png" alt="MyAlbana Logo" style={{ width: '32px', height: '32px', borderRadius: '6px' }} />
                        </div>
                        <span style={{ fontWeight: 800, fontSize: '20px', letterSpacing: '-0.02em', color: 'var(--primary)' }}>MyAlbana</span>
                    </div>
                </div>

                <div className="sidebar-menu-wrapper">
                    <nav className="sidebar-menu">
                        {filteredNavItems.map((item) => {
                            const Icon = item.icon;
                            const hasSubmenu = item.submenu && filterSubmenuItems(item.submenu).length > 0;
                            const isExpanded = isMenuExpanded(item.to);
                            const label = (item.to === '/dashboard/pengajuan' && user?.role === 'santri')
                                ? 'Ajukan Re-Santri'
                                : item.label;

                            if (hasSubmenu) {
                                return (
                                    <div key={item.to} className="menu-group">
                                        <button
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
                                                            end={subItem.to === '/dashboard/kelas'}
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
                    </nav>
                </div>

                <div className="sidebar-footer">
                    <span className="version-badge">v2.0.4</span>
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
                    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                }

                .submenu-container.expanded {
                    max-height: 500px;
                    padding: 4px 0 8px 20px;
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
