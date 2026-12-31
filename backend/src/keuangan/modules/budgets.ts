import { Hono } from 'hono';
import { getDb, type Bindings } from '../lib/db';
import * as schema from '../schema';
import { eq, and, lt, isNull, sql, asc, desc } from 'drizzle-orm';
import { uploadToR2, getFromR2 } from '../lib/r2';
import { logActivity } from '../lib/audit';
import { requireFinanceWrite } from '../lib/security';
import { getWIBMonthString } from '../lib/student';

const budgets = new Hono<{ Bindings: Bindings }>();

const EXCLUDED_CATEGORY_IDS = new Set([
  'MUTASI_KELUAR',
  'MUTASI_MASUK',
  'IN_TRANSFER',
  'OUT_TRANSFER',
  'PENYESUAIAN_MASUK',
  'PENYESUAIAN_KELUAR',
]);

export type BudgetLineItem = {
  id: number | null;
  walletId: string;
  walletName: string;
  holderName: string | null;
  month: string;
  categoryId: string;
  categoryName: string;
  uraian: string;
  budget: number | null;
  satuan: string | null;
  qty: number | null;
  unitPrice: number | null;
  spent: number;
  remaining: number;
  percentUsed: number | null;
  note: string | null;
  attachmentKey: string | null;
  isRecurring: boolean;
  isInherited: boolean;
  sourceMonth: string | null;
  isUnbudgeted: boolean;
};

function isValidMonth(m?: string | null): m is string {
  return typeof m === 'string' && /^\d{4}-\d{2}$/.test(m);
}

