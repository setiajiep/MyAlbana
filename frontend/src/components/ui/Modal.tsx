import React from 'react';
import { X } from 'lucide-react';

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    size?: 'sm' | 'md' | 'lg' | 'full';
    children: React.ReactNode;
    footer?: React.ReactNode;
}

export function Modal({ isOpen, onClose, title, size = 'md', children, footer }: ModalProps) {
    if (!isOpen) return null;

    return (
        <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
            <div className={`modal-content modal-${size}`}>
                <div className="modal-header">
                    <h3 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)' }}>{title}</h3>
                    <button
                        onClick={onClose}
                        style={{
                            background: 'none', border: 'none', cursor: 'pointer',
                            padding: 4, borderRadius: 4, color: 'var(--text-secondary)',
                        }}
                    >
                        <X size={20} />
                    </button>
                </div>
                <div className="modal-body">{children}</div>
                {footer && <div className="modal-footer">{footer}</div>}
            </div>
        </div>
    );
}

interface ConfirmDialogProps {
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    onCancel: () => void;
    confirmText?: string;
    confirmVariant?: 'primary' | 'danger';
    loading?: boolean;
}

export function ConfirmDialog({ isOpen, title, message, onConfirm, onCancel, confirmText = 'Konfirmasi', confirmVariant = 'danger', loading = false }: ConfirmDialogProps) {
    if (!isOpen) return null;
    return (
        <div className="modal-overlay">
            <div className="modal-content modal-sm">
                <div className="modal-header">
                    <h3 style={{ fontSize: 17, fontWeight: 700 }}>{title}</h3>
                </div>
                <div className="modal-body">
                    <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>{message}</p>
                </div>
                <div className="modal-footer">
                    <button className="btn btn-ghost btn-md" onClick={onCancel}>Batal</button>
                    <button className={`btn btn-${confirmVariant} btn-md`} onClick={onConfirm} disabled={loading}>
                        {loading ? <span className="spinner" /> : null}
                        {confirmText}
                    </button>
                </div>
            </div>
        </div>
    );
}
