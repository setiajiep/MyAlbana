import React from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Avatar } from '../../components/ui/Avatar';
import { User, Shield, Key, LogOut, ChevronRight, Mail, Calendar } from 'lucide-react';

export const ProfilePage: React.FC = () => {
    const { user, logout } = useAuth();

    const menuItems = [
        { icon: User, label: 'Edit Profil', color: '#3b82f6' },
        { icon: Key, label: 'Ubah Kata Sandi', color: '#f59e0b' },
        { icon: Shield, label: 'Keamanan Akun', color: '#16a34a' },
    ];

    return (
        <div className="page-content" style={{ maxWidth: 600, margin: '0 auto' }}>
            <div style={{ textAlign: 'center', marginBottom: 32, paddingTop: 20 }}>
                <div style={{ position: 'relative', display: 'inline-block', marginBottom: 16 }}>
                    <Avatar name={user?.name || ''} size={100} style={{ fontSize: 32, border: '4px solid white', boxShadow: '0 8px 16px var(--primary-glow)' }} />
                    <div style={{ position: 'absolute', bottom: 4, right: 4, width: 24, height: 24, background: '#16a34a', borderRadius: '50%', border: '3px solid white' }}></div>
                </div>
                <h2 style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 4 }}>{user?.name}</h2>
                <div style={{ background: 'var(--primary-glow)', color: 'var(--primary)', padding: '4px 12px', borderRadius: 99, fontSize: 13, fontWeight: 700, display: 'inline-block', textTransform: 'capitalize' }}>
                    {user?.role} Access
                </div>
            </div>

            <div className="card" style={{ padding: 0, overflow: 'hidden', marginBottom: 24 }}>
                <div style={{ padding: 20, borderBottom: '1px solid var(--border-light)' }}>
                    <h3 style={{ fontSize: 16, fontWeight: 700 }}>Informasi Pribadi</h3>
                </div>
                <div style={{ padding: '8px 0' }}>
                    <div style={{ padding: '12px 20px', display: 'flex', alignItems: 'center', gap: 16 }}>
                        <div style={{ width: 40, height: 40, borderRadius: 12, background: 'var(--border-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>
                            <Mail size={18} />
                        </div>
                        <div style={{ flex: 1 }}>
                            <p style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>Email</p>
                            <p style={{ fontSize: 15, fontWeight: 600 }}>{user?.email || '-'}</p>
                        </div>
                    </div>
                    <div style={{ padding: '12px 20px', display: 'flex', alignItems: 'center', gap: 16 }}>
                        <div style={{ width: 40, height: 40, borderRadius: 12, background: 'var(--border-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>
                            <Calendar size={18} />
                        </div>
                        <div style={{ flex: 1 }}>
                            <p style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>Terdaftar Pada</p>
                            <p style={{ fontSize: 15, fontWeight: 600 }}>12 Jan 2024</p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="card" style={{ padding: 0, overflow: 'hidden', marginBottom: 24 }}>
                <div style={{ padding: '8px 0' }}>
                    {menuItems.map((item, i) => (
                        <button key={i} className="user-menu-item" style={{ padding: '16px 20px', borderRadius: 0, borderBottom: i < menuItems.length - 1 ? '1px solid var(--border-light)' : 'none' }}>
                            <div style={{ width: 36, height: 36, borderRadius: 10, background: item.color + '15', color: item.color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <item.icon size={20} />
                            </div>
                            <span style={{ flex: 1, fontSize: 15, fontWeight: 600 }}>{item.label}</span>
                            <ChevronRight size={18} style={{ color: 'var(--text-muted)' }} />
                        </button>
                    ))}
                </div>
            </div>

            <button
                onClick={logout}
                className="btn"
                style={{ width: '100%', padding: 16, background: '#fef2f2', color: '#ef4444', fontWeight: 700, borderRadius: 16, gap: 12, marginBottom: 40 }}
            >
                <LogOut size={20} /> Keluar dari Akun
            </button>
        </div>
    );
};