async function resolveWalletBudgetsForMonth(
  db: ReturnType<typeof getDb>,
  month: string,
  targetWalletId?: string
) {
  const activeWallets = await db.query.wallets.findMany({
    where: targetWalletId
      ? and(eq(schema.wallets.id, targetWalletId), eq(schema.wallets.isActive, true))
      : eq(schema.wallets.isActive, true),
  });

  const walletMap = new Map(activeWallets.map((w) => [w.id, w]));
  if (activeWallets.length === 0) {
    return { month, wallets: [], totalBudget: 0, totalSpent: 0, totalRemaining: 0 };
  }

  const allCategories = await db.query.categories.findMany();
  const catMap = new Map(allCategories.map((cat) => [cat.id, cat]));

  // 1. Explicit budget items for this month (per-item rows, ordered by id ASC to preserve Excel order)
  const explicitRows = await db.query.walletBudgets.findMany({
    where: targetWalletId
      ? and(eq(schema.walletBudgets.walletId, targetWalletId), eq(schema.walletBudgets.month, month))
      : eq(schema.walletBudgets.month, month),
    orderBy: [asc(schema.walletBudgets.id)],
  });

  // 2. Recurring items from previous months (carry-over for wallets/categories that have NO explicit rows yet in target month)
  const prevRecurringRows = await db.query.walletBudgets.findMany({
    where: targetWalletId
      ? and(
          eq(schema.walletBudgets.walletId, targetWalletId),
          lt(schema.walletBudgets.month, month),
          eq(schema.walletBudgets.isRecurring, true)
        )
      : and(lt(schema.walletBudgets.month, month), eq(schema.walletBudgets.isRecurring, true)),
    orderBy: [desc(schema.walletBudgets.month), asc(schema.walletBudgets.id)],
  });

  // Group budget rows by walletId
  type RowShape = {
    id: number | null;
    categoryId: string;
    uraian: string;
    amount: number;
    satuan: string | null;
    qty: number | null;
    unitPrice: number | null;
    note: string | null;
    attachmentKey: string | null;
    isRecurring: boolean;
    isInherited: boolean;
    sourceMonth: string | null;
  };

  const explicitByWallet = new Map<string, RowShape[]>();
  const explicitCatSet = new Set<string>(); // `${walletId}::${categoryId}`

  for (const row of explicitRows) {
    if (!walletMap.has(row.walletId)) continue;
    const list = explicitByWallet.get(row.walletId) || [];
    const cat = catMap.get(row.categoryId);
    list.push({
      id: row.id,
      categoryId: row.categoryId,
      uraian: row.uraian || cat?.name || row.categoryId,
      amount: row.amount,
      satuan: row.satuan ?? null,
      qty: row.qty ?? null,
      unitPrice: row.unitPrice ?? null,
      note: row.note ?? null,
      attachmentKey: row.attachmentKey ?? null,
      isRecurring: Boolean(row.isRecurring),
      isInherited: false,
      sourceMonth: row.month,
    });
    explicitByWallet.set(row.walletId, list);
    explicitCatSet.add(`${row.walletId}::${row.categoryId}`);
  }

  // Carry over recurring rows from the MOST RECENT previous month for each wallet
  const latestPrevMonthByWallet = new Map<string, string>();
  const inheritedByWallet = new Map<string, RowShape[]>();

  for (const row of prevRecurringRows) {
    if (!walletMap.has(row.walletId)) continue;
    if (explicitCatSet.has(`${row.walletId}::${row.categoryId}`)) continue;
    const chosenMonth = latestPrevMonthByWallet.get(row.walletId);
    if (!chosenMonth) {
      latestPrevMonthByWallet.set(row.walletId, row.month);
    } else if (row.month !== chosenMonth) {
      continue;
    }
    const list = inheritedByWallet.get(row.walletId) || [];
    const cat = catMap.get(row.categoryId);
    list.push({
      id: null,
      categoryId: row.categoryId,
      uraian: row.uraian || cat?.name || row.categoryId,
      amount: row.amount,
      satuan: row.satuan ?? null,
      qty: row.qty ?? null,
      unitPrice: row.unitPrice ?? null,
      note: row.note ?? null,
      attachmentKey: row.attachmentKey ?? null,
      isRecurring: true,
      isInherited: true,
      sourceMonth: row.month,
    });
    inheritedByWallet.set(row.walletId, list);
  }

  // 3. Actual EXPENSE transactions in this month (aggregated per walletId + categoryId)
  const monthStart = `${month}-01`;
  const monthEnd = `${month}-31`;
  const spentRows = await db
    .select({
      walletId: schema.transactions.walletId,
      categoryId: schema.transactions.categoryId,
      total: sql<number>`COALESCE(SUM(${schema.transactions.amount}), 0)`,
    })
    .from(schema.transactions)
    .innerJoin(schema.categories, eq(schema.transactions.categoryId, schema.categories.id))
    .where(
      targetWalletId
        ? and(
            isNull(schema.transactions.deletedAt),
            eq(schema.categories.type, 'EXPENSE'),
            eq(schema.transactions.walletId, targetWalletId),
            sql`${schema.transactions.date} >= ${monthStart} AND ${schema.transactions.date} <= ${monthEnd}`
          )
        : and(
            isNull(schema.transactions.deletedAt),
            eq(schema.categories.type, 'EXPENSE'),
            sql`${schema.transactions.date} >= ${monthStart} AND ${schema.transactions.date} <= ${monthEnd}`
          )
    )
    .groupBy(schema.transactions.walletId, schema.transactions.categoryId);

  const spentMap = new Map<string, Map<string, number>>();
  for (const s of spentRows) {
    if (!s.walletId || !s.categoryId) continue;
    if (EXCLUDED_CATEGORY_IDS.has(s.categoryId)) continue;
    if (!walletMap.has(s.walletId)) continue;
    if (!spentMap.has(s.walletId)) spentMap.set(s.walletId, new Map());
    spentMap.get(s.walletId)!.set(s.categoryId, Number(s.total) || 0);
  }

  let grandBudget = 0;
  let grandSpent = 0;

  const walletSummaries = activeWallets.map((w) => {
    const budgetRows: RowShape[] = [
      ...(explicitByWallet.get(w.id) || []),
      ...(inheritedByWallet.get(w.id) || []),
    ];
    const spentEntries = spentMap.get(w.id) || new Map<string, number>();

    // Waterfall-allocate category actual spent across its budget items so every item bar is accurate
    const catRemainingToAllocate = new Map<string, number>();
    const catItemCount = new Map<string, number>();
    const catSeenCount = new Map<string, number>();
    for (const r of budgetRows) {
      catItemCount.set(r.categoryId, (catItemCount.get(r.categoryId) || 0) + 1);
      if (!catRemainingToAllocate.has(r.categoryId)) {
        catRemainingToAllocate.set(r.categoryId, spentEntries.get(r.categoryId) || 0);
      }
    }

    const items: BudgetLineItem[] = [];
    let walletBudget = 0;
    let walletSpent = 0;

    for (const r of budgetRows) {
      const cat = catMap.get(r.categoryId);
      const seenSoFar = (catSeenCount.get(r.categoryId) || 0) + 1;
      catSeenCount.set(r.categoryId, seenSoFar);
      const isLastInCat = seenSoFar === (catItemCount.get(r.categoryId) || 1);

      const pool = catRemainingToAllocate.get(r.categoryId) || 0;
      const itemSpent = isLastInCat ? pool : Math.min(pool, r.amount);
      catRemainingToAllocate.set(r.categoryId, Math.max(0, pool - itemSpent));

      const remaining = r.amount - itemSpent;
      const percentUsed = r.amount > 0 ? Math.round((itemSpent / r.amount) * 100) : null;

      walletBudget += r.amount;
      walletSpent += itemSpent;

      items.push({
        id: r.id,
        walletId: w.id,
        walletName: w.name,
        holderName: w.holderName ?? null,
        month,
        categoryId: r.categoryId,
        categoryName: cat?.name || r.categoryId,
        uraian: r.uraian,
        budget: r.amount,
        satuan: r.satuan,
        qty: r.qty,
        unitPrice: r.unitPrice,
        spent: itemSpent,
        remaining,
        percentUsed,
        note: r.note,
        attachmentKey: r.attachmentKey,
        isRecurring: r.isRecurring,
        isInherited: r.isInherited,
        sourceMonth: r.sourceMonth,
        isUnbudgeted: false,
      });
    }

    // Unbudgeted categories (spent exists, no budget item in this category)
    for (const [catId, spent] of spentEntries.entries()) {
      if (catItemCount.has(catId)) continue;
      const cat = catMap.get(catId);
      walletSpent += spent;
      items.push({
        id: null,
        walletId: w.id,
        walletName: w.name,
        holderName: w.holderName ?? null,
        month,
        categoryId: catId,
        categoryName: cat?.name || catId,
        uraian: cat?.name || catId,
        budget: null,
        satuan: null,
        qty: null,
        unitPrice: null,
        spent,
        remaining: -spent,
        percentUsed: null,
        note: null,
        attachmentKey: null,
        isRecurring: false,
        isInherited: false,
        sourceMonth: null,
        isUnbudgeted: true,
      });
    }

    grandBudget += walletBudget;
    grandSpent += walletSpent;

    return {
      walletId: w.id,
      walletName: w.name,
      holderName: w.holderName ?? null,
      balance: w.balance ?? 0,
      month,
      totalBudget: walletBudget,
      totalSpent: walletSpent,
      totalRemaining: walletBudget - walletSpent,
      budgetedCount: items.filter((i) => !i.isUnbudgeted).length,
      unbudgetedCount: items.filter((i) => i.isUnbudgeted).length,
      items,
    };
  });

  return {
    month,
    totalBudget: grandBudget,
    totalSpent: grandSpent,
    totalRemaining: grandBudget - grandSpent,
    wallets: walletSummaries,
  };
}

