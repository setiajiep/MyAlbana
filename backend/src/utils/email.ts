/**
 * Utility to send emails via Resend API from Cloudflare Workers.
 * Credentials and sender identity must come from Worker env bindings (c.env).
 */

interface SendEmailParams {
    to: string;
    toName?: string;
    subject: string;
    content: string;
    fromEmail?: string;
    fromName?: string;
    apiKey?: string;
}

export async function sendEmail({
    to,
    subject,
    content,
    fromEmail,
    fromName = 'MyAlbana Support',
    apiKey
}: SendEmailParams): Promise<{ success: boolean; data?: unknown; error?: unknown }> {
    const resolvedApiKey = apiKey?.trim();
    const resolvedFromEmail = fromEmail?.trim();

    if (!resolvedApiKey) {
        console.warn('[Email] RESEND_API_KEY belum dikonfigurasi, pengiriman email dilewati.');
        return { success: false, error: 'RESEND_API_KEY belum dikonfigurasi' };
    }

    if (!resolvedFromEmail) {
        console.warn('[Email] EMAIL_FROM belum dikonfigurasi, pengiriman email dilewati.');
        return { success: false, error: 'EMAIL_FROM belum dikonfigurasi' };
    }

    try {
        const response = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${resolvedApiKey}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                from: `${fromName} <${resolvedFromEmail}>`,
                to: [to],
                subject: subject,
                html: content,
            }),
        });

        if (!response.ok) {
            const error = await response.text();
            console.error('Resend Error:', error);
            return { success: false, error };
        }

        const data = await response.json();
        return { success: true, data };
    } catch (err) {
        console.error('Failed to send email via Resend:', err);
        return { success: false, error: err };
    }
}
