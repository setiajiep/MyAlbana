import { Hono } from 'hono';
import { getDb, type Bindings } from '../lib/db';
import * as schema from '../schema';
import { eq, sql, and, isNull, asc } from 'drizzle-orm';
import { logActivity } from '../lib/audit';
import { requireFinanceWrite } from '../lib/security';

const wallets = new Hono<{ Bindings: Bindings }>();

async function ensureAdjustmentCategory(db: any, isPositive: boolean) {
  const catId = isPositive ? 'PENYESUAIAN_MASUK' : 'PENYESUAIAN_KELUAR';
  const existing = await db.query.categories.findFirst({
    where: eq(schema.categories.id, catId),
  });
  if (!existing) {
    await db.insert(schema.categories).values({
      id: catId,
      name: isPositive ? 'Penyesuaian Saldo (Masuk)' : 'Penyesuaian Saldo (Keluar)',
      type: isPositive ? 'INCOME' : 'EXPENSE',
      unit: 'Rupiah',
      isInventory: false,
      isActive: true,
    });
  }
  return catId;
}

wallets.get('/', async (c) => {
  const db = getDb(c.env.DB_KEUANGAN);
  const result = await db.query.wallets.findMany({
    where: eq(schema.wallets.isActive, true),
  });
  return c.json(result);
});

wallets.get('/:id/statement', async (c) => {
  const id = c.req.param('id');
  const startDate = c.req.query('startDate');
  const endDate = c.req.query('endDate');
  const typeFilter = c.req.query('type'); // 'ALL' | 'INCOME' | 'EXPENSE'

  const db = getDb(c.env.DB_KEUANGAN);
  const wallet = await db.query.wallets.findFirst({
    where: eq(schema.wallets.id, id),
  });

  if (!wallet) {
    return c.json({ error: 'Dompet tidak ditemukan' }, 404);
  }

  // Get all non-deleted transactions for this wallet in chronological order
  const allTxs = await db.query.transactions.findMany({
    where: and(
      eq(schema.transactions.walletId, id),
      isNull(schema.transactions.deletedAt)
    ),
    with: {
      category: true,
      foodLogs: {
        with: {
          foodItem: true,
        },
      },
    },
    orderBy: [asc(schema.transactions.date), asc(schema.transactions.createdAt), asc(schema.transactions.id)],
  });

  // Calculate base balance (balance before any recorded transactions)
  let totalDelta = 0;
  for (const tx of allTxs) {
    const isIncome = tx.category?.type === 'INCOME' || tx.categoryId === 'MUTASI_MASUK' || tx.categoryId === 'PENYESUAIAN_MASUK';
    totalDelta += isIncome ? tx.amount : -tx.amount;
  }
  const baseBalance = (wallet.balance || 0) - totalDelta;

  // Compute running balance for every transaction chronologically
  let currentRunning = baseBalance;
  const enrichedTxs = allTxs.map(tx => {
    const isIncome = tx.category?.type === 'INCOME' || tx.categoryId === 'MUTASI_MASUK' || tx.categoryId === 'PENYESUAIAN_MASUK';
    currentRunning += isIncome ? tx.amount : -tx.amount;
    const isTransfer = tx.categoryId === 'MUTASI_MASUK' || tx.categoryId === 'MUTASI_KELUAR' || tx.source === 'transfer';
    return {
      id: tx.id,
      date: tx.date,
      categoryId: tx.categoryId,
      categoryName: tx.category?.name || (
        tx.categoryId === 'MUTASI_MASUK' ? 'Mutasi Masuk' :
        tx.categoryId === 'MUTASI_KELUAR' ? 'Mutasi Keluar' :
        (tx.categoryId === 'PENYESUAIAN_MASUK' || tx.categoryId === 'PENYESUAIAN_KELUAR') ? 'Penyesuaian Saldo' :
        'Lain-lain'
      ),
      categoryGroup: tx.category?.group || null,
      amount: tx.amount,
      isIncome,
      type: isIncome ? 'INCOME' : 'EXPENSE',
      isTransfer,
      note: tx.note,
      source: tx.source,
      createdBy: tx.createdBy,
      createdAt: tx.createdAt,
      receiptKey: tx.receiptKey,
      foodLogs: tx.foodLogs || [],
      runningBalance: currentRunning,
    };
  });

  // Determine period bounds & opening balance
  let openingBalance = baseBalance;
  let periodTxs = enrichedTxs;

  if (startDate) {
    const txsBeforeStart = enrichedTxs.filter(tx => tx.date < startDate);
    if (txsBeforeStart.length > 0) {
      openingBalance = txsBeforeStart[txsBeforeStart.length - 1].runningBalance;
    }
    periodTxs = periodTxs.filter(tx => tx.date >= startDate);
  }

  if (endDate) {
    periodTxs = periodTxs.filter(tx => tx.date <= endDate);
  }

  const totalInflow = periodTxs
    .filter(tx => tx.isIncome)
    .reduce((sum, tx) => sum + tx.amount, 0);

  const totalOutflow = periodTxs
    .filter(tx => !tx.isIncome)
    .reduce((sum, tx) => sum + tx.amount, 0);

  const netChange = totalInflow - totalOutflow;
  const closingBalance = openingBalance + netChange;

  let filteredTxs = periodTxs;
  if (typeFilter === 'INCOME') {
    filteredTxs = periodTxs.filter(tx => tx.isIncome);
  } else if (typeFilter === 'EXPENSE') {
    filteredTxs = periodTxs.filter(tx => !tx.isIncome);
  }

  // Return newest first by default for statement display
  const mutations = [...filteredTxs].reverse();

  return c.json({
    wallet: {
      id: wallet.id,
      name: wallet.name,
      holderName: wallet.holderName,
      currentBalance: wallet.balance,
      isActive: wallet.isActive,
    },
    period: {
      startDate: startDate || (periodTxs.length > 0 ? periodTxs[0].date : null),
      endDate: endDate || (periodTxs.length > 0 ? periodTxs[periodTxs.length - 1].date : null),
    },
    summary: {
      openingBalance,
      totalInflow,
      totalOutflow,
      netChange,
      closingBalance,
      transactionCount: periodTxs.length,
    },
    mutations,
  });
});