// Summary across all active wallets
budgets.get('/budgets/summary', async (c) => {
  const monthParam = c.req.query('month');
  const month = isValidMonth(monthParam) ? monthParam : getWIBMonthString();
  const db = getDb(c.env.DB_KEUANGAN);
  const summary = await resolveWalletBudgetsForMonth(db, month);
  return c.json(summary);
});

// Upload attachment photo for a budget item
budgets.post('/budgets/upload', requireFinanceWrite, async (c) => {
  const formData = await c.req.formData();
  const file = formData.get('file') as File | null;
  if (!file) {
    return c.json({ error: 'File foto wajib dipilih' }, 400);
  }
  const safeName = (file.name || 'lampiran.jpg').replace(/[^a-zA-Z0-9._-]/g, '_');
  const key = `budgets/${Date.now()}-${safeName}`;
  const buffer = await file.arrayBuffer();
  await uploadToR2(c.env.R2_KEUANGAN, key, buffer, file.type || 'image/jpeg');
  return c.json({ key });
});

// Proxy attachment image from R2
budgets.get('/budgets/attachment/*', async (c) => {
  const path = c.req.path;
  const idx = path.indexOf('/budgets/attachment/');
  const rawKey = idx !== -1 ? decodeURIComponent(path.substring(idx + '/budgets/attachment/'.length)) : '';
  if (!rawKey) return c.text('Invalid key', 400);

  const fullKey = rawKey.startsWith('budgets/') ? rawKey : `budgets/${rawKey}`;
  const obj = await getFromR2(c.env.R2_KEUANGAN, fullKey);
  if (!obj) return c.text('File tidak ditemukan', 404);

  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set('etag', obj.httpEtag);
  headers.set('cache-control', 'public, max-age=86400');
  return new Response(obj.body, { headers });
});

// Get budgets + unbudgeted realizations for one wallet
budgets.get('/:id/budgets', async (c) => {
  const walletId = c.req.param('id');
  const monthParam = c.req.query('month');
  const month = isValidMonth(monthParam) ? monthParam : getWIBMonthString();
  const db = getDb(c.env.DB_KEUANGAN);
  const summary = await resolveWalletBudgetsForMonth(db, month, walletId);
  if (summary.wallets.length === 0) {
    return c.json({ error: 'Dompet tidak ditemukan' }, 404);
  }
  return c.json(summary.wallets[0]);
});

