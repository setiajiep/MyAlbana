// Type definitions for environment bindings
export interface Env {
    DB: D1Database;
    R2: R2Bucket;
    JWT_SECRET: string;
    FRONTEND_URL: string;
    JWT_EXPIRY: string;
}

// JWT payload type
export interface JWTPayload {
    userId: number;
    role: 'admin' | 'guru' | 'santri';
    iat: number;
    exp: number;
}

// Extend Hono context
declare module 'hono' {
    interface ContextVariableMap {
        user: JWTPayload;
    }
}
