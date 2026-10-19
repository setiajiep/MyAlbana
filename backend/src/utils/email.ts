/**
 * Utility to send emails via MailChannels (integrated with Cloudflare Workers)
 */

interface SendEmailParams {
    to: string;
    toName?: string;
    subject: string;
    content: string;
    fromEmail?: string;
    fromName?: string;
}

export async function sendEmail({
    to,
    toName = 'User MyAlbana',
    subject,
    content,
    fromEmail = 'admin@ponpesburhanalbana.web.id',
    fromName = 'MyAlbana Support'
}: SendEmailParams) {
    try {
        const response = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${process?.env?.RESEND_API_KEY || 're_placeholder_resend_key'}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                from: `${fromName} <${fromEmail}>`,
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
