import { Hono } from 'hono';
import { getDb, type Bindings } from '../lib/db';
import * as schema from '../schema';
import { eq, desc, isNull, sql, and } from 'drizzle-orm';
import { uploadToR2 } from '../lib/r2';
import { logActivity } from '../lib/audit';
import { requireFinanceWrite } from '../lib/security';

const transactions = new Hono<{ Bindings: Bindings }>();

let foodTablesChecked = false;

async function ensureFoodTables(d1: any) {
  if (foodTablesChecked) return;
  try {
    await d1.prepare(`
      CREATE TABLE IF NOT EXISTS food_items (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        category TEXT NOT NULL DEFAULT 'LAUK',
        unit TEXT NOT NULL DEFAULT 'kg',
        is_active INTEGER DEFAULT 1,
        created_at TEXT
      )
    `).run();

    await d1.prepare(`
      CREATE TABLE IF NOT EXISTS food_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        date TEXT NOT NULL,
        food_item_id TEXT NOT NULL,
        qty REAL NOT NULL,
        unit TEXT NOT NULL,
        cost INTEGER DEFAULT 0,
        transaction_id INTEGER,
        note TEXT,
        created_by TEXT NOT NULL,
        created_at TEXT
      )
    `).run();
    foodTablesChecked = true;
  } catch (err) {
    console.error('Error ensuring food tables:', err);
  }
}

