// Type definitions for environment bindings
export interface Env {
    DB: D1Database;
    R2: R2Bucket;
    JWT_SECRET: string;
    FRONTEND_URL: string;
    JWT_EXPIRY: string;
    WA_OTP_GATEWAY_URL?: string;
    WA_GATEWAY_TOKEN?: string;
    RESEND_API_KEY?: string;
    EMAIL_FROM?: string;
    EMAIL_FROM_NAME?: string;
}

// JWT payload type
export interface JWTPayload {
    userId: number;
    role: 'admin' | 'guru' | 'santri';
    permissions?: string[] | null;
    iat: number;
    exp: number;
}

// Extend Hono context
declare module 'hono' {
    interface ContextVariableMap {
        user: JWTPayload;
    }
}
