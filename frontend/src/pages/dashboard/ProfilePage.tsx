import React, { useState } from 'react';
import { getErrorMessage } from '../../utils/error';
import { useAuth } from '../../contexts/AuthContext';
import { Avatar } from '../../components/ui/Avatar';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../hooks/useToast';
import { ToastContainer } from '../../components/ui/Toast';
import { authService } from '../../services/authService';
import {
    User, Shield, Key, LogOut, ChevronRight,
    Mail, Save, ShieldCheck, Eye, EyeOff, BadgeCheck
} from 'lucide-react';

export const ProfilePage: React.FC = () => {
    const { user, logout, updateUser } = useAuth();
    const { toasts, addToast, removeToast } = useToast();

    // States for Modals
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
    const [isSecurityModalOpen, setIsSecurityModalOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [showPasswords, setShowPasswords] = useState(false);

    // Form States
    const [profileForm, setProfileForm] = useState({ name: user?.name || '', email: user?.email || '' });
    const [passwordForm, setPasswordForm] = useState({ current: '', new: '', confirm: '' });

    const openEditModal = () => {
        setProfileForm({ name: user?.name || '', email: user?.email || '' });
        setIsEditModalOpen(true);
    };

    const handleProfileUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!profileForm.name.trim() || !profileForm.email.trim()) {
            addToast('error', 'Nama dan email wajib diisi');
            return;
        }
        setLoading(true);
        try {
            await authService.updateProfile({
                name: profileForm.name.trim(),
                email: profileForm.email.trim()
            });
            updateUser({ name: profileForm.name.trim(), email: profileForm.email.trim() });
            addToast('success', 'Profil berhasil diperbarui');
            setIsEditModalOpen(false);
        } catch (err: unknown) {
            addToast('error', getErrorMessage(err, 'Gagal memperbarui profil'));
        } finally {
            setLoading(false);
        }
    };

    const handlePasswordChange = async (e: React.FormEvent) => {
        e.preventDefault();
        if (passwordForm.new.length < 8) {
            addToast('error', 'Kata sandi baru minimal 8 karakter');
            return;
        }
        if (passwordForm.new !== passwordForm.confirm) {
            addToast('error', 'Konfirmasi kata sandi tidak cocok');
            return;
        }
        setLoading(true);
        try {
            await authService.changePassword(passwordForm.current, passwordForm.new);
            addToast('success', 'Kata sandi berhasil diubah');
            setIsPasswordModalOpen(false);
            setPasswordForm({ current: '', new: '', confirm: '' });
            setShowPasswords(false);
        } catch (err: unknown) {
            addToast('error', getErrorMessage(err, 'Gagal mengubah kata sandi'));
        } finally {
            setLoading(false);
        }
    };

    const menuItems = [
        { icon: User, label: 'Edit Profil', desc: 'Perbarui nama lengkap & alamat email', action: openEditModal },
        { icon: Key, label: 'Ganti Kata Sandi', desc: 'Ubah kata sandi akses akun (min. 8 karakter)', action: () => setIsPasswordModalOpen(true) },
        { icon: Shield, label: 'Keamanan Akun', desc: 'Status verifikasi & informasi sesi aktif', action: () => setIsSecurityModalOpen(true) },
    ];

    return (
        <div className="page-content animate-fade-in" style={{ maxWidth: 680, margin: '0 auto', padding: '16px 4px' }}>
            <ToastContainer toasts={toasts} removeToast={removeToast} />

            {/* Profile Hero Card */}
            <div className="card" style={{
                padding: '28px 24px',
                borderRadius: '22px',
                marginBottom: 24,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                background: 'var(--surface)',
                border: '1px solid var(--border)'
            }}>
                <div style={{
                    padding: 4, borderRadius: '999px',
                    background: 'linear-gradient(135deg, var(--primary) 0%, var(--primary-light) 100%)',
                    boxShadow: 'var(--shadow-md)',
                    marginBottom: 16
                }}>
                    <Avatar name={user?.name || ''} size={84} style={{ fontSize: 30, border: '3px solid var(--ivory)' }} />
                </div>
                <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 6 }}>
                    {user?.name || 'Pengguna'}
                </h1>
                <div style={{
                    background: 'var(--primary-glow)', color: 'var(--primary)',
                    padding: '5px 14px', borderRadius: '999px',
                    fontSize: 12, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6,
                    textTransform: 'capitalize'
                }}>
                    <BadgeCheck size={14} /> Akun {user?.role || 'santri'}
                </div>
            </div>

            <div className="section-label" style={{ marginBottom: 10, paddingLeft: 6 }}>Pengaturan Akun</div>
            <div className="card" style={{ padding: 0, borderRadius: '20px', overflow: 'hidden', marginBottom: 24, border: '1px solid var(--border)' }}>
                {menuItems.map((item, i) => (
                    <button
                        key={i}
                        type="button"
                        onClick={item.action}
                        className="premium-list-item"
                        style={{
                            padding: '16px 18px', minHeight: 64, borderRadius: 0, border: 'none',
                            borderBottom: i < menuItems.length - 1 ? '1px solid var(--border-light)' : 'none',
                            display: 'flex', alignItems: 'center', gap: 14, textAlign: 'left', width: '100%',
                            background: 'var(--surface)'
                        }}
                    >
                        <div style={{
                            width: 42, height: 42, borderRadius: '12px',
                            background: 'var(--primary-glow)', color: 'var(--primary)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            flexShrink: 0
                        }}>
                            <item.icon size={20} />
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>{item.label}</div>
                            <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{item.desc}</div>
                        </div>
                        <ChevronRight size={18} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                    </button>
                ))}
            </div>

            <div className="section-label" style={{ marginBottom: 10, paddingLeft: 6 }}>Informasi Akun</div>
            <div className="card" style={{ padding: '18px 20px', borderRadius: '20px', marginBottom: 24, border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <div style={{ width: 40, height: 40, borderRadius: 12, background: 'var(--surface-hover)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary)', flexShrink: 0 }}>
                        <Mail size={18} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 700 }}>Email Utama</div>
                        <div style={{ fontSize: 14.5, fontWeight: 600, color: 'var(--text-primary)', wordBreak: 'break-word' }}>{user?.email || '-'}</div>
                    </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <div style={{ width: 40, height: 40, borderRadius: 12, background: 'var(--surface-hover)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary)', flexShrink: 0 }}>
                        <ShieldCheck size={18} />
                    </div>
                    <div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 700 }}>Peran & Status</div>
                        <div style={{ fontSize: 14.5, fontWeight: 600, color: 'var(--text-primary)', textTransform: 'capitalize' }}>{user?.role || 'santri'} · Aktif</div>
                    </div>
                </div>
            </div>

            <button
                type="button"
                onClick={logout}
                className="btn"
                style={{
                    width: '100%', minHeight: 50, padding: '14px 18px', background: '#fef2f2', color: '#dc2626',
                    fontWeight: 700, borderRadius: '16px', gap: 10, border: '1px solid #fecaca',
                    marginBottom: 24
                }}
            >
                <LogOut size={19} /> Keluar dari MyAlbana
            </button>

            {/* Modal: Edit Profil */}
            <Modal isOpen={isEditModalOpen} onClose={() => setIsEditModalOpen(false)} title="Edit Profil">
                <form onSubmit={handleProfileUpdate} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                    <div className="form-group">
                        <label className="section-label" style={{ marginBottom: 8, display: 'block' }}>Nama Lengkap</label>
                        <input
                            className="form-input"
                            value={profileForm.name}
                            onChange={e => setProfileForm(p => ({ ...p, name: e.target.value }))}
                            style={{ padding: '14px', borderRadius: '12px', background: 'var(--background)' }}
                            required
                        />
                    </div>
                    <div className="form-group">
                        <label className="section-label" style={{ marginBottom: 8, display: 'block' }}>Alamat Email</label>
                        <input
                            className="form-input"
                            type="email"
                            value={profileForm.email}
                            onChange={e => setProfileForm(p => ({ ...p, email: e.target.value }))}
                            style={{ padding: '14px', borderRadius: '12px', background: 'var(--background)' }}
                            required
                        />
                    </div>
                    <button className="btn btn-primary" style={{ padding: 16, borderRadius: 14, marginTop: 10 }} disabled={loading}>
                        {loading ? 'Menyimpan...' : <><Save size={18} /> Simpan Profil</>}
                    </button>
                </form>
            </Modal>

            {/* Modal: Ganti Kata Sandi */}
            <Modal isOpen={isPasswordModalOpen} onClose={() => setIsPasswordModalOpen(false)} title="Ubah Kata Sandi">
                <form onSubmit={handlePasswordChange} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div className="form-group">
                        <label className="form-label">Kata Sandi Saat Ini</label>
                        <input
                            className="form-input"
                            type={showPasswords ? 'text' : 'password'}
                            value={passwordForm.current}
                            onChange={e => setPasswordForm(p => ({ ...p, current: e.target.value }))}
                            required
                        />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Kata Sandi Baru (Min. 8 karakter)</label>
                        <input
                            className="form-input"
                            type={showPasswords ? 'text' : 'password'}
                            minLength={8}
                            value={passwordForm.new}
                            onChange={e => setPasswordForm(p => ({ ...p, new: e.target.value }))}
                            required
                        />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Konfirmasi Sandi Baru</label>
                        <input
                            className="form-input"
                            type={showPasswords ? 'text' : 'password'}
                            minLength={8}
                            value={passwordForm.confirm}
                            onChange={e => setPasswordForm(p => ({ ...p, confirm: e.target.value }))}
                            required
                        />
                    </div>
                    <button
                        type="button"
                        onClick={() => setShowPasswords(v => !v)}
                        className="btn btn-ghost btn-sm"
                        style={{ alignSelf: 'flex-start', padding: '6px 10px', minHeight: 36 }}
                    >
                        {showPasswords ? <EyeOff size={15} /> : <Eye size={15} />}
                        <span>{showPasswords ? 'Sembunyikan sandi' : 'Tampilkan sandi'}</span>
                    </button>
                    <button className="btn btn-primary" style={{ padding: 14, borderRadius: 12 }} disabled={loading}>
                        {loading ? 'Memproses...' : 'Perbarui Kata Sandi'}
                    </button>
                </form>
            </Modal>

            {/* Modal: Keamanan Akun */}
            <Modal isOpen={isSecurityModalOpen} onClose={() => setIsSecurityModalOpen(false)} title="Keamanan">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                    <div className="glass-card" style={{ padding: 20, borderRadius: 20, border: '1px solid #dcfce7', background: '#f0fdf4' }}>
                        <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                            <ShieldCheck size={24} style={{ color: '#16a34a' }} />
                            <div>
                                <h4 style={{ fontWeight: 800, marginBottom: 4, color: '#166534' }}>Status Akun Aman</h4>
                                <p style={{ fontSize: 13, color: '#166534', opacity: 0.8 }}>Akun Anda telah terverifikasi dan dilindungi oleh sistem MyAlbana.</p>
                            </div>
                        </div>
                    </div>
                    <div style={{ padding: 10 }}>
                        <h4 style={{ fontSize: 14, fontWeight: 800, marginBottom: 12 }}>Device Terhubung</h4>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 14, color: 'var(--text-secondary)' }}>
                            <span>Sesi Sekarang (Browser)</span>
                            <span style={{ fontWeight: 700, color: 'var(--primary)' }}>Aktif</span>
                        </div>
                    </div>
                    <button className="btn btn-ghost" onClick={() => setIsSecurityModalOpen(false)} style={{ padding: 14, borderRadius: 12 }}>Tutup</button>
                </div>
            </Modal>
        </div>
    );
};
