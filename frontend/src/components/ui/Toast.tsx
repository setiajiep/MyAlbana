import { CheckCircle, XCircle, Info, AlertTriangle, X } from 'lucide-react';
import type { Toast } from '../../hooks/useToast';

interface ToastContainerProps {
    toasts: Toast[];
    removeToast: (id: string) => void;
}

const ICONS = {
    success: <CheckCircle size={18} />,
    error: <XCircle size={18} />,
    info: <Info size={18} />,
    warning: <AlertTriangle size={18} />,
};

export function ToastContainer({ toasts, removeToast }: ToastContainerProps) {
    return (
        <div className="toast-container">
            {toasts.map(toast => (
                <div key={toast.id} className={`toast toast-${toast.type}`}>
                    {ICONS[toast.type]}
                    <span style={{ flex: 1 }}>{toast.message}</span>
                    <button
                        onClick={() => removeToast(toast.id)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', padding: 2 }}
                    >
                        <X size={14} />
                    </button>
                </div>
            ))}
        </div>
    );
}
