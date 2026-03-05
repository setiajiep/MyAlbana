// JWT utility for Cloudflare Workers (Web Crypto API)
// HS256 implementation using Web Crypto

function base64UrlEncode(str: string): string {
    return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

function base64UrlDecode(str: string): string {
    str = str.replace(/-/g, '+').replace(/_/g, '/');
    while (str.length % 4) str += '=';
    return atob(str);
}

async function getKey(secret: string): Promise<CryptoKey> {
    const encoder = new TextEncoder();
    return crypto.subtle.importKey(
        'raw',
        encoder.encode(secret),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign', 'verify']
    );
}

export async function signJWT(payload: object, secret: string): Promise<string> {
    const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const body = base64UrlEncode(JSON.stringify(payload));
    const signingInput = `${header}.${body}`;

    const key = await getKey(secret);
    const encoder = new TextEncoder();
    const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(signingInput));
    const sigBase64 = base64UrlEncode(String.fromCharCode(...new Uint8Array(signature)));

    return `${signingInput}.${sigBase64}`;
}

export async function verifyJWT<T = unknown>(token: string, secret: string): Promise<T> {
    const parts = token.split('.');
    if (parts.length !== 3) throw new Error('Invalid token');

    const [header, body, sig] = parts;
    const signingInput = `${header}.${body}`;

    const key = await getKey(secret);
    const encoder = new TextEncoder();

    const sigBytes = Uint8Array.from(base64UrlDecode(sig), c => c.charCodeAt(0));
    const valid = await crypto.subtle.verify('HMAC', key, sigBytes, encoder.encode(signingInput));

    if (!valid) throw new Error('Invalid signature');

    const payload = JSON.parse(base64UrlDecode(body)) as T & { exp?: number };
    if (payload.exp && Date.now() / 1000 > payload.exp) {
        throw new Error('Token expired');
    }

    return payload;
}
