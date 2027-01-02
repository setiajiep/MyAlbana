import { useEffect, useRef } from 'react';

const MAX_KEY_GAP_MS = 85;
const MIN_UID_LENGTH = 4;

function isEditableElement(el: Element | null): boolean {
    if (!el) return false;
    const tag = el.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
    return (el as HTMLElement).isContentEditable;
}

/**
 * Menangkap input cepat dari USB/HID RFID reader tanpa harus klik kolom input terlebih dahulu.
 * Otomatis mengabaikan ketikan saat fokus sedang berada di input/textarea/select/contentEditable.
 */
export function useRfidScannerListener(enabled: boolean, onScan: (uid: string) => void) {
    const onScanRef = useRef(onScan);
    const bufferRef = useRef('');
    const lastKeyTimeRef = useRef(0);
    const timerRef = useRef<number | null>(null);

    useEffect(() => {
        onScanRef.current = onScan;
    }, [onScan]);

    useEffect(() => {
        if (!enabled) {
            bufferRef.current = '';
            return;
        }

        const onKeyDown = (e: KeyboardEvent) => {
            if (e.ctrlKey || e.metaKey || e.altKey) return;
            if (isEditableElement(document.activeElement)) return;

            const now = Date.now();
            if (e.key === 'Enter') {
                const uid = bufferRef.current.trim();
                bufferRef.current = '';
                if (timerRef.current) window.clearTimeout(timerRef.current);
                if (uid.length >= MIN_UID_LENGTH) {
                    e.preventDefault();
                    onScanRef.current(uid);
                }
                return;
            }

            if (e.key.length === 1 && /^[a-zA-Z0-9]$/.test(e.key)) {
                if (now - lastKeyTimeRef.current > MAX_KEY_GAP_MS) {
                    bufferRef.current = '';
                }
                bufferRef.current += e.key;
                lastKeyTimeRef.current = now;

                if (timerRef.current) window.clearTimeout(timerRef.current);
                timerRef.current = window.setTimeout(() => {
                    bufferRef.current = '';
                }, 160);
            }
        };

        window.addEventListener('keydown', onKeyDown);
        return () => {
            window.removeEventListener('keydown', onKeyDown);
            if (timerRef.current) window.clearTimeout(timerRef.current);
        };
    }, [enabled]);
}
