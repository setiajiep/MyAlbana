import { Hono } from 'hono';
import { getDb, type Bindings } from '../lib/db';
import * as schema from '../schema';
import { eq, isNull, desc, sql } from 'drizzle-orm';

const publicPortal = new Hono<{ Bindings: Bindings }>();

// Public summary with 5-minute KV caching for donors and public transparency portal
publicPortal.get('/summary', async (c) => {
  const cacheKey = 'public_summary_cache';

  // Check KV cache
  try {
    if (c.env.KV_KEUANGAN) {
      const cached = await c.env.KV_KEUANGAN.get(cacheKey);
      if (cached) {
        return c.json(JSON.parse(cached));
      }
    }
  } catch (err) {
    console.error('Failed to get from KV cache', err);
  }

  const db = getDb(c.env.DB_KEUANGAN);

  // Exclude transfers / mutations from public cash flow calculation
  const cashFlowResult = await db.select({
    type: schema.categories.type,
    total: sql<number>`sum(${schema.transactions.amount})`,
  })
  .from(schema.transactions)
  .innerJoin(schema.categories, eq(schema.transactions.categoryId, schema.categories.id))
  .where(sql`${schema.transactions.deletedAt} is null and ${schema.transactions.categoryId} not in ('MUTASI_KELUAR', 'MUTASI_MASUK', 'IN_TRANSFER', 'OUT_TRANSFER', 'PENYESUAIAN_MASUK', 'PENYESUAIAN_KELUAR')`)
  .groupBy(schema.categories.type);

  // Get last 5 non-deleted transactions with categories
  const lastTransactions = await db.query.transactions.findMany({
    where: sql`${schema.transactions.deletedAt} is null and ${schema.transactions.categoryId} not in ('MUTASI_KELUAR', 'MUTASI_MASUK', 'IN_TRANSFER', 'OUT_TRANSFER', 'PENYESUAIAN_MASUK', 'PENYESUAIAN_KELUAR')`,
    with: {
      category: true,
    },
    orderBy: [desc(schema.transactions.date), desc(schema.transactions.createdAt)],
    limit: 5,
  });

  const responseData = {
    cashFlow: cashFlowResult.map(r => ({ type: r.type, total: Number(r.total) || 0 })),
    lastTransactions,
  };

  // Cache in KV for 5 minutes (300 seconds)
  try {
    if (c.env.KV_KEUANGAN) {
      await c.env.KV_KEUANGAN.put(cacheKey, JSON.stringify(responseData), { expirationTtl: 300 });
    }
  } catch (err) {
    console.error('Failed to set KV cache', err);
  }

  return c.json(responseData);
});

publicPortal.get('/stats', async (c) => {
  const db = getDb(c.env.DB_KEUANGAN);
  const walletsList = await db.query.wallets.findMany({
    where: eq(schema.wallets.isActive, true),
  });
  const recentTx = await db.query.transactions.findMany({
    where: sql`${schema.transactions.deletedAt} is null and ${schema.transactions.categoryId} not in ('MUTASI_KELUAR', 'MUTASI_MASUK', 'IN_TRANSFER', 'OUT_TRANSFER', 'PENYESUAIAN_MASUK', 'PENYESUAIAN_KELUAR')`,
    with: {
      category: true,
      wallet: true,
    },
    orderBy: [desc(schema.transactions.date), desc(schema.transactions.createdAt)],
    limit: 10,
  });

  const totalBalance = walletsList.reduce((acc: number, w: any) => acc + (Number(w.balance) || 0), 0);

  return c.json({
    totalBalance,
    wallets: walletsList.map((w: any) => ({ name: w.name, balance: w.balance })),
    recentTransactions: recentTx.map(t => ({
      id: t.id,
      date: t.date,
      amount: t.amount,
      note: t.note,
      category: t.category ? { id: t.category.id, name: t.category.name, type: t.category.type } : null,
      wallet: t.wallet ? { name: t.wallet.name } : null,
    })),
  });
});

export default publicPortal;
