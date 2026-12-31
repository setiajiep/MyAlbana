import { createMiddleware } from 'hono/factory';
import type { Env, JWTPayload } from '../../types/env.d';
import { isLimitedAdmin } from '../../middleware/auth.middleware';

export function hasKeuanganRead(user: JWTPayload | undefined): boolean {
  if (!user || user.role !== 'admin') return false;
  if (!isLimitedAdmin(user)) return true;
  return user.permissions!.includes('keuangan') || user.permissions!.includes('keuangan_view');
}

export function hasKeuanganWrite(user: JWTPayload | undefined): boolean {
  if (!user || user.role !== 'admin') return false;
  if (!isLimitedAdmin(user)) return true;
  return user.permissions!.includes('keuangan');
}

// Middleware dipasang setelah authMiddleware MyAlbana
export const bridgeKeuanganAuth = createMiddleware<{ Bindings: Env }>(async (c, next) => {
  const user = c.get('user');
  if (!hasKeuanganRead(user)) {
    return c.json({ error: 'Akses ditolak: Izin modul Keuangan diperlukan' }, 403);
  }

  const canWrite = hasKeuanganWrite(user);
  // Bentuk payload kompatibel dengan modul Albana CashFlow eksisting
  // Simpan identitas MyAlbana untuk audit_logs & created_by
  let displayEmail = '';
  let sub = `myalbana:${user.userId}`;
  try {
    const row = await c.env.DB.prepare('SELECT name, email FROM users WHERE id = ?')
      .bind(user.userId)
      .first<{ name: string; email: string }>();
    if (row) {
      displayEmail = row.email || '';
      sub = `myalbana:${user.userId}:${row.name || row.email}`;
    }
  } catch {
    // Fallback ke myalbana:<id> bila query nama gagal
  }

  c.set('jwtPayload', {
    sub,
    email: displayEmail,
    role: canWrite ? 'admin' : 'viewer',
    canWrite,
    myAlbanaUserId: user.userId,
  });

  await next();
});

export const requireAdmin = async (c: any, next: any) => {
  const user = c.get('user') as JWTPayload | undefined;
  if (!user || user.role !== 'admin' || !hasKeuanganWrite(user)) {
    return c.json({ error: 'Akses ditolak: Hanya Admin Keuangan yang berwenang' }, 403);
  }
  return next();
};

export const requireFinanceWrite = async (c: any, next: any) => {
  const user = c.get('user') as JWTPayload | undefined;
  if (!hasKeuanganWrite(user)) {
    return c.json({ error: 'Akses ditolak: Peran Anda hanya memiliki izin baca (read-only) Keuangan' }, 403);
  }
  return next();
};
