import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Avatar } from '../../components/ui/Avatar';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../hooks/useToast';
import { ToastContainer } from '../../components/ui/Toast';
import { authService } from '../../services/authService';
import {
    User, Shield, Key, LogOut, ChevronRight,
    Mail, Calendar, Save, ShieldCheck
} from 'lucide-react';

export const ProfilePage: React.FC = () => {
    const { user, logout } = useAuth();
    const { toasts, addToast, removeToast } = useToast();

    // States for Modals
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
    const [isSecurityModalOpen, setIsSecurityModalOpen] = useState(false);
    const [loading, setLoading] = useState(false);

    // Form States
    const [profileForm, setProfileForm] = useState({ name: user?.name || '', email: user?.email || '' });
    const [passwordForm, setPasswordForm] = useState({ current: '', new: '', confirm: '' });

    const handleProfileUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            await authService.updateProfile(profileForm);
            addToast('success', 'Profil berhasil diperbarui. Silakan muat ulang halaman jika diperlukan.');
            setIsEditModalOpen(false);
        } catch (err: any) {
            addToast('error', err.response?.data?.message || 'Gagal memperbarui profil');
        } finally {
            setLoading(false);
        }
    };

    const handlePasswordChange = async (e: React.FormEvent) => {
        e.preventDefault();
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
        } catch (err: any) {
            addToast('error', err.response?.data?.message || 'Gagal mengubah kata sandi');
        } finally {
            setLoading(false);
        }
    };

    const menuItems = [
        { icon: User, label: 'Edit Profil', desc: 'Nama & Alamat Email', color: '#10b981', action: () => setIsEditModalOpen(true) },
        { icon: Key, label: 'Ganti Kata Sandi', desc: 'Perbarui sandi akses Anda', color: '#3b82f6', action: () => setIsPasswordModalOpen(true) },
        { icon: Shield, label: 'Keamanan Akun', desc: 'Keamanan & Autentikasi', color: '#6366f1', action: () => setIsSecurityModalOpen(true) },
    ];

    return (
        <div className="page-content animate-fade-in" style={{ maxWidth: 500, margin: '0 auto', padding: '24px 16px' }}>
            <ToastContainer toasts={toasts} removeToast={removeToast} />

            <div style={{ textAlign: 'center', marginBottom: 40 }}>
                <div style={{ position: 'relative', display: 'inline-block', marginBottom: 20 }}>
                    <div style={{
                        padding: 6, borderRadius: '40px',
                        background: 'linear-gradient(135deg, var(--primary) 0%, #059669 100%)',
                        boxShadow: '0 10px 25px rgba(22, 163, 74, 0.2)'
                    }}>
                        <Avatar name={user?.name || ''} size={90} style={{ fontSize: 32, border: '4px solid white' }} />
                    </div>
                </div>
                <h2 style={{ fontSize: 28, fontWeight: 900, color: 'var(--text-primary)', marginBottom: 6, letterSpacing: '-0.5px' }}>{user?.name}</h2>
                <div style={{
                    background: 'var(--primary-glow)', color: 'var(--primary)',
                    padding: '6px 16px', borderRadius: '14px',
                    fontSize: 12, fontWeight: 800, display: 'inline-block',
                    textTransform: 'uppercase', letterSpacing: '1px'
                }}>
                    {user?.role} ACCOUNT
                </div>
            </div>

            <div className="section-label" style={{ marginBottom: 12, paddingLeft: 8 }}>MENU AKUN</div>
            <div className="card" style={{ padding: 0, borderRadius: '28px', overflow: 'hidden', marginBottom: 32, border: '1px solid var(--border-light)' }}>
                {menuItems.map((item, i) => (
                    <button
                        key={i}
                        onClick={item.action}
                        className="premium-list-item"
                        style={{
                            padding: '20px', borderRadius: 0, border: 'none',
                            borderBottom: i < menuItems.length - 1 ? '1px solid var(--border-light)' : 'none',
                            display: 'flex', alignItems: 'center', gap: 16, textAlign: 'left', width: '100%',
                            background: 'white'
                        }}
                    >
                        <div style={{
                            width: 44, height: 44, borderRadius: '14px',
                            background: item.color + '15', color: item.color,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            flexShrink: 0
                        }}>
                            <item.icon size={22} />
                        </div>
                        <div style={{ flex: 1 }}>
                            <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-primary)' }}>{item.label}</div>
                            <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{item.desc}</div>
                        </div>
                        <ChevronRight size={20} style={{ color: 'var(--text-muted)', opacity: 0.5 }} />
                    </button>
                ))}
            </div>

            <div className="section-label" style={{ marginBottom: 12, paddingLeft: 8 }}>INFORMASI PENDAFTARAN</div>
            <div className="card" style={{ padding: 20, borderRadius: '28px', marginBottom: 32, border: '1px solid var(--border-light)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20 }}>
                    <div style={{ width: 40, height: 40, borderRadius: 12, background: 'var(--background)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>
                        <Mail size={18} />
                    </div>
                    <div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 800, textTransform: 'uppercase' }}>Email Utama</div>
                        <div style={{ fontSize: 15, fontWeight: 700 }}>{user?.email || '-'}</div>
                    </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    <div style={{ width: 40, height: 40, borderRadius: 12, background: 'var(--background)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>
                        <Calendar size={18} />
                    </div>
                    <div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 800, textTransform: 'uppercase' }}>Waktu Registrasi</div>
                        <div style={{ fontSize: 15, fontWeight: 700 }}>Aktif</div>
                    </div>
                </div>
            </div>

            <button
                onClick={logout}
                className="btn"
                style={{
                    width: '100%', padding: '18px', background: '#fff1f2', color: '#e11d48',
                    fontWeight: 800, borderRadius: '20px', gap: 12, border: '1px solid #ffe4e6',
                    marginBottom: 40, boxShadow: '0 4px 12px rgba(225, 29, 72, 0.05)'
                }}
            >
                <LogOut size={22} /> Keluar dari MyAlbana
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
                <form onSubmit={handlePasswordChange} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                    <div className="form-group">
                        <label className="section-label" style={{ marginBottom: 8, display: 'block' }}>Kata Sandi Saat Ini</label>
                        <input
                            className="form-input"
                            type="password"
                            value={passwordForm.current}
                            onChange={e => setPasswordForm(p => ({ ...p, current: e.target.value }))}
                            style={{ padding: '14px', borderRadius: '12px', background: 'var(--background)' }}
                            required
                        />
                    </div>
                    <div className="form-group">
                        <label className="section-label" style={{ marginBottom: 8, display: 'block' }}>Kata Sandi Baru</label>
                        <input
                            className="form-input"
                            type="password"
                            value={passwordForm.new}
                            onChange={e => setPasswordForm(p => ({ ...p, new: e.target.value }))}
                            style={{ padding: '14px', borderRadius: '12px', background: 'var(--background)' }}
                            required
                        />
                    </div>
                    <div className="form-group">
                        <label className="section-label" style={{ marginBottom: 8, display: 'block' }}>Konfirmasi Sandi Baru</label>
                        <input
                            className="form-input"
                            type="password"
                            value={passwordForm.confirm}
                            onChange={e => setPasswordForm(p => ({ ...p, confirm: e.target.value }))}
                            style={{ padding: '14px', borderRadius: '12px', background: 'var(--background)' }}
                            required
                        />
                    </div>
                    <button className="btn btn-primary" style={{ padding: 16, borderRadius: 14, marginTop: 10 }} disabled={loading}>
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