async function saveTransactionItems(db: any, d1: any, transactionId: number, date: string, items: any[], userId: string) {
  if (!Array.isArray(items) || items.length === 0) return;
  await ensureFoodTables(d1);

  for (const item of items) {
    if (!item.name && !item.foodItemId) continue;
    let foodItemId = item.foodItemId;

    if (!foodItemId && item.name) {
      const cleanName = item.name.trim();
      const existing = await db.query.foodItems.findFirst({
        where: sql`lower(${schema.foodItems.name}) = lower(${cleanName})`
      });
      if (existing) {
        foodItemId = existing.id;
      } else {
        foodItemId = `item_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        await db.insert(schema.foodItems).values({
          id: foodItemId,
          name: cleanName,
          category: item.category || 'LAINNYA',
          unit: item.unit || 'kg',
          isActive: true,
          createdAt: new Date().toISOString(),
        });
      }
    }

    if (foodItemId) {
      await db.insert(schema.foodLogs).values({
        date,
        foodItemId,
        qty: Number(item.qty || 1),
        unit: item.unit || 'kg',
        cost: Math.round(Number(item.cost || 0)),
        transactionId,
        note: item.note || null,
        createdBy: userId || 'system',
        createdAt: new Date().toISOString(),
      });
    }
  }
}

// List all transactions (only non-deleted)
transactions.get('/', async (c) => {
  const db = getDb(c.env.DB_KEUANGAN);
  const startDate = c.req.query('startDate');
  const endDate = c.req.query('endDate');
  const walletId = c.req.query('walletId');
  const limitStr = c.req.query('limit');
  const limit = limitStr ? parseInt(limitStr, 10) : 500;

  const conditions = [isNull(schema.transactions.deletedAt)];
  if (startDate && endDate) {
    conditions.push(sql`${schema.transactions.date} >= ${startDate}`);
    conditions.push(sql`${schema.transactions.date} <= ${endDate}`);
  } else if (startDate) {
    conditions.push(sql`${schema.transactions.date} >= ${startDate}`);
  } else if (endDate) {
    conditions.push(sql`${schema.transactions.date} <= ${endDate}`);
  }

  if (walletId) {
    conditions.push(eq(schema.transactions.walletId, walletId));
  }

  const result = await db.query.transactions.findMany({
    where: and(...conditions),
    with: {
      category: true,
      wallet: true,
      foodLogs: {
        with: {
          foodItem: true,
        },
      },
    },
    orderBy: [desc(schema.transactions.id), desc(schema.transactions.createdAt)],
    limit: limit,
  });
  return c.json(result);
});

// Create transaction
transactions.post('/', requireFinanceWrite, async (c) => {
  const body = await c.req.json();
  const db = getDb(c.env.DB_KEUANGAN);
  const payload = c.get('jwtPayload') as any;

  const rawAmount = Number(body.amount);
  const txAmount = Math.round(rawAmount);
  if (!body.date || !body.categoryId || !Number.isFinite(rawAmount) || txAmount <= 0) {
    return c.json({ error: 'Tanggal, kategori, dan nominal (> 0) wajib valid' }, 400);
  }

  try {
    const category = await db.query.categories.findFirst({
      where: eq(schema.categories.id, body.categoryId)
    });

    const insertTxQuery = db.insert(schema.transactions).values({
      date: body.date,
      categoryId: body.categoryId,
      walletId: body.walletId,
      amount: txAmount,
      receiptKey: body.receiptKey,
      note: body.note,
      source: body.source || 'web',
      createdBy: payload.sub,
    }).returning();

    let createdTx: any;
    if (body.walletId && category) {
      const adjustment = category.type === 'INCOME' ? txAmount : -txAmount;
      const [insertedRows] = await db.batch([
        insertTxQuery,
        db.update(schema.wallets)
          .set({ balance: sql`balance + ${adjustment}` })
          .where(eq(schema.wallets.id, body.walletId)),
      ]);
      createdTx = insertedRows[0];
    } else {
      const insertedRows = await insertTxQuery;
      createdTx = insertedRows[0];
    }

    // Save item breakdown if present
    if (body.items && Array.isArray(body.items) && body.items.length > 0) {
      await saveTransactionItems(db, c.env.DB_KEUANGAN, createdTx.id, body.date, body.items, payload.sub);
    }

    await logActivity(c.env.DB_KEUANGAN, payload.sub, 'CREATE', 'transactions', createdTx.id.toString(), body);

    try {
      await c.env.KV_KEUANGAN.delete('monthly_categories_cache');
    } catch (err) {
      console.error('Failed to invalidate KV cache', err);
    }

    return c.json(createdTx, 201);
  } catch (err: any) {
    return c.json({ error: err.message }, 400);
  }
});

// Soft Delete & Clean up consumptions & food logs
transactions.delete('/:id', requireFinanceWrite, async (c) => {
  const idStr = c.req.param('id');
  const id = parseInt(idStr);
  const db = getDb(c.env.DB_KEUANGAN);
  const payload = c.get('jwtPayload') as any;

  const tx = await db.query.transactions.findFirst({
    where: eq(schema.transactions.id, id),
    with: { category: true }
  });

  if (tx && !tx.deletedAt) {
    await ensureFoodTables(c.env.DB_KEUANGAN);
    const nowIso = new Date().toISOString();
    const batchOps: any[] = [
      db.update(schema.transactions)
        .set({ deletedAt: nowIso })
        .where(eq(schema.transactions.id, id)),
      db.delete(schema.dailyConsumptions)
        .where(eq(schema.dailyConsumptions.transactionId, id)),
      db.delete(schema.foodLogs)
        .where(eq(schema.foodLogs.transactionId, id)),
    ];

    if (tx.walletId && tx.category) {
      const adjustment = tx.category.type === 'INCOME' ? -tx.amount : tx.amount;
      batchOps.push(
        db.update(schema.wallets)
          .set({ balance: sql`balance + ${adjustment}` })
          .where(eq(schema.wallets.id, tx.walletId))
      );
    }

    // Cascade delete counterpart transfer transaction if applicable
    if (tx.category && (tx.categoryId === 'MUTASI_KELUAR' || tx.categoryId === 'MUTASI_MASUK') && tx.note) {
      const match = tx.note.match(/^\[TRF-[A-Z0-9]+\]/);
      if (match) {
        const token = match[0];
        const counterparts = await db.query.transactions.findMany({
          where: and(
            isNull(schema.transactions.deletedAt),
            sql`${schema.transactions.note} like ${token + '%'}`
          ),
          with: { category: true }
        });

        for (const cp of counterparts) {
          if (cp.id !== id) {
            batchOps.push(
              db.update(schema.transactions)
                .set({ deletedAt: nowIso })
                .where(eq(schema.transactions.id, cp.id))
            );
            if (cp.walletId && cp.category) {
              const cpAdj = cp.category.type === 'INCOME' ? -cp.amount : cp.amount;
              batchOps.push(
                db.update(schema.wallets)
                  .set({ balance: sql`balance + ${cpAdj}` })
                  .where(eq(schema.wallets.id, cp.walletId))
              );
            }
          }
        }
      }
    }

    await db.batch(batchOps as [any, ...any[]]);

    await logActivity(c.env.DB_KEUANGAN, payload.sub, 'DELETE', 'transactions', idStr);

    try {
      await c.env.KV_KEUANGAN.delete('monthly_categories_cache');
    } catch (err) {
      console.error('Failed to invalidate KV cache', err);
    }
  }

  return c.json({ success: true });
});

// Update Transaction (Edit)
transactions.put('/:id', requireFinanceWrite, async (c) => {
  const idStr = c.req.param('id');
  const id = parseInt(idStr);
  const body = await c.req.json();
  const db = getDb(c.env.DB_KEUANGAN);
  const payload = c.get('jwtPayload') as any;

  const rawAmount = Number(body.amount);
  const newAmount = Math.round(rawAmount);
  if (!body.date || !body.categoryId || !Number.isFinite(rawAmount) || newAmount <= 0) {
    return c.json({ error: 'Tanggal, kategori, dan nominal (> 0) wajib valid' }, 400);
  }

  try {
    // 1. Fetch old transaction & new category
    const oldTx = await db.query.transactions.findFirst({
      where: eq(schema.transactions.id, id),
      with: { category: true }
    });

    if (!oldTx || oldTx.deletedAt) {
      return c.json({ error: 'Transaksi tidak ditemukan' }, 404);
    }

    const newCategory = await db.query.categories.findFirst({
      where: eq(schema.categories.id, body.categoryId)
    });

    await ensureFoodTables(c.env.DB_KEUANGAN);

    // Atomic batch: reverse old balance, update tx, apply new balance, clear old consumptions & foodLogs
    const batchOps: any[] = [];
    if (oldTx.walletId && oldTx.category) {
      const oldAdjustment = oldTx.category.type === 'INCOME' ? -oldTx.amount : oldTx.amount;
      batchOps.push(
        db.update(schema.wallets)
          .set({ balance: sql`balance + ${oldAdjustment}` })
          .where(eq(schema.wallets.id, oldTx.walletId))
      );
    }

    batchOps.push(
      db.update(schema.transactions)
        .set({
          date: body.date,
          categoryId: body.categoryId,
          walletId: body.walletId,
          amount: newAmount,
          receiptKey: body.receiptKey,
          note: body.note,
          source: body.source !== undefined ? body.source : oldTx.source,
        })
        .where(eq(schema.transactions.id, id))
        .returning()
    );

    if (body.walletId && newCategory) {
      const newAdjustment = newCategory.type === 'INCOME' ? newAmount : -newAmount;
      batchOps.push(
        db.update(schema.wallets)
          .set({ balance: sql`balance + ${newAdjustment}` })
          .where(eq(schema.wallets.id, body.walletId))
      );
    }

    batchOps.push(
      db.delete(schema.foodLogs).where(eq(schema.foodLogs.transactionId, id)),
      db.delete(schema.dailyConsumptions).where(eq(schema.dailyConsumptions.transactionId, id))
    );

    const batchResults = await db.batch(batchOps as [any, ...any[]]);
    const txUpdateIdx = oldTx.walletId && oldTx.category ? 1 : 0;
    const result = batchResults[txUpdateIdx];

    if (body.items && Array.isArray(body.items) && body.items.length > 0) {
      await saveTransactionItems(db, c.env.DB_KEUANGAN, id, body.date, body.items, payload.sub);
    }

    // Re-create new consumptions if the new category is inventory and days > 1
    if (newCategory?.isInventory && Number(body.days) > 1) {
      const allocatedAmount = Math.floor(newAmount / Number(body.days));
      const records = [];
      for (let i = 0; i < Number(body.days); i++) {
        const date = new Date(body.date);
        date.setDate(date.getDate() + i);
        records.push({
          date: date.toISOString().split('T')[0],
          transactionId: id,
          itemName: body.note || newCategory.name,
          allocatedAmount,
          createdBy: payload.sub,
        });
      }
      await db.insert(schema.dailyConsumptions).values(records);
    }

    // 8. Log Activity
    await logActivity(c.env.DB_KEUANGAN, payload.sub, 'UPDATE', 'transactions', idStr, body);

    try {
      await c.env.KV_KEUANGAN.delete('monthly_categories_cache');
    } catch (err) {
      console.error('Failed to invalidate KV cache', err);
    }

    return c.json(result[0]);
  } catch (err: any) {
    return c.json({ error: err.message }, 400);
  }
});

const ALLOWED_RECEIPT_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/pdf',
]);
const MAX_RECEIPT_BYTES = 5 * 1024 * 1024; // 5 MB

// Upload receipt
transactions.post('/upload', requireFinanceWrite, async (c) => {
  const body = await c.req.parseBody();
  const file = body['file'] as File;

  if (!file) {
    return c.json({ error: 'No file uploaded' }, 400);
  }
  if (file.size > MAX_RECEIPT_BYTES) {
    return c.json({ error: 'Ukuran file maksimal 5 MB' }, 400);
  }
  if (file.type && !ALLOWED_RECEIPT_TYPES.has(file.type)) {
    return c.json({ error: 'Format file harus gambar (JPG/PNG/WebP/GIF) atau PDF' }, 400);
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const key = `receipts/${Date.now()}-${safeName}`;
  const buffer = await file.arrayBuffer();

  try {
    await uploadToR2(c.env.R2_KEUANGAN, key, buffer, file.type);
    return c.json({ key });
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

// Get receipt URL (proxy) - robust wildcard handler for any key format
transactions.get('/receipt/*', async (c) => {
  const path = c.req.path;
  const receiptIndex = path.indexOf('/receipt/');
  let rawKey = receiptIndex !== -1 ? path.substring(receiptIndex + '/receipt/'.length) : '';
  rawKey = decodeURIComponent(rawKey).trim();

  if (!rawKey) {
    return c.text('Invalid receipt key', 400);
  }

  const fullKey = rawKey.startsWith('receipts/') ? rawKey : `receipts/${rawKey}`;
  let object = await c.env.R2_KEUANGAN.get(fullKey);

  if (!object) {
    // Try alternate key without receipts/ prefix if stored differently
    const altKey = rawKey.replace(/^receipts\//, '');
    object = await c.env.R2_KEUANGAN.get(altKey);
  }

  if (!object) {
    return c.text('Receipt not found', 404);
  }

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('etag', object.httpEtag);

  return new Response(object.body, {
    headers,
  });
});

export default transactions;
