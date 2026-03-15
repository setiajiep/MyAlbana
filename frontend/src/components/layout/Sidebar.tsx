import React, { useState, useRef, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import {
    LayoutDashboard, Users, UserCheck, GraduationCap,
    BookOpen, Settings,
    BookText, X, Landmark, History, FileText,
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
    const [hoveredMenu, setHoveredMenu] = useState<string | null>(null);
    const menuRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});

    const filteredNavItems = navItems.filter(item =>
        user?.role && item.roles.includes(user.role)
    );

    // Filter submenu items based on role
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

    // Close sidebar on mobile when clicking a link without submenu
    const handleNavClick = (hasSubmenu: boolean) => {
        if (!hasSubmenu && window.innerWidth <= 1024) {
            setOpen(false);
        }
    };

    // Handle click outside to close floating menu
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (collapsed && hoveredMenu) {
                const target = event.target as Node;
                let isOutside = true;
                Object.values(menuRefs.current).forEach(ref => {
                    if (ref && ref.contains(target)) {
                        isOutside = false;
                    }
                });
                if (isOutside) {
                    setHoveredMenu(null);
                }
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [collapsed, hoveredMenu]);

    return (
        <>
            <aside className={`sidebar ${open ? 'open' : ''} ${collapsed ? 'collapsed' : ''}`}>
                <div className="sidebar-header">
                    <div className="sidebar-logo">
                        <div className="logo-wrapper">
                            <img
                                src="/LOGO.png"
                                alt="MyAlbana Logo"
                                className="logo-image"
                            />
                            <div className="logo-glow" />
                        </div>
                        <span className="logo-text">MyAlbana</span>
                    </div>
                    <button
                        onClick={() => setOpen(false)}
                        className="btn-close"
                        id="sidebar-close"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="sidebar-menu-wrapper">
                    <nav className="sidebar-menu">
                        {filteredNavItems.map((item) => {
                            const Icon = item.icon;
                            const hasSubmenu = item.submenu && filterSubmenuItems(item.submenu).length > 0;
                            const isExpanded = isMenuExpanded(item.to);
                            const isHovered = hoveredMenu === item.to;
                            const label = (item.to === '/dashboard/pengajuan' && user?.role === 'santri')
                                ? 'Ajukan Re-Santri'
                                : item.label;

                            if (hasSubmenu) {
                                return (
                                    <div
                                        key={item.to}
                                        className="menu-group"
                                        ref={el => { menuRefs.current[item.to] = el; }}
                                        onMouseEnter={() => collapsed && setHoveredMenu(item.to)}
                                        onMouseLeave={() => collapsed && setHoveredMenu(null)}
                                    >
                                        <button
                                            className={`sidebar-item menu-toggle ${isExpanded ? 'expanded' : ''}`}
                                            onClick={() => toggleMenu(item.to)}
                                            title={collapsed ? label : ''}
                                        >
                                            <div className="item-left">
                                                <div className="item-icon">
                                                    <Icon size={20} />
                                                </div>
                                                <span className="item-label">{label}</span>
                                            </div>
                                            <div className="item-chevron">
                                                {isExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                                            </div>
                                        </button>

                                        {/* Submenu - Inline when expanded */}
                                        <div className={`submenu-container ${isExpanded ? 'expanded' : ''}`}>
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
                                                        <div className="submenu-indicator" />
                                                    </NavLink>
                                                );
                                            })}
                                        </div>

                                        {/* Floating Menu for Collapsed State */}
                                        {collapsed && (
                                            <div className={`floating-menu ${isHovered ? 'visible' : ''}`}>
                                                <div className="floating-menu-header">
                                                    <Icon size={18} />
                                                    <span>{label}</span>
                                                </div>
                                                <div className="floating-menu-divider" />
                                                {filterSubmenuItems(item.submenu).map((subItem) => {
                                                    const SubIcon = subItem.icon;
                                                    return (
                                                        <NavLink
                                                            key={subItem.to}
                                                            to={subItem.to}
                                                            end={subItem.to === '/dashboard/kelas'}
                                                            className={({ isActive }) => `floating-menu-item ${isActive ? 'active' : ''}`}
                                                            onClick={() => setHoveredMenu(null)}
                                                        >
                                                            <SubIcon size={18} />
                                                            <span>{subItem.label}</span>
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
                                    title={collapsed ? label : ''}
                                    onMouseEnter={() => collapsed && setHoveredMenu(item.to)}
                                    onMouseLeave={() => collapsed && setHoveredMenu(null)}
                                    onClick={() => handleNavClick(false)}
                                >
                                    <div className="item-left">
                                        <div className="item-icon">
                                            <Icon size={20} />
                                        </div>
                                        <span className="item-label">{label}</span>
                                    </div>
                                    {/* Floating tooltip for collapsed single items */}
                                    {collapsed && (
                                        <div className="floating-tooltip">
                                            {label}
                                        </div>
                                    )}
                                </NavLink>
                            );
                        })}
                    </nav>
                </div>

                <div className="sidebar-footer">
                    <div className="footer-content">
                        <div className="footer-version">
                            <span className="version-badge">v2.0.4</span>
                        </div>
                    </div>
                </div>
            </aside>

            <style>{`
        /* ===== PREMIUM SIDEBAR STYLES ===== */
        
        @media (max-width: 1024px) {
          #sidebar-close { display: flex !important; }
          .sidebar.collapsed { width: var(--sidebar-width) !important; }
          .sidebar.collapsed .logo-text,
          .sidebar.collapsed .item-label,
          .sidebar.collapsed .item-chevron { 
            opacity: 1 !important; 
            visibility: visible !important; 
          }
          .floating-menu { display: none !important; }
        }

        .sidebar {
          width: var(--sidebar-width);
          background: linear-gradient(180deg, rgba(255,255,255,0.95) 0%, rgba(248,250,252,0.9) 100%);
          backdrop-filter: blur(20px) saturate(180%);
          -webkit-backdrop-filter: blur(20px) saturate(180%);
          border-right: 1px solid rgba(226, 232, 240, 0.8);
          display: flex;
          flex-direction: column;
          position: sticky;
          top: 0;
          height: 100vh;
          z-index: 1000;
          transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
          flex-shrink: 0;
          overflow: hidden;
          box-shadow: 
            4px 0 24px rgba(0, 0, 0, 0.04),
            inset -1px 0 0 rgba(255, 255, 255, 0.9);
        }

        .sidebar.collapsed {
          width: var(--sidebar-collapsed-width);
        }

        /* ===== HEADER ===== */
        .sidebar-header {
          height: 72px;
          padding: 0 20px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-bottom: 1px solid rgba(226, 232, 240, 0.6);
          background: linear-gradient(135deg, rgba(255,255,255,0.8) 0%, rgba(248,250,252,0.6) 100%);
          position: relative;
          overflow: hidden;
        }

        .sidebar-header::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 1px;
          background: linear-gradient(90deg, transparent, rgba(22, 163, 74, 0.3), transparent);
        }

        .sidebar-logo {
          display: flex;
          align-items: center;
          gap: 14px;
          color: var(--primary);
          text-decoration: none;
          font-weight: 800;
          font-size: 20px;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .logo-wrapper {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .logo-image {
          width: 40px;
          height: 40px;
          border-radius: 12px;
          object-fit: contain;
          position: relative;
          z-index: 2;
          box-shadow: 0 4px 12px rgba(22, 163, 74, 0.2);
          transition: transform 0.3s ease;
        }

        .sidebar-logo:hover .logo-image {
          transform: scale(1.05) rotate(2deg);
        }

        .logo-glow {
          position: absolute;
          inset: -4px;
          background: radial-gradient(circle, rgba(22, 163, 74, 0.15) 0%, transparent 70%);
          border-radius: 16px;
          z-index: 1;
          opacity: 0;
          transition: opacity 0.3s ease;
        }

        .sidebar-logo:hover .logo-glow {
          opacity: 1;
        }

        .logo-text {
          background: linear-gradient(135deg, var(--primary) 0%, #16a34a 50%, #22c55e 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          font-weight: 800;
          font-size: 21px;
          letter-spacing: -0.02em;
          transition: all 0.3s ease;
        }

        .sidebar.collapsed .logo-text {
          opacity: 0;
          visibility: hidden;
          display: none;
          width: 0;
          transform: translateX(-10px);
        }

        .sidebar.collapsed .sidebar-logo {
          gap: 0;
          justify-content: center;
        }

        .sidebar.collapsed .sidebar-header {
          padding: 0 10px;
          justify-content: center;
        }

        .btn-close {
          display: none;
          align-items: center;
          justify-content: center;
          width: 36px;
          height: 36px;
          border-radius: 10px;
          background: rgba(241, 245, 249, 0.8);
          color: var(--text-secondary);
          transition: all 0.2s ease;
          border: 1px solid rgba(226, 232, 240, 0.8);
        }

        .btn-close:hover {
          background: rgba(226, 232, 240, 0.8);
          color: var(--text-primary);
          transform: rotate(90deg);
        }

        .sidebar-menu-wrapper {
          flex: 1;
          overflow-y: auto;
          overflow-x: hidden;
          padding: 16px 12px;
          scrollbar-width: thin;
          scrollbar-color: rgba(226, 232, 240, 0.8) transparent;
          transition: padding 0.4s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .sidebar.collapsed .sidebar-menu-wrapper {
          padding: 16px 6px;
        }

        .sidebar-menu-wrapper::-webkit-scrollbar {
          width: 5px;
        }

        .sidebar-menu-wrapper::-webkit-scrollbar-track {
          background: transparent;
        }

        .sidebar-menu-wrapper::-webkit-scrollbar-thumb {
          background: linear-gradient(180deg, rgba(226, 232, 240, 0.8), rgba(148, 163, 184, 0.6));
          border-radius: 10px;
        }

        .sidebar-menu-wrapper::-webkit-scrollbar-thumb:hover {
          background: linear-gradient(180deg, rgba(148, 163, 184, 0.8), rgba(100, 116, 139, 0.6));
        }

        .sidebar-menu {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        /* ===== MENU GROUP ===== */
        .menu-group {
          position: relative;
        }

        /* ===== SIDEBAR ITEM ===== */
        .sidebar-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 12px 14px;
          border-radius: 14px;
          color: var(--text-secondary);
          font-weight: 500;
          font-size: 14px;
          transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
          position: relative;
          overflow: hidden;
          cursor: pointer;
          border: 1px solid transparent;
        }

        .sidebar-item::before {
          content: '';
          position: absolute;
          left: 0;
          top: 0;
          bottom: 0;
          width: 3px;
          background: linear-gradient(180deg, var(--primary), #22c55e);
          border-radius: 0 4px 4px 0;
          transform: scaleY(0);
          transform-origin: center;
          transition: transform 0.25s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .sidebar-item:hover {
          background: linear-gradient(135deg, rgba(248, 250, 252, 0.9) 0%, rgba(241, 245, 249, 0.7) 100%);
          color: var(--text-primary);
          border-color: rgba(226, 232, 240, 0.8);
          transform: translateX(2px);
        }

        .sidebar-item:hover::before {
          transform: scaleY(0.7);
        }

        .sidebar-item.active {
          background: linear-gradient(135deg, rgba(22, 163, 74, 0.12) 0%, rgba(34, 197, 94, 0.08) 100%);
          color: var(--primary);
          border-color: rgba(22, 163, 74, 0.2);
          font-weight: 600;
          box-shadow: 
            inset 0 0 0 1px rgba(22, 163, 74, 0.1),
            0 2px 8px rgba(22, 163, 74, 0.08);
        }

        .sidebar-item.active::before {
          transform: scaleY(1);
        }

        .sidebar.collapsed .sidebar-item {
          justify-content: center;
          padding: 10px 4px;
        }

        .sidebar.collapsed .item-left {
          gap: 0;
          justify-content: center;
        }

        .item-left {
          display: flex;
          align-items: center;
          gap: 12px;
          flex: 1;
          min-width: 0;
        }

        .item-icon {
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 40px;
          height: 40px;
          border-radius: 12px;
          background: linear-gradient(135deg, rgba(248, 250, 252, 0.8), rgba(241, 245, 249, 0.6));
          color: var(--text-secondary);
          transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
          position: relative;
          overflow: hidden;
        }

        .item-icon::after {
          content: '';
          position: absolute;
          inset: 0;
          background: linear-gradient(135deg, transparent 0%, rgba(255,255,255,0.4) 100%);
          opacity: 0;
          transition: opacity 0.25s ease;
        }

        .sidebar-item:hover .item-icon {
          background: linear-gradient(135deg, rgba(22, 163, 74, 0.1), rgba(34, 197, 94, 0.08));
          color: var(--primary);
          box-shadow: 0 2px 8px rgba(22, 163, 74, 0.15);
        }

        .sidebar-item:hover .item-icon::after {
          opacity: 1;
        }

        .sidebar-item.active .item-icon {
          background: linear-gradient(135deg, rgba(22, 163, 74, 0.15), rgba(34, 197, 94, 0.12));
          color: var(--primary);
          box-shadow: 
            0 2px 12px rgba(22, 163, 74, 0.2),
            inset 0 0 0 1px rgba(22, 163, 74, 0.15);
        }

        .item-label {
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          transition: all 0.25s ease;
        }

        .sidebar.collapsed .item-label {
          opacity: 0;
          visibility: hidden;
          display: none;
          width: 0;
          transform: translateX(-10px);
        }

        .item-chevron {
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--text-muted);
          transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
          opacity: 0.7;
        }

        .sidebar-item:hover .item-chevron {
          color: var(--text-secondary);
          opacity: 1;
        }

        .sidebar-item.active .item-chevron {
          color: var(--primary);
        }

        .sidebar-item.expanded .item-chevron {
          transform: rotate(90deg);
        }

        .sidebar.collapsed .item-chevron {
          opacity: 0;
          visibility: hidden;
          display: none;
          width: 0;
        }

        /* ===== SUBMENU CONTAINER ===== */
        .submenu-container {
          max-height: 0;
          overflow: hidden;
          opacity: 0;
          padding: 0 0 0 20px;
          margin: 0 8px;
          transition: all 0.35s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .submenu-container.expanded {
          max-height: 500px;
          opacity: 1;
          padding: 8px 0 8px 20px;
          margin: 0 8px;
        }

        .submenu-item {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 10px 12px;
          border-radius: 12px;
          color: var(--text-secondary);
          font-weight: 500;
          font-size: 13px;
          transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
          position: relative;
          margin-bottom: 4px;
          border: 1px solid transparent;
        }

        .submenu-item::before {
          content: '';
          position: absolute;
          left: -8px;
          top: 50%;
          transform: translateY(-50%) scaleY(0);
          width: 2px;
          height: 20px;
          background: linear-gradient(180deg, var(--primary), #22c55e);
          border-radius: 2px;
          transition: transform 0.2s ease;
        }

        .submenu-item:hover {
          background: linear-gradient(135deg, rgba(248, 250, 252, 0.8), rgba(241, 245, 249, 0.5));
          color: var(--text-primary);
          padding-left: 16px;
          border-color: rgba(226, 232, 240, 0.6);
        }

        .submenu-item:hover::before {
          transform: translateY(-50%) scaleY(1);
        }

        .submenu-item.active {
          background: linear-gradient(135deg, rgba(22, 163, 74, 0.1), rgba(34, 197, 94, 0.06));
          color: var(--primary);
          border-color: rgba(22, 163, 74, 0.15);
          font-weight: 600;
        }

        .submenu-item.active::before {
          transform: translateY(-50%) scaleY(1);
        }

        .submenu-icon {
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 34px;
          height: 34px;
          border-radius: 10px;
          background: rgba(248, 250, 252, 0.6);
          color: var(--text-muted);
          transition: all 0.2s ease;
        }

        .submenu-item:hover .submenu-icon {
          background: rgba(22, 163, 74, 0.1);
          color: var(--primary);
        }

        .submenu-item.active .submenu-icon {
          background: rgba(22, 163, 74, 0.15);
          color: var(--primary);
          box-shadow: 0 2px 6px rgba(22, 163, 74, 0.15);
        }

        .submenu-label {
          flex: 1;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .submenu-indicator {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: transparent;
          transition: all 0.2s ease;
        }

        .submenu-item.active .submenu-indicator {
          background: var(--primary);
          box-shadow: 0 0 8px rgba(22, 163, 74, 0.5);
        }

        /* ===== FLOATING MENU (COLLAPSED HOVER) ===== */
        .floating-menu {
          position: absolute;
          left: calc(var(--sidebar-collapsed-width) + 8px);
          top: 0;
          min-width: 220px;
          background: linear-gradient(135deg, rgba(255, 255, 255, 0.98) 0%, rgba(248, 250, 252, 0.95) 100%);
          backdrop-filter: blur(24px) saturate(180%);
          -webkit-backdrop-filter: blur(24px) saturate(180%);
          border-radius: 16px;
          padding: 12px;
          box-shadow: 
            0 12px 40px rgba(0, 0, 0, 0.12),
            0 0 0 1px rgba(255, 255, 255, 0.8),
            inset 0 0 0 1px rgba(226, 232, 240, 0.5);
          opacity: 0;
          visibility: hidden;
          transform: translateX(-10px) scale(0.95);
          transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
          z-index: 1001;
          overflow: hidden;
        }

        .floating-menu.visible {
          opacity: 1;
          visibility: visible;
          transform: translateX(0) scale(1);
        }

        .floating-menu::before {
          content: '';
          position: absolute;
          left: -6px;
          top: 50%;
          transform: translateY(-50%) rotate(45deg);
          width: 12px;
          height: 12px;
          background: linear-gradient(135deg, rgba(255, 255, 255, 0.98), rgba(248, 250, 252, 0.95));
          border-left: 1px solid rgba(226, 232, 240, 0.5);
          border-top: 1px solid rgba(226, 232, 240, 0.5);
        }

        .floating-menu-header {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 10px 12px;
          margin-bottom: 8px;
          border-radius: 12px;
          background: linear-gradient(135deg, rgba(22, 163, 74, 0.08), rgba(34, 197, 94, 0.05));
          color: var(--primary);
          font-weight: 600;
          font-size: 14px;
        }

        .floating-menu-divider {
          height: 1px;
          background: linear-gradient(90deg, transparent, rgba(226, 232, 240, 0.8), transparent);
          margin: 8px 4px;
        }

        .floating-menu-item {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 10px 12px;
          border-radius: 10px;
          color: var(--text-secondary);
          font-weight: 500;
          font-size: 13px;
          transition: all 0.2s ease;
          margin-bottom: 2px;
        }

        .floating-menu-item:hover {
          background: linear-gradient(135deg, rgba(248, 250, 252, 0.9), rgba(241, 245, 249, 0.7));
          color: var(--text-primary);
        }

        .floating-menu-item.active {
          background: linear-gradient(135deg, rgba(22, 163, 74, 0.12), rgba(34, 197, 94, 0.08));
          color: var(--primary);
          font-weight: 600;
        }

        .floating-menu-item svg {
          flex-shrink: 0;
        }

        /* ===== FLOATING TOOLTIP (SINGLE ITEMS) ===== */
        .floating-tooltip {
          position: absolute;
          left: calc(100% + 12px);
          top: 50%;
          transform: translateY(-50%) translateX(-10px);
          background: linear-gradient(135deg, rgba(30, 41, 59, 0.98), rgba(15, 23, 42, 0.95));
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          color: white;
          padding: 8px 14px;
          border-radius: 10px;
          font-size: 13px;
          font-weight: 500;
          white-space: nowrap;
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
          opacity: 0;
          visibility: hidden;
          transition: all 0.2s ease;
          z-index: 1001;
        }

        .floating-tooltip::before {
          content: '';
          position: absolute;
          left: -4px;
          top: 50%;
          transform: translateY(-50%) rotate(45deg);
          width: 8px;
          height: 8px;
          background: linear-gradient(135deg, rgba(30, 41, 59, 0.98), rgba(15, 23, 42, 0.95));
        }

        .sidebar-item:hover .floating-tooltip {
          opacity: 1;
          visibility: visible;
          transform: translateY(-50%) translateX(0);
        }

        /* ===== FOOTER ===== */
        .sidebar-footer {
          padding: 16px 20px;
          border-top: 1px solid rgba(226, 232, 240, 0.6);
          background: linear-gradient(135deg, rgba(255,255,255,0.6) 0%, rgba(248,250,252,0.4) 100%);
          overflow: hidden;
        }

        .footer-content {
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .version-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 6px 12px;
          background: linear-gradient(135deg, rgba(226, 232, 240, 0.5), rgba(241, 245, 249, 0.3));
          border: 1px solid rgba(226, 232, 240, 0.6);
          border-radius: 20px;
          font-size: 11px;
          font-weight: 700;
          color: var(--text-muted);
          letter-spacing: 0.05em;
          text-transform: uppercase;
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.5);
        }

        .sidebar.collapsed .footer-content {
          justify-content: center;
        }

        /* ===== ANIMATIONS ===== */
        @keyframes shimmer {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }

        .sidebar-item::after {
          content: '';
          position: absolute;
          inset: 0;
          background: linear-gradient(
            90deg,
            transparent,
            rgba(255, 255, 255, 0.3),
            transparent
          );
          background-size: 200% 100%;
          opacity: 0;
          transition: opacity 0.3s ease;
        }

        .sidebar-item:active::after {
          opacity: 1;
          animation: shimmer 0.5s ease;
        }

        /* ===== RESPONSIVE ===== */
        @media (max-width: 1024px) {
          .sidebar {
            position: fixed;
            left: -260px;
            transition: left 0.3s cubic-bezier(0.4, 0, 0.2, 1);
            box-shadow: 0 0 40px rgba(0, 0, 0, 0.15);
          }

          .sidebar.open {
            left: 0;
          }

          .sidebar.collapsed {
            width: 260px;
          }

          .sidebar.collapsed .logo-text,
          .sidebar.collapsed .item-label,
          .sidebar.collapsed .item-chevron {
            opacity: 1 !important;
            visibility: visible !important;
            width: auto !important;
            transform: none !important;
          }

          .sidebar.collapsed .sidebar-item {
            justify-content: flex-start;
            padding: 12px 14px;
          }

          .floating-menu,
          .floating-tooltip {
            display: none !important;
          }
        }

        .sidebar-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: radial-gradient(ellipse at center, rgba(15, 23, 42, 0.5) 0%, rgba(15, 23, 42, 0.7) 100%);
          backdrop-filter: blur(4px);
          -webkit-backdrop-filter: blur(4px);
          z-index: 999;
          animation: fadeIn 0.25s ease;
        }

        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
      `}</style>
        </>
    );
};
