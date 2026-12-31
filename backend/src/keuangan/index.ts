import { Hono } from 'hono';
import { eq } from 'drizzle-orm';
import type { Env } from '../types/env.d';
import { authMiddleware } from '../middleware/auth.middleware';
import { bridgeKeuanganAuth, requireFinanceWrite } from './lib/security';
import { getDb } from './lib/db';
import { logActivity } from './lib/audit';
import { ensureDailyStudentLogsTable, getWIBDateString, getWIBMonthString } from './lib/student';
import * as schema from './schema';

import categories from './modules/categories';
import transactions from './modules/transactions';
import consumptions from './modules/consumptions';
import reports from './modules/reports';
import wallets from './modules/wallets';
import budgets from './modules/budgets';
import studentLogs from './modules/student-logs';
import food from './modules/food';
import publicPortal from './modules/public';

export const keuanganPublicRoutes = publicPortal;

const keuangan = new Hono<{ Bindings: Env }>();

// Izinkan GET read-only thumbnail/nota agar tag <img> bekerja tanpa Authorization header
// (sama seperti perilaku Albana CashFlow eksisting)
keuangan.use('*', async (c, next) => {
  const path = c.req.path;
  if (
    c.req.method === 'GET' &&
    (path.includes('/wallets/budgets/attachment/') || path.includes('/transactions/receipt/'))
  ) {
    return next();
  }
  let authPassed = false;
  const authRes = await authMiddleware(c, async () => {
    authPassed = true;
  });
  if (!authPassed) {
    return authRes;
  }
  return bridgeKeuanganAuth(c, next);
});

// Info akses modul keuangan untuk frontend
keuangan.get('/me', (c) => {
  const payload = c.get('jwtPayload');
  return c.json({
    user: {
      sub: payload.sub,
      email: payload.email,
      roleId: payload.role,
      canWrite: payload.canWrite,
      myAlbanaUserId: payload.myAlbanaUserId,
    },
  });
});

// Bonus Integrasi: Ambil jumlah santri aktif langsung dari kelas aktif di myalbana-db
keuangan.get('/student-logs/myalbana-count', async (c) => {
  try {
    const row = await c.env.DB.prepare(
      "SELECT COUNT(DISTINCT ks.santri_id) as cnt FROM kelas_santri ks JOIN santri s ON s.id = ks.santri_id WHERE ks.status = 'aktif' AND s.status = 'aktif'"
    ).first<{ cnt: number }>();
    const totalSantriRow = await c.env.DB.prepare("SELECT COUNT(*) as cnt FROM santri WHERE status = 'aktif'")
      .first<{ cnt: number }>();
    return c.json({
      count: Number(row?.cnt ?? 0),
      totalSantriTable: Number(totalSantriRow?.cnt ?? 0),
      source: 'myalbana-db (kelas_santri aktif)',
      fetchedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error('Failed to read active santri count from myalbana-db:', err);
    return c.json({ error: 'Gagal membaca jumlah santri aktif dari MyAlbana' }, 500);
  }
});

// Bonus Integrasi: Sinkron jumlah santri aktif MyAlbana -> log HPP harian/bulanan albana-db
keuangan.post('/student-logs/sync-myalbana', requireFinanceWrite, async (c) => {
  try {
    const body = await c.req.json().catch(() => ({} as any));
    const date = typeof body?.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.date)
      ? body.date
      : getWIBDateString();
    const month = date.slice(0, 7);

    const row = await c.env.DB.prepare(
      "SELECT COUNT(DISTINCT ks.santri_id) as cnt FROM kelas_santri ks JOIN santri s ON s.id = ks.santri_id WHERE ks.status = 'aktif' AND s.status = 'aktif'"
    ).first<{ cnt: number }>();
    const countNum = Number(row?.cnt ?? 0);
    if (countNum <= 0) {
      return c.json({ error: 'Jumlah santri aktif MyAlbana kosong (0), sinkron dibatalkan' }, 400);
    }

    const payload = c.get('jwtPayload');
    const now = new Date().toISOString();
    const db = getDb(c.env.DB_KEUANGAN);
    await ensureDailyStudentLogsTable(c.env.DB_KEUANGAN);

    const existingDaily = await db.query.dailyStudentLogs.findFirst({
      where: eq(schema.dailyStudentLogs.date, date),
    });
    if (existingDaily) {
      await db.update(schema.dailyStudentLogs)
        .set({
          studentCount: countNum,
          note: 'Sinkron otomatis dari data santri aktif MyAlbana',
          createdBy: payload.sub,
          updatedAt: now,
        })
        .where(eq(schema.dailyStudentLogs.date, date));
    } else {
      await db.insert(schema.dailyStudentLogs).values({
        date,
        studentCount: countNum,
        note: 'Sinkron otomatis dari data santri aktif MyAlbana',
        createdBy: payload.sub,
        createdAt: now,
        updatedAt: now,
      });
    }

    const existingMonthly = await db.query.monthlyStudentLogs.findFirst({
      where: eq(schema.monthlyStudentLogs.month, month),
    });
    if (existingMonthly) {
      await db.update(schema.monthlyStudentLogs)
        .set({ studentCount: countNum, updatedAt: now })
        .where(eq(schema.monthlyStudentLogs.month, month));
    } else {
      await db.insert(schema.monthlyStudentLogs).values({
        month,
        studentCount: countNum,
        createdAt: now,
        updatedAt: now,
      });
    }

    if (month === getWIBMonthString() && c.env.KV_KEUANGAN) {
      await c.env.KV_KEUANGAN.put('active_students', countNum.toString());
    }

    await logActivity(db, payload.sub, 'SYNC_MYALBANA', 'daily_student_logs', date, {
      date,
      month,
      studentCount: countNum,
    });

    return c.json({ success: true, date, month, studentCount: countNum });
  } catch (err) {
    console.error('Failed to sync active santri count:', err);
    return c.json({ error: 'Gagal menyinkronkan jumlah santri aktif' }, 500);
  }
});

keuangan.route('/categories', categories);
keuangan.route('/transactions', transactions);
keuangan.route('/consumptions', consumptions);
keuangan.route('/reports', reports);
keuangan.route('/wallets', budgets);
keuangan.route('/wallets', wallets);
keuangan.route('/student-logs', studentLogs);
keuangan.route('/food', food);

export default keuangan;
