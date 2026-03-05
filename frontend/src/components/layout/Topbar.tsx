import React from 'react';
import { Bell, User, LogOut, Menu } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { SearchInput } from '../ui/SearchInput';
import { Avatar } from '../ui/Avatar';

interface TopbarProps {
    onMenuClick?: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({ onMenuClick }) => {
    const { user, logout } = useAuth();
    const [userMenuOpen, setUserMenuOpen] = React.useState(false);

    return (
        <header style={{
            height: '64px',
            background: 'var(--surface)',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 32px',
            position: 'sticky',
            top: 0,
            zIndex: 50
        }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flex: 1 }}>
                <button
                    onClick={onMenuClick}
                    className="btn-ghost"
                    style={{ padding: '8px', display: 'none' }}
                    id="mobile-menu-toggle"
                >
                    <Menu size={20} />
                </button>
                <SearchInput className="hide-mobile" />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                <button className="btn-ghost" style={{ padding: '8px' }}>
                    <Bell size={20} />
                </button>

                <div style={{ position: 'relative' }}>
                    <button
                        onClick={() => setUserMenuOpen(!userMenuOpen)}
                        style={{ display: 'flex', alignItems: 'center', gap: '12px' }}
                    >
                        <div style={{ textAlign: 'right' }} className="hide-mobile">
                            <p style={{ fontWeight: 600, fontSize: '13px', color: 'var(--text-primary)' }}>{user?.name}</p>
                            <p style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{user?.role}</p>
                        </div>
                        <Avatar name={user?.name || 'User'} size={36} />
                    </button>

                    {userMenuOpen && (
                        <div className="card animate-fade-in" style={{
                            position: 'absolute',
                            top: '100%',
                            right: 0,
                            marginTop: '8px',
                            width: '200px',
                            padding: '8px',
                            zIndex: 100
                        }}>
                            <div style={{ padding: '8px 12px', borderBottom: '1px solid var(--border-light)', marginBottom: '4px' }} className="show-mobile">
                                <p style={{ fontWeight: 600, fontSize: '13px' }}>{user?.name}</p>
                                <p style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{user?.role}</p>
                            </div>
                            <button className="sidebar-item" style={{ width: '100%', marginBottom: '4px' }}>
                                <User size={16} /> Profile
                            </button>
                            <button
                                onClick={() => logout()}
                                className="sidebar-item"
                                style={{ width: '100%', color: '#ef4444' }}
                            >
                                <LogOut size={16} /> Logout
                            </button>
                        </div>
                    )}
                </div>
            </div>

            <style>{`
        .show-mobile { display: none; }
        @media (max-width: 1024px) {
          #mobile-menu-toggle { display: block !important; }
          .hide-mobile { display: none !important; }
          .show-mobile { display: block !important; }
        }
      `}</style>
        </header>
    );
};
