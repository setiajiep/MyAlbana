import React, { useState } from 'react';
import { Bell, User, LogOut, Menu, Key } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { SearchInput } from '../ui/SearchInput';
import { Avatar } from '../ui/Avatar';
import { Modal } from '../ui/Modal';
import { useToast } from '../../hooks/useToast';
import { authService } from '../../services/authService';
import { ToastContainer } from '../ui/Toast';

interface TopbarProps {
    onMenuClick?: () => void;
    onCollapseToggle?: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({ onMenuClick, onCollapseToggle }) => {
    const { user, logout } = useAuth();
    const { toasts, addToast, removeToast } = useToast();
    const [userMenuOpen, setUserMenuOpen] = useState(false);
    const [notifOpen, setNotifOpen] = useState(false);
    const [profileOpen, setProfileOpen] = useState(false);
    const [changePassOpen, setChangePassOpen] = useState(false);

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
        if (passForm.new.length < 8) {
            return addToast('error', 'Kata sandi baru minimal 8 karakter');
        }

        setSaving(true);
        try {
            await authService.changePassword(passForm.current, passForm.new);
            addToast('success', 'Kata sandi berhasil diperbarui');
            setChangePassOpen(false);
            setPassForm({ current: '', new: '', confirm: '' });
        } catch (err: unknown) {
            const apiErr = err as { response?: { data?: { message?: string; error?: string } } };
            addToast('error', apiErr.response?.data?.message || apiErr.response?.data?.error || 'Gagal memperbarui kata sandi');
        } finally {
            setSaving(false);
        }
    };

    const notifications = [
        { id: 1, title: 'Validasi Santri', desc: 'Ada 5 pendaftar baru menunggu validasi.', time: '10m ago', icon: Bell, color: '#f59e0b' },
        { id: 2, title: 'Absensi Selesai', desc: 'Laporan absensi kelas pagi telah diunggah.', time: '1h ago', icon: Bell, color: '#16a34a' },
        { id: 3, title: 'Sistem Update', desc: 'Versi terbaru sistem telah diaktifkan.', time: '5h ago', icon: Bell, color: '#3b82f6' },
    ];

