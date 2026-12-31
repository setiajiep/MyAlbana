import { Hono } from 'hono';
import { getDb, type Bindings } from '../lib/db';
import * as schema from '../schema';
import { desc } from 'drizzle-orm';
import { logActivity } from '../lib/audit';
import { requireFinanceWrite } from '../lib/security';

const consumptions = new Hono<{ Bindings: Bindings }>();

consumptions.get('/', async (c) => {
  const db = getDb(c.env.DB_KEUANGAN);
  const result = await db.query.dailyConsumptions.findMany({
    orderBy: [desc(schema.dailyConsumptions.date)],
    limit: 100,
  });
  return c.json(result);
});

consumptions.post('/', requireFinanceWrite, async (c) => {
  const body = await c.req.json();
  const db = getDb(c.env.DB_KEUANGAN);
  const payload = c.get('jwtPayload' as any);

  const newRecord = {
    date: body.date,
    transactionId: body.transactionId ? Number(body.transactionId) : null,
    itemName: body.itemName,
    allocatedAmount: Number(body.allocatedAmount) || 0,
    note: body.note || null,
    createdBy: payload?.sub || 'system',
  };

  const [inserted] = await db.insert(schema.dailyConsumptions).values(newRecord).returning();
  await logActivity(c.env.DB_KEUANGAN, payload?.sub || 'system', 'CREATE', 'daily_consumptions', inserted?.id, body);
  return c.json(inserted || newRecord, 201);
});

// Split allocation for inventory purchases across multiple days
consumptions.post('/split', requireFinanceWrite, async (c) => {
  const body = await c.req.json();
  const db = getDb(c.env.DB_KEUANGAN);
  const payload = c.get('jwtPayload' as any);

  const transactionId = body.transactionId ? Number(body.transactionId) : null;
  const days = Math.max(1, Number(body.days) || 1);
  const totalAmount = Math.round(Number(body.totalAmount) || 0);
  const itemName = body.itemName || 'Alokasi Konsumsi';
  const startDateStr = body.startDate || new Date().toISOString().split('T')[0];

  const baseAllocated = Math.floor(totalAmount / days);
  const remainder = totalAmount - (baseAllocated * days);

  const records = [];
  const baseDate = new Date(startDateStr);

  for (let i = 0; i < days; i++) {
    const d = new Date(baseDate);
    d.setDate(d.getDate() + i);
    const dayAmount = baseAllocated + (i < remainder ? 1 : 0);

    records.push({
      date: d.toISOString().split('T')[0],
      transactionId,
      itemName,
      allocatedAmount: dayAmount,
      note: body.note || (days > 1 ? `Alokasi hari ke-${i + 1} dari ${days}` : null),
      createdBy: payload?.sub || 'system',
    });
  }

  await db.insert(schema.dailyConsumptions).values(records);
  await logActivity(c.env.DB_KEUANGAN, payload?.sub || 'system', 'SPLIT', 'daily_consumptions', transactionId ? String(transactionId) : null, body);

  return c.json({ success: true, count: records.length, records }, 201);
});

export default consumptions;
