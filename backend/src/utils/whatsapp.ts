import type { Env } from '../types/env.d';

export function normalizeWaNumber(target?: string | null): string | null {
    const rawPhone = (target || '').replace(/\D/g, '');
    if (!rawPhone || rawPhone.length < 9) return null;
    if (rawPhone.startsWith('0')) return `62${rawPhone.slice(1)}`;
    if (rawPhone.startsWith('62')) return rawPhone;
    return `62${rawPhone}`;
}

export async function sendWaOtp(
    env: Env,
    target: string,
    message: string
): Promise<{ sent: boolean; error?: string }> {
    const url = env.WA_OTP_GATEWAY_URL || 'https://waapi.hsblink.web.id/send-otp';
    const token = env.WA_GATEWAY_TOKEN;
    if (!token) return { sent: false, error: 'WA_GATEWAY_TOKEN belum dikonfigurasi' };

    const normalized = normalizeWaNumber(target);
    if (!normalized) return { sent: false, error: 'Nomor WhatsApp tidak valid' };

    try {
        const resp = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify({
                target: normalized,
                message,
                session: 'otp',
            }),
        });
        const data = (await resp.json().catch(() => ({}))) as { status?: boolean; reason?: string };
        if (!resp.ok || !data?.status) {
            return { sent: false, error: data?.reason || `HTTP ${resp.status}` };
        }
        return { sent: true };
    } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal menghubungi WA OTP gateway';
        return { sent: false, error: msg };
    }
}