wallets.post('/', requireFinanceWrite, async (c) => {
  const body = await c.req.json();
  const db = getDb(c.env.DB_KEUANGAN);
  const payload = c.get('jwtPayload' as any);
  const id = body.id || body.name.toLowerCase().replace(/\s+/g, '_');

  const initialBalance = Math.round(Number(body.balance) || 0);
  const newWallet = {
    id,
    name: body.name,
    holderName: body.holderName || null,
    balance: initialBalance,
    isActive: true,
  };

  if (initialBalance !== 0) {
    const catId = await ensureAdjustmentCategory(db, initialBalance > 0);
    const today = new Date().toISOString().split('T')[0];
    await db.batch([
      db.insert(schema.wallets).values(newWallet),
      db.insert(schema.transactions).values({
        date: today,
        categoryId: catId,
        walletId: id,
        amount: Math.abs(initialBalance),
        note: `[SALDO AWAL] Pembukaan dompet ${body.name}`,
        source: 'adjustment',
        createdBy: payload?.sub || 'system',
      }),
    ]);
  } else {
    await db.insert(schema.wallets).values(newWallet);
  }
  await logActivity(c.env.DB_KEUANGAN, payload?.sub || 'system', 'CREATE', 'wallets', id, body);
  return c.json(newWallet, 201);
});

wallets.put('/:id', requireFinanceWrite, async (c) => {
  const id = c.req.param('id');
  const body = await c.req.json();
  const db = getDb(c.env.DB_KEUANGAN);
  const payload = c.get('jwtPayload' as any);

  const existing = await db.query.wallets.findFirst({
    where: eq(schema.wallets.id, id),
  });
  if (!existing) {
    return c.json({ error: 'Dompet tidak ditemukan' }, 404);
  }

  const nextBalance = body.balance !== undefined ? Math.round(Number(body.balance)) : undefined;
  const diff = nextBalance !== undefined ? nextBalance - (existing.balance || 0) : 0;

  const updateOp = db.update(schema.wallets).set({
    name: body.name,
    holderName: body.holderName,
    balance: nextBalance,
    isActive: body.isActive !== undefined ? body.isActive : undefined,
  }).where(eq(schema.wallets.id, id));

  if (diff !== 0) {
    const catId = await ensureAdjustmentCategory(db, diff > 0);
    const today = new Date().toISOString().split('T')[0];
    await db.batch([
      updateOp,
      db.insert(schema.transactions).values({
        date: today,
        categoryId: catId,
        walletId: id,
        amount: Math.abs(diff),
        note: `[PENYESUAIAN SALDO] ${existing.name}: ${existing.balance || 0} -> ${nextBalance}`,
        source: 'adjustment',
        createdBy: payload?.sub || 'system',
      }),
    ]);
  } else {
    await updateOp;
  }

  await logActivity(c.env.DB_KEUANGAN, payload?.sub || 'system', 'UPDATE', 'wallets', id, body);
  return c.json({ success: true });
});