    return (
        <header className="topbar">
            <ToastContainer toasts={toasts} removeToast={removeToast} />
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1 }}>
                <button
                    onClick={() => {
                        if (window.innerWidth <= 1024) {
                            onMenuClick?.();
                        } else {
                            onCollapseToggle?.();
                        }
                    }}
                    className="btn-ghost"
                    aria-label="Toggle Menu"
                    style={{ 
                        width: '44px', height: '44px', borderRadius: '10px', 
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        background: 'var(--surface-hover)'
                    }}
                >
                    <Menu size={20} />
                </button>
                <div style={{ marginLeft: '8px', flex: 1 }}>
                    <SearchInput className="hide-mobile" />
                </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <div style={{ position: 'relative' }}>
                    <button
                        className={`btn-ghost ${notifOpen ? 'active' : ''}`}
                        style={{ padding: '6px', position: 'relative' }}
                        onClick={() => { setNotifOpen(!notifOpen); setUserMenuOpen(false); }}
                    >
                        <Bell size={18} />
                        <span style={{ position: 'absolute', top: 4, right: 4, width: 8, height: 8, background: '#ef4444', borderRadius: '50%', border: '2px solid var(--surface)' }}></span>
                    </button>

                    {notifOpen && (
                        <div className="card animate-fade-in" style={{
                            position: 'absolute', top: '100%', right: -10, marginTop: '8px',
                            width: 'min(300px, calc(100vw - 24px))', padding: 0, zIndex: 110, overflow: 'hidden'
                        }}>
                            <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <h4 style={{ fontSize: '14px', fontWeight: 600 }}>Notifikasi</h4>
                                <span style={{ fontSize: '11px', color: 'var(--primary)', fontWeight: 600, cursor: 'pointer' }}>Baca semua</span>
                            </div>
                            <div style={{ maxHeight: '280px', overflowY: 'auto' }}>
                                {notifications.map(n => (
                                    <div key={n.id} style={{ padding: '12px 16px', display: 'flex', gap: '12px', borderBottom: '1px solid var(--border-light)', cursor: 'pointer' }} className="user-menu-item">
                                        <div style={{ width: 32, height: 32, borderRadius: '8px', background: n.color + '15', color: n.color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                            <n.icon size={16} />
                                        </div>
                                        <div>
                                            <p style={{ fontSize: '13px', fontWeight: 600 }}>{n.title}</p>
                                            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px', lineHeight: 1.3 }}>{n.desc}</p>
                                            <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>{n.time}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                <div style={{ position: 'relative' }}>
                    <button
                        onClick={() => { setUserMenuOpen(!userMenuOpen); setNotifOpen(false); }}
                        style={{ display: 'flex', alignItems: 'center', gap: '10px' }}
                    >
                        <div style={{ textAlign: 'right' }} className="hide-mobile">
                            <p style={{ fontWeight: 600, fontSize: '13px', color: 'var(--text-primary)' }}>{user?.name}</p>
                            <p style={{ fontSize: '11px', color: 'var(--text-secondary)', textTransform: 'capitalize' }}>{user?.role}</p>
                        </div>
                        <Avatar name={user?.name || 'User'} size={34} />
                    </button>

                    {userMenuOpen && (
                        <div className="card animate-fade-in" style={{
                            position: 'absolute', top: '100%', right: 0, marginTop: '8px',
                            width: '200px', padding: '6px', zIndex: 110
                        }}>
                            <div style={{ padding: '8px 12px', borderBottom: '1px solid var(--border-light)', marginBottom: '4px' }} className="show-mobile">
                                <p style={{ fontWeight: 600, fontSize: '13px' }}>{user?.name}</p>
                                <p style={{ fontSize: '11px', color: 'var(--text-secondary)', textTransform: 'capitalize' }}>{user?.role}</p>
                            </div>

                            <button className="user-menu-item" onClick={() => { setProfileOpen(true); setUserMenuOpen(false); }}>
                                <User size={16} /> Profil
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

            <Modal
                isOpen={profileOpen}
                onClose={() => setProfileOpen(false)}
                title="Detail Profil"
                size="md"
            >
                <div style={{ padding: '20px 0' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '32px' }}>
                        <Avatar name={user?.name || ''} size={100} style={{ fontSize: '36px', marginBottom: '16px', border: '3px solid var(--surface)', boxShadow: '0 0 0 3px var(--primary-glow)' }} />
                        <h2 style={{ fontSize: '24px', fontWeight: 700 }}>{user?.name}</h2>
                        <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                            <span className="badge badge-neutral" style={{ textTransform: 'capitalize' }}>
                                {user?.role}
                            </span>
                        </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '16px' }}>
                        <div className="card">
                            <h4 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '16px' }}>Informasi Akun</h4>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                <div>
                                    <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Nama Lengkap</label>
                                    <p style={{ fontSize: '14px', fontWeight: 500, marginTop: '4px' }}>{user?.name}</p>
                                </div>
                                <div style={{ height: '1px', background: 'var(--border-light)' }}></div>
                                <div>
                                    <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Email</label>
                                    <p style={{ fontSize: '14px', fontWeight: 500, marginTop: '4px' }}>{user?.email}</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div style={{ marginTop: '24px', textAlign: 'center' }}>
                        <button className="btn btn-primary btn-md" onClick={() => setProfileOpen(false)}>
                            Kembali
                        </button>
                    </div>
                </div>
            </Modal>

            <Modal
                isOpen={changePassOpen}
                onClose={() => { setChangePassOpen(false); setPassForm({ current: '', new: '', confirm: '' }); }}
                title="Ubah Kata Sandi"
                size="sm"
                footer={
                    <>
                        <button className="btn btn-ghost btn-md" onClick={() => setChangePassOpen(false)}>Batal</button>
                        <button className="btn btn-primary btn-md" onClick={handleChangePass} disabled={saving}>
                            {saving ? <span className="spinner" /> : 'Perbarui'}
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
                        <label className="form-label">Konfirmasi Kata Sandi</label>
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
                    gap: 10px;
                    padding: 8px 10px;
                    border-radius: 6px;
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
                @media (max-width: 1024px) {
                    .hide-mobile { display: none !important; }
                    .show-mobile { display: block !important; }
                }
            `}</style>
        </header>
    );
};
