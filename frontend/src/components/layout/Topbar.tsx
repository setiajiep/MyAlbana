import React, { useState } from 'react';
import { Bell, User, LogOut, Menu, Key, Mail, Shield, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { SearchInput } from '../ui/SearchInput';
import { Avatar } from '../ui/Avatar';
import { Modal } from '../ui/Modal';
import { useToast } from '../../hooks/useToast';
import { authService } from '../../services/authService';
import { ToastContainer } from '../ui/Toast';

interface TopbarProps {
    onMenuClick?: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({ onMenuClick }) => {
    const { user, logout } = useAuth();
    const { toasts, addToast, removeToast } = useToast();
    const [userMenuOpen, setUserMenuOpen] = useState(false);
    const [notifOpen, setNotifOpen] = useState(false);
    const [profileOpen, setProfileOpen] = useState(false);
    const [changePassOpen, setChangePassOpen] = useState(false);

    // Change Password Form State
    const [passForm, setPassForm] = useState({ current: '', new: '', confirm: '' });
    const [saving, setSaving] = useState(false);

    const handleLogout = () => {
        logout();
    };

    const handleChangePass = async (e: React.FormEvent) => {
        e.preventDefault();
        if (passForm.new !== passForm.confirm) {
            return addToast('error', 'Konfirmasi kata sandi baru tidak cocok');
        }
        if (passForm.new.length < 6) {
            return addToast('error', 'Kata sandi baru minimal 6 karakter');
        }

        setSaving(true);
        try {
            await authService.changePassword(passForm.current, passForm.new);
            addToast('success', 'Kata sandi berhasil diperbarui');
            setChangePassOpen(false);
            setPassForm({ current: '', new: '', confirm: '' });
        } catch (err: any) {
            addToast('error', err.response?.data?.error || 'Gagal memperbarui kata sandi');
        } finally {
            setSaving(false);
        }
    };

    const notifications = [
        { id: 1, title: 'Validasi Santri', desc: 'Ada 5 pendaftar baru menunggu validasi.', time: '10m ago', icon: Shield, color: '#f59e0b' },
        { id: 2, title: 'Absensi Selesai', desc: 'Laporan absensi kelas pagi telah diunggah.', time: '1h ago', icon: CheckCircle2, color: '#16a34a' },
        { id: 3, title: 'Sistem Update', desc: 'Versi terbaru sistem telah diaktifkan.', time: '5h ago', icon: Bell, color: '#3b82f6' },
    ];

    return (
        <header className="topbar">
            <ToastContainer toasts={toasts} removeToast={removeToast} />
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
                {/* Notifications Dropdown */}
                <div style={{ position: 'relative' }}>
                    <button
                        className={`btn-ghost ${notifOpen ? 'active' : ''}`}
                        style={{ padding: '8px', position: 'relative' }}
                        onClick={() => { setNotifOpen(!notifOpen); setUserMenuOpen(false); }}
                    >
                        <Bell size={20} />
                        <span style={{ position: 'absolute', top: 6, right: 6, width: 8, height: 8, background: '#ef4444', borderRadius: '50%', border: '2px solid white' }}></span>
                    </button>

                    {notifOpen && (
                        <div className="card animate-fade-in" style={{
                            position: 'absolute', top: '100%', right: -10, marginTop: '12px',
                            width: '320px', padding: 0, zIndex: 110, overflow: 'hidden'
                        }}>
                            <div style={{ padding: '16px', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <h4 style={{ fontSize: '15px', fontWeight: 700 }}>Notifikasi</h4>
                                <span style={{ fontSize: '11px', color: 'var(--primary)', fontWeight: 600, cursor: 'pointer' }}>Tandai dibaca</span>
                            </div>
                            <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                                {notifications.map(n => (
                                    <div key={n.id} style={{ padding: '12px 16px', display: 'flex', gap: '14px', borderBottom: '1px solid var(--border-light)', cursor: 'pointer' }} className="user-menu-item">
                                        <div style={{ width: 36, height: 36, borderRadius: '10px', background: n.color + '15', color: n.color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                            <n.icon size={18} />
                                        </div>
                                        <div>
                                            <p style={{ fontSize: '13px', fontWeight: 600 }}>{n.title}</p>
                                            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px', lineHeight: 1.4 }}>{n.desc}</p>
                                            <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>{n.time}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <div style={{ padding: '12px', textAlign: 'center', background: 'var(--surface-hover)' }}>
                                <button style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>Lihat semua notifikasi</button>
                            </div>
                        </div>
                    )}
                </div>

                {/* Profile Dropdown */}
                <div style={{ position: 'relative' }}>
                    <button
                        onClick={() => { setUserMenuOpen(!userMenuOpen); setNotifOpen(false); }}
                        style={{ display: 'flex', alignItems: 'center', gap: '12px' }}
                    >
                        <div style={{ textAlign: 'right' }} className="hide-mobile">
                            <p style={{ fontWeight: 600, fontSize: '13px', color: 'var(--text-primary)' }}>{user?.name}</p>
                            <p style={{ fontSize: '11px', color: 'var(--text-secondary)', textTransform: 'capitalize' }}>{user?.role}</p>
                        </div>
                        <Avatar name={user?.name || 'User'} size={36} />
                    </button>

                    {userMenuOpen && (
                        <div className="card animate-fade-in" style={{
                            position: 'absolute', top: '100%', right: 0, marginTop: '12px',
                            width: '220px', padding: '8px', zIndex: 110
                        }}>
                            <div style={{ padding: '10px 12px', borderBottom: '1px solid var(--border-light)', marginBottom: '6px' }} className="show-mobile">
                                <p style={{ fontWeight: 700, fontSize: '14px' }}>{user?.name}</p>
                                <p style={{ fontSize: '11px', color: 'var(--text-secondary)', textTransform: 'capitalize' }}>{user?.role}</p>
                            </div>

                            <button className="user-menu-item" onClick={() => { setProfileOpen(true); setUserMenuOpen(false); }}>
                                <User size={16} /> Detail Profil
                            </button>
                            <button className="user-menu-item" onClick={() => { setChangePassOpen(true); setUserMenuOpen(false); }}>
                                <Key size={16} /> Ubah Sandi
                            </button>

                            <div style={{ margin: '6px 0', borderTop: '1px solid var(--border-light)' }}></div>

                            <button
                                onClick={handleLogout}
                                className="user-menu-item"
                                style={{ color: '#ef4444' }}
                            >
                                <LogOut size={16} /> Logout
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Profile Detail Modal */}
            <Modal
                isOpen={profileOpen}
                onClose={() => setProfileOpen(false)}
                title="Profil Pengguna"
                size="sm"
            >
                <div style={{ textAlign: 'center', padding: '10px 0 24px' }}>
                    <Avatar name={user?.name || ''} size={80} style={{ margin: '0 auto 16px', fontSize: '28px' }} />
                    <h3 style={{ fontSize: '20px', fontWeight: 800 }}>{user?.name}</h3>
                    <p style={{ color: 'var(--text-secondary)', textTransform: 'capitalize', fontWeight: 600, marginTop: '4px' }}>{user?.role}</p>
                </div>
                <div style={{ background: '#f8fafc', borderRadius: '14px', padding: '20px', border: '1px solid var(--border-light)' }}>
                    <div style={{ marginBottom: '16px' }}>
                        <label style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Email Address</label>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '4px' }}>
                            <Mail size={16} style={{ color: 'var(--primary)' }} />
                            <span style={{ fontWeight: 500 }}>{user?.email}</span>
                        </div>
                    </div>
                    <div>
                        <label style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Account Status</label>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '4px' }}>
                            <div style={{ width: 8, height: 8, background: '#16a34a', borderRadius: '50%' }}></div>
                            <span style={{ fontWeight: 600, color: '#16a34a' }}>Active</span>
                        </div>
                    </div>
                </div>
            </Modal>

            {/* Change Password Modal */}
            <Modal
                isOpen={changePassOpen}
                onClose={() => { setChangePassOpen(false); setPassForm({ current: '', new: '', confirm: '' }); }}
                title="Ubah Kata Sandi"
                size="sm"
                footer={
                    <>
                        <button className="btn btn-ghost" onClick={() => setChangePassOpen(false)}>Batal</button>
                        <button className="btn btn-primary" onClick={handleChangePass} disabled={saving}>
                            {saving ? <span className="spinner" /> : 'Perbarui Sandi'}
                        </button>
                    </>
                }
            >
                <form onSubmit={handleChangePass} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div className="form-group">
                        <label className="form-label">Kata Sandi Saat Ini</label>
                        <input
                            type="password"
                            className="form-input"
                            placeholder="••••••••"
                            value={passForm.current}
                            onChange={e => setPassForm(p => ({ ...p, current: e.target.value }))}
                            required
                        />
                    </div>
                    <div style={{ height: '1px', background: 'var(--border-light)', margin: '4px 0' }}></div>
                    <div className="form-group">
                        <label className="form-label">Kata Sandi Baru</label>
                        <input
                            type="password"
                            className="form-input"
                            placeholder="Minimal 6 karakter"
                            value={passForm.new}
                            onChange={e => setPassForm(p => ({ ...p, new: e.target.value }))}
                            required
                        />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Konfirmasi Kata Sandi Baru</label>
                        <input
                            type="password"
                            className="form-input"
                            placeholder="Ulangi kata sandi baru"
                            value={passForm.confirm}
                            onChange={e => setPassForm(p => ({ ...p, confirm: e.target.value }))}
                            required
                        />
                    </div>
                </form>
            </Modal>

            <style>{`
                .user-menu-item {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    padding: 10px 12px;
                    border-radius: 8px;
                    color: var(--text-secondary);
                    font-weight: 500;
                    font-size: 13px;
                    width: 100%;
                    text-align: left;
                    transition: var(--transition);
                }
                .user-menu-item:hover {
                    background: var(--surface-hover);
                    color: var(--text-primary);
                }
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