wallets.delete('/:id', requireFinanceWrite, async (c) => {
  const id = c.req.param('id');
  const db = getDb(c.env.DB_KEUANGAN);
  const payload = c.get('jwtPayload' as any);

  await db.update(schema.wallets).set({ isActive: false }).where(eq(schema.wallets.id, id));
  await logActivity(c.env.DB_KEUANGAN, payload?.sub || 'system', 'DELETE', 'wallets', id);
  return c.json({ success: true });
});

wallets.post('/transfer', requireFinanceWrite, async (c) => {
  const body = await c.req.json();
  const fromWalletId = body.fromWalletId || body.sourceWalletId;
  const toWalletId = body.toWalletId || body.targetWalletId;
  const notes = body.notes || body.note || '';
  const amount = body.amount;
  const date = body.date;
  const db = getDb(c.env.DB_KEUANGAN);
  const payload = c.get('jwtPayload' as any);

  const rawAmount = Number(amount);
  const transferAmount = Math.round(rawAmount);
  if (!Number.isFinite(rawAmount) || transferAmount <= 0) {
    return c.json({ error: 'Jumlah transfer tidak valid' }, 400);
  }
  if (!fromWalletId || !toWalletId) {
    return c.json({ error: 'Dompet asal dan tujuan wajib dipilih' }, 400);
  }
  if (fromWalletId === toWalletId) {
    return c.json({ error: 'Dompet asal dan tujuan tidak boleh sama' }, 400);
  }

  const fromWallet = await db.query.wallets.findFirst({
    where: eq(schema.wallets.id, fromWalletId),
  });
  const toWallet = await db.query.wallets.findFirst({
    where: eq(schema.wallets.id, toWalletId),
  });

  if (!fromWallet || !toWallet) {
    return c.json({ error: 'Dompet asal atau tujuan tidak ditemukan' }, 404);
  }

  const fromName = fromWallet.name || fromWalletId;
  const toName = toWallet.name || toWalletId;

  const transferDate = date || new Date().toISOString().split('T')[0];
  const trfToken = `TRF-${Date.now()}`;
  const senderNote = `[${trfToken}] Transfer keluar ke ${toName}${notes ? `: ${notes}` : ''}`;
  const receiverNote = `[${trfToken}] Transfer masuk dari ${fromName}${notes ? `: ${notes}` : ''}`;

  // Atomic batch: update both wallet balances + insert paired ledger entries
  await db.batch([
    db.update(schema.wallets)
      .set({ balance: sql`${schema.wallets.balance} - ${transferAmount}` })
      .where(eq(schema.wallets.id, fromWalletId)),
    db.update(schema.wallets)
      .set({ balance: sql`${schema.wallets.balance} + ${transferAmount}` })
      .where(eq(schema.wallets.id, toWalletId)),
    db.insert(schema.transactions).values([
      {
        date: transferDate,
        categoryId: 'MUTASI_KELUAR',
        walletId: fromWalletId,
        amount: transferAmount,
        note: senderNote,
        source: 'transfer',
        createdBy: payload?.sub || 'system',
      },
      {
        date: transferDate,
        categoryId: 'MUTASI_MASUK',
        walletId: toWalletId,
        amount: transferAmount,
        note: receiverNote,
        source: 'transfer',
        createdBy: payload?.sub || 'system',
      },
    ]),
  ]);

  await logActivity(c.env.DB_KEUANGAN, payload?.sub || 'system', 'TRANSFER', 'wallets', `${fromWalletId}->${toWalletId}`, body);
  return c.json({ success: true, token: trfToken });
});

export default wallets;
