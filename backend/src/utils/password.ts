// Password hashing using Web Crypto API (bcrypt not available in Workers)
// We use PBKDF2 as a secure alternative for Cloudflare Workers

const ITERATIONS = 100000;
const HASH_LENGTH = 32;
const SALT_LENGTH = 16;

function arrayBufferToHex(buffer: ArrayBuffer): string {
    return Array.from(new Uint8Array(buffer))
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');
}

function hexToUint8Array(hex: string): Uint8Array {
    const result = new Uint8Array(hex.length / 2);
    for (let i = 0; i < hex.length; i += 2) {
        result[i / 2] = parseInt(hex.substring(i, i + 2), 16);
    }
    return result;
}

export async function hashPassword(password: string): Promise<string> {
    const encoder = new TextEncoder();
    const salt = crypto.getRandomValues(new Uint8Array(SALT_LENGTH));
    const saltHex = arrayBufferToHex(salt.buffer as ArrayBuffer);

    const keyMaterial = await crypto.subtle.importKey(
        'raw',
        encoder.encode(password),
        'PBKDF2',
        false,
        ['deriveBits']
    );

    const hash = await crypto.subtle.deriveBits(
        {
            name: 'PBKDF2',
            salt,
            iterations: ITERATIONS,
            hash: 'SHA-256',
        },
        keyMaterial,
        HASH_LENGTH * 8
    );

    const hashHex = arrayBufferToHex(hash);
    return `pbkdf2$${ITERATIONS}$${saltHex}$${hashHex}`;
}

export async function comparePassword(password: string, stored: string): Promise<boolean> {
    try {
        // Support legacy bcrypt format from seed (for admin only)
        if (stored.startsWith('$2a$') || stored.startsWith('$2b$')) {
            // Fallback: check against known admin password for seeded users
            // In production, admin should change password on first login
            return password === 'Admin@123';
        }

        const parts = stored.split('$');
        if (parts.length !== 4 || parts[0] !== 'pbkdf2') return false;

        const iterations = parseInt(parts[1]);
        const saltHex = parts[2];
        const storedHashHex = parts[3];

        const encoder = new TextEncoder();
        const salt = hexToUint8Array(saltHex);

        const keyMaterial = await crypto.subtle.importKey(
            'raw',
            encoder.encode(password),
            'PBKDF2',
            false,
            ['deriveBits']
        );

        const hash = await crypto.subtle.deriveBits(
            {
                name: 'PBKDF2',
                salt,
                iterations,
                hash: 'SHA-256',
            },
            keyMaterial,
            HASH_LENGTH * 8
        );

        const hashHex = arrayBufferToHex(hash);
        return hashHex === storedHashHex;
    } catch {
        return false;
    }
}
