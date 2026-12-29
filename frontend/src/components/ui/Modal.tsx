import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    size?: 'sm' | 'md' | 'lg' | 'full';
    children: React.ReactNode;
    footer?: React.ReactNode;
}

interface WindowWithModalFlags extends Window {
    __albanaModalJustPopped?: boolean;
    __albanaClosingModal?: boolean;
}

export function Modal({ isOpen, onClose, title, size = 'md', children, footer }: ModalProps) {
    const onCloseRef = useRef(onClose);
    useEffect(() => {
        onCloseRef.current = onClose;
    }, [onClose]);
    const pushedRef = useRef(false);

    useEffect(() => {
        if (!isOpen) return;

        window.history.pushState({ __albanaModal: true }, '');
        pushedRef.current = true;

        const handlePop = () => {
            if (pushedRef.current) {
                pushedRef.current = false;
                (window as WindowWithModalFlags).__albanaModalJustPopped = true;
                onCloseRef.current();
            }
        };

        window.addEventListener('popstate', handlePop, { capture: true });
        return () => {
            window.removeEventListener('popstate', handlePop, { capture: true });
            if (pushedRef.current) {
                pushedRef.current = false;
                (window as WindowWithModalFlags).__albanaClosingModal = true;
                window.history.back();
            }
        };
    }, [isOpen]);

    if (!isOpen) return null;

    return createPortal(
        <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
            <div className={`modal-content modal-${size}`}>
                <div className="modal-header">
                    <h3>{title}</h3>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Tutup"
                        className="btn-ghost"
                        style={{ width: 44, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 10 }}
                    >
                        <X size={20} />
                    </button>
                </div>
                <div className="modal-body">{children}</div>
                {footer && <div className="modal-footer">{footer}</div>}
            </div>
        </div>,
        document.body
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
    return createPortal(
        <div className="modal-overlay">
            <div className="modal-content modal-sm">
                <div className="modal-header">
                    <h3>{title}</h3>
                </div>
                <div className="modal-body">
                    <p className="text-secondary" style={{ fontSize: '14px' }}>{message}</p>
                </div>
                <div className="modal-footer">
                    <button className="btn btn-ghost btn-md" onClick={onCancel}>Batal</button>
                    <button className={`btn btn-${confirmVariant} btn-md`} onClick={onConfirm} disabled={loading}>
                        {loading ? <span className="spinner" /> : null}
                        {confirmText}
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
}