// Create or update a per-item budget row
budgets.put('/:id/budgets', requireFinanceWrite, async (c) => {
  const walletId = c.req.param('id');
  const body = await c.req.json();
  const payload = c.get('jwtPayload' as any);
  const id = body.id ? Number(body.id) : null;
  const month = isValidMonth(body.month) ? body.month : getWIBMonthString();
  const categoryId = String(body.categoryId || '').trim();
  const uraian = body.uraian ? String(body.uraian).trim() : null;
  const amount = Math.round(Number(body.amount));
  const satuan = body.satuan ? String(body.satuan).trim() : null;
  const qty = body.qty !== undefined && body.qty !== null && body.qty !== '' ? Number(body.qty) : null;
  const unitPrice = body.unitPrice !== undefined && body.unitPrice !== null && body.unitPrice !== '' ? Math.round(Number(body.unitPrice)) : null;
  const note = body.note ? String(body.note).trim() : null;
  const attachmentKey = body.attachmentKey ? String(body.attachmentKey).trim() : null;
  const isRecurring = body.isRecurring === undefined ? true : Boolean(body.isRecurring);

  if (!categoryId) {
    return c.json({ error: 'Kategori wajib dipilih' }, 400);
  }
  if (!Number.isFinite(amount) || amount < 0) {
    return c.json({ error: 'Nominal anggaran tidak valid' }, 400);
  }

  const now = new Date().toISOString();
  if (id && Number.isFinite(id)) {
    await c.env.DB_KEUANGAN.prepare(`
      UPDATE wallet_budgets SET
        category_id = ?,
        uraian = ?,
        amount = ?,
        satuan = ?,
        qty = ?,
        unit_price = ?,
        note = ?,
        attachment_key = COALESCE(?, attachment_key),
        is_recurring = ?,
        updated_by = ?,
        updated_at = ?
      WHERE id = ? AND wallet_id = ?
    `)
      .bind(
        categoryId,
        uraian,
        amount,
        satuan,
        qty,
        unitPrice,
        note,
        attachmentKey,
        isRecurring ? 1 : 0,
        payload?.sub || 'system',
        now,
        id,
        walletId
      )
      .run();
  } else {
    await c.env.DB_KEUANGAN.prepare(`
      INSERT INTO wallet_budgets (wallet_id, month, category_id, uraian, amount, satuan, qty, unit_price, note, attachment_key, is_recurring, updated_by, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
      .bind(
        walletId,
        month,
        categoryId,
        uraian,
        amount,
        satuan,
        qty,
        unitPrice,
        note,
        attachmentKey,
        isRecurring ? 1 : 0,
        payload?.sub || 'system',
        now,
        now
      )
      .run();
  }

  await logActivity(c.env.DB_KEUANGAN, payload?.sub || 'system', id ? 'UPDATE' : 'CREATE', 'wallet_budgets', `${walletId}:${month}:${categoryId}`, {
    uraian,
    amount,
    note,
    isRecurring,
    attachmentKey,
  });

  return c.json({ success: true });
});

// Delete explicit budget item (transactions stay intact)
budgets.delete('/:id/budgets/:budgetId', requireFinanceWrite, async (c) => {
  const walletId = c.req.param('id');
  const budgetId = Number(c.req.param('budgetId'));
  const payload = c.get('jwtPayload' as any);
  if (!Number.isFinite(budgetId)) {
    return c.json({ error: 'ID anggaran tidak valid' }, 400);
  }

  const db = getDb(c.env.DB_KEUANGAN);
  await db
    .delete(schema.walletBudgets)
    .where(and(eq(schema.walletBudgets.id, budgetId), eq(schema.walletBudgets.walletId, walletId)));

  await logActivity(c.env.DB_KEUANGAN, payload?.sub || 'system', 'DELETE', 'wallet_budgets', String(budgetId));
  return c.json({ success: true });
});

// Materialize inherited recurring budget items into target month
budgets.post('/:id/budgets/copy-prev', requireFinanceWrite, async (c) => {
  const walletId = c.req.param('id');
  const body = await c.req.json().catch(() => ({}));
  const month = isValidMonth(body.month) ? body.month : getWIBMonthString();
  const payload = c.get('jwtPayload' as any);
  const db = getDb(c.env.DB_KEUANGAN);

  const summary = await resolveWalletBudgetsForMonth(db, month, walletId);
  if (summary.wallets.length === 0) {
    return c.json({ error: 'Dompet tidak ditemukan' }, 404);
  }
  const inherited = summary.wallets[0].items.filter((i) => i.isInherited && i.budget !== null);
  const now = new Date().toISOString();

  for (const item of inherited) {
    await c.env.DB_KEUANGAN.prepare(`
      INSERT INTO wallet_budgets (wallet_id, month, category_id, uraian, amount, satuan, qty, unit_price, note, attachment_key, is_recurring, updated_by, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
    `)
      .bind(
        walletId,
        month,
        item.categoryId,
        item.uraian,
        item.budget,
        item.satuan,
        item.qty,
        item.unitPrice,
        item.note,
        item.attachmentKey,
        payload?.sub || 'system',
        now,
        now
      )
      .run();
  }

  return c.json({ success: true, copiedCount: inherited.length });
});

export default budgets;
