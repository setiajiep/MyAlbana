import { Hono } from 'hono';
import { getDb, type Bindings } from '../lib/db';
import * as schema from '../schema';
import { eq, sql, desc } from 'drizzle-orm';
import { getWIBMonthString, ensureStudentCountForMonth, ensureDailyStudentLogsTable } from '../lib/student';
import { logActivity } from '../lib/audit';
import { requireFinanceWrite } from '../lib/security';

const reports = new Hono<{ Bindings: Bindings }>();

// Cash Flow Summary
reports.get('/cash-flow', async (c) => {
  const db = getDb(c.env.DB_KEUANGAN);
  const startDate = c.req.query('startDate');
  const endDate = c.req.query('endDate');

  let conditions = sql`${schema.transactions.deletedAt} is null and ${schema.transactions.categoryId} not in ('MUTASI_KELUAR', 'MUTASI_MASUK', 'IN_TRANSFER', 'OUT_TRANSFER', 'PENYESUAIAN_MASUK', 'PENYESUAIAN_KELUAR')`;
  if (startDate && endDate) {
    conditions = sql`${schema.transactions.deletedAt} is null and ${schema.transactions.categoryId} not in ('MUTASI_KELUAR', 'MUTASI_MASUK', 'IN_TRANSFER', 'OUT_TRANSFER', 'PENYESUAIAN_MASUK', 'PENYESUAIAN_KELUAR') and ${schema.transactions.date} >= ${startDate} and ${schema.transactions.date} <= ${endDate}`;
  }

  const result = await db.select({
    type: schema.categories.type,
    total: sql<number>`sum(${schema.transactions.amount})`,
  })
  .from(schema.transactions)
  .innerJoin(schema.categories, eq(schema.transactions.categoryId, schema.categories.id))
  .where(conditions)
  .groupBy(schema.categories.type);

  // Dynamically resolve kitchen and bendahara wallets
  const allWallets = await db.query.wallets.findMany({
    where: eq(schema.wallets.isActive, true),
  });

  const kitchenWalletIds = allWallets
    .filter(w => w.id === 'petugas_dapur_1779030069109' || w.name.toUpperCase().includes('DAPUR'))
    .map(w => w.id);
  const kitchenWalletCondition = kitchenWalletIds.length > 0
    ? sql`${schema.transactions.walletId} in (${sql.join(kitchenWalletIds.map(id => sql`${id}`), sql`, `)})`
    : sql`${schema.transactions.walletId} = 'petugas_dapur_1779030069109'`;

  const bendaharaWalletIds = allWallets
    .filter(w => w.id === 'bendahara_pondok_1779032698655' || w.name.toUpperCase().includes('BENDAHARA'))
    .map(w => w.id);
  const bendaharaWalletCondition = bendaharaWalletIds.length > 0
    ? sql`${schema.transactions.walletId} in (${sql.join(bendaharaWalletIds.map(id => sql`${id}`), sql`, `)})`
    : sql`${schema.transactions.walletId} = 'bendahara_pondok_1779032698655'`;

  // Calculate Kitchen Expense
  let kitchenConditions = sql`${schema.transactions.deletedAt} is null and ${kitchenWalletCondition} and ${schema.categories.type} = 'EXPENSE' and ${schema.transactions.categoryId} not in ('OUT_TRANSFER', 'IN_TRANSFER', 'MUTASI_KELUAR', 'MUTASI_MASUK')`;
  if (startDate && endDate) {
    kitchenConditions = sql`${schema.transactions.deletedAt} is null and ${kitchenWalletCondition} and ${schema.categories.type} = 'EXPENSE' and ${schema.transactions.categoryId} not in ('OUT_TRANSFER', 'IN_TRANSFER', 'MUTASI_KELUAR', 'MUTASI_MASUK') and ${schema.transactions.date} >= ${startDate} and ${schema.transactions.date} <= ${endDate}`;
  }

  const kitchenResult = await db.select({
    total: sql<number>`sum(${schema.transactions.amount})`,
  })
  .from(schema.transactions)
  .innerJoin(schema.categories, eq(schema.transactions.categoryId, schema.categories.id))
  .where(kitchenConditions);

  const kitchenExpense = kitchenResult[0]?.total || 0;

  // Calculate Bendahara Expense
  let bendaharaConditions = sql`${schema.transactions.deletedAt} is null and ${bendaharaWalletCondition} and ${schema.categories.type} = 'EXPENSE' and ${schema.transactions.categoryId} not in ('OUT_TRANSFER', 'IN_TRANSFER', 'MUTASI_KELUAR', 'MUTASI_MASUK')`;
  if (startDate && endDate) {
    bendaharaConditions = sql`${schema.transactions.deletedAt} is null and ${bendaharaWalletCondition} and ${schema.categories.type} = 'EXPENSE' and ${schema.transactions.categoryId} not in ('OUT_TRANSFER', 'IN_TRANSFER', 'MUTASI_KELUAR', 'MUTASI_MASUK') and ${schema.transactions.date} >= ${startDate} and ${schema.transactions.date} <= ${endDate}`;
  }

  const bendaharaResult = await db.select({
    total: sql<number>`sum(${schema.transactions.amount})`,
  })
  .from(schema.transactions)
  .innerJoin(schema.categories, eq(schema.transactions.categoryId, schema.categories.id))
  .where(bendaharaConditions);

  const bendaharaExpense = bendaharaResult[0]?.total || 0;

  return c.json([
    ...result,
    { type: 'KITCHEN_EXPENSE', total: kitchenExpense },
    { type: 'BENDAHARA_EXPENSE', total: bendaharaExpense }
  ]);
});

// Daily Consumption & HPP
reports.get('/daily-consumption', async (c) => {
  const db = getDb(c.env.DB_KEUANGAN);
  await ensureDailyStudentLogsTable(c.env.DB_KEUANGAN);
  const globalStudentCount = parseInt((c.env.KV_KEUANGAN ? await c.env.KV_KEUANGAN.get('active_students') : null) || '200');
  const startDate = c.req.query('startDate');
  const endDate = c.req.query('endDate');

  let conditions = sql`1=1`;
  if (startDate && endDate) {
    conditions = sql`${schema.dailyConsumptions.date} >= ${startDate} and ${schema.dailyConsumptions.date} <= ${endDate}`;
  }

  let query = db.select({
    date: schema.dailyConsumptions.date,
    totalAmount: sql<number>`sum(${schema.dailyConsumptions.allocatedAmount})`,
  })
  .from(schema.dailyConsumptions)
  .where(conditions)
  .groupBy(schema.dailyConsumptions.date)
  .orderBy(desc(schema.dailyConsumptions.date));

  // If no date range filter is provided, default to a limit of 30 days to avoid long lists
  if (!startDate || !endDate) {
    query = query.limit(30) as any;
  }

  const dailyStats = await query;

  // Get all daily student logs for exact daily mapping
  const dailyLogs = await db.select().from(schema.dailyStudentLogs);
  const dailyLogMap: Record<string, number> = {};
  dailyLogs.forEach(l => {
    dailyLogMap[l.date] = l.studentCount;
  });

  // Get all monthly student logs for mapping
  const logs = await db.select().from(schema.monthlyStudentLogs);
  const logMap: Record<string, number> = {};
  logs.forEach(l => {
    logMap[l.month] = l.studentCount;
  });

  // Ensure current month is initialized
  const currentMonthStr = getWIBMonthString();
  if (!logMap[currentMonthStr]) {
    const currentCount = await ensureStudentCountForMonth(db, c.env.KV_KEUANGAN, currentMonthStr);
    logMap[currentMonthStr] = currentCount;
  }

  const statsWithHPP = dailyStats.map(stat => {
    const monthStr = stat.date.substring(0, 7); // Format: YYYY-MM
    const studentCount = dailyLogMap[stat.date] || logMap[monthStr] || logMap[currentMonthStr] || globalStudentCount;
    return {
      ...stat,
      hppPerSantri: studentCount > 0 ? stat.totalAmount / studentCount : 0,
      studentCount,
    };
  });

  return c.json(statsWithHPP);
});

// Update Student Count (Backward compatibility + Update Database)
reports.post('/student-count', requireFinanceWrite, async (c) => {
  const { count } = await c.req.json();
  const db = getDb(c.env.DB_KEUANGAN);
  const payload = c.get('jwtPayload') as any;
  const currentMonthStr = getWIBMonthString();

  // 1. Update KV
  if (c.env.KV_KEUANGAN) {
    await c.env.KV_KEUANGAN.put('active_students', count.toString());
  }

  // 2. Update Database for current month
  const countNum = parseInt(count);
  const existing = await db.query.monthlyStudentLogs.findFirst({
    where: eq(schema.monthlyStudentLogs.month, currentMonthStr),
  });

  if (existing) {
    await db.update(schema.monthlyStudentLogs)
      .set({
        studentCount: countNum,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(schema.monthlyStudentLogs.month, currentMonthStr));
  } else {
    await db.insert(schema.monthlyStudentLogs).values({
      month: currentMonthStr,
      studentCount: countNum,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  }

  // 3. Log Activity
  await logActivity(
    c.env.DB_KEUANGAN,
    payload?.sub || 'system',
    existing ? 'UPDATE' : 'CREATE',
    'student_logs',
    currentMonthStr,
    { month: currentMonthStr, studentCount: countNum }
  );

  return c.json({ success: true, count: countNum });
});

// Monthly totals per category for the last 6 months
reports.get('/monthly-categories', async (c) => {
  const cacheKey = 'monthly_categories_cache';
  
  // Try checking KV cache first
  try {
    const cached = c.env.KV_KEUANGAN ? await c.env.KV_KEUANGAN.get(cacheKey) : null;
    if (cached) {
      return c.json(JSON.parse(cached));
    }
  } catch (err) {
    console.error('Failed to get from KV cache', err);
  }

  const db = getDb(c.env.DB_KEUANGAN);
  
  // Calculate date of 6 months ago (including current month)
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
  sixMonthsAgo.setDate(1);
  const startDateStr = sixMonthsAgo.toLocaleDateString('sv').split(' ')[0];

  const result = await db.select({
    month: sql<string>`strftime('%Y-%m', ${schema.transactions.date})`,
    categoryId: schema.transactions.categoryId,
    categoryName: schema.categories.name,
    categoryType: schema.categories.type,
    total: sql<number>`sum(${schema.transactions.amount})`,
  })
  .from(schema.transactions)
  .innerJoin(schema.categories, eq(schema.transactions.categoryId, schema.categories.id))
  .where(sql`${schema.transactions.deletedAt} is null and ${schema.transactions.categoryId} not in ('MUTASI_KELUAR', 'MUTASI_MASUK') and ${schema.transactions.date} >= ${startDateStr}`)
  .groupBy(
    sql`strftime('%Y-%m', ${schema.transactions.date})`, 
    schema.transactions.categoryId,
    schema.categories.name,
    schema.categories.type
  )
  .orderBy(sql`strftime('%Y-%m', ${schema.transactions.date})`);

  // Save to KV cache to make future queries instant
  try {
    if (c.env.KV_KEUANGAN) {
      await c.env.KV_KEUANGAN.put(cacheKey, JSON.stringify(result));
    }
  } catch (err) {
    console.error('Failed to set KV cache', err);
  }

  return c.json(result);
});

export default reports;

