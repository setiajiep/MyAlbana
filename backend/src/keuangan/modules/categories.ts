import { Hono } from 'hono';
import { getDb, type Bindings } from '../lib/db';
import * as schema from '../schema';
import { eq, and } from 'drizzle-orm';
import { requireFinanceWrite } from '../lib/security';

const categories = new Hono<{ Bindings: Bindings }>();

// List all categories
categories.get('/', async (c) => {
  const db = getDb(c.env.DB_KEUANGAN);
  
  // Ensure system categories exist for transfers
  try {
    const mutasiKeluar = await db.query.categories.findFirst({
      where: eq(schema.categories.id, 'MUTASI_KELUAR')
    });
    if (!mutasiKeluar) {
      await db.insert(schema.categories).values({
        id: 'MUTASI_KELUAR',
        name: 'Mutasi Antar Dompet (Keluar)',
        type: 'EXPENSE',
        unit: 'Rupiah',
        isInventory: false,
        isActive: true
      });
    }
    const mutasiMasuk = await db.query.categories.findFirst({
      where: eq(schema.categories.id, 'MUTASI_MASUK')
    });
    if (!mutasiMasuk) {
      await db.insert(schema.categories).values({
        id: 'MUTASI_MASUK',
        name: 'Mutasi Antar Dompet (Masuk)',
        type: 'INCOME',
        unit: 'Rupiah',
        isInventory: false,
        isActive: true
      });
    }

    // Ensure Belanja Lauk, Belanja Sayur & Belanja Bumbu categories exist
    const laukCat = await db.query.categories.findFirst({
      where: and(
        eq(schema.categories.name, 'Belanja Lauk'),
        eq(schema.categories.type, 'EXPENSE')
      )
    });
    if (!laukCat) {
      await db.insert(schema.categories).values({
        id: 'OUT_BELANJA_LAUK',
        name: 'Belanja Lauk',
        type: 'EXPENSE',
        group: 'operasional_dapur',
        unit: 'Rupiah',
        isInventory: true,
        isActive: true
      });
    }

    const sayurCat = await db.query.categories.findFirst({
      where: and(
        eq(schema.categories.name, 'Belanja Sayur'),
        eq(schema.categories.type, 'EXPENSE')
      )
    });
    if (!sayurCat) {
      await db.insert(schema.categories).values({
        id: 'OUT_BELANJA_SAYUR',
        name: 'Belanja Sayur',
        type: 'EXPENSE',
        group: 'operasional_dapur',
        unit: 'Rupiah',
        isInventory: true,
        isActive: true
      });
    }

    const bumbuCat = await db.query.categories.findFirst({
      where: and(
        eq(schema.categories.name, 'Belanja Bumbu'),
        eq(schema.categories.type, 'EXPENSE')
      )
    });
    if (!bumbuCat) {
      await db.insert(schema.categories).values({
        id: 'OUT_BELANJA_BUMBU',
        name: 'Belanja Bumbu',
        type: 'EXPENSE',
        group: 'operasional_dapur',
        unit: 'Rupiah',
        isInventory: true,
        isActive: true
      });
    }

    const dapurCat = await db.query.categories.findFirst({
      where: and(
        eq(schema.categories.id, 'OUT_BELANJA_DAPUR'),
        eq(schema.categories.type, 'EXPENSE')
      )
    });
    if (!dapurCat) {
      await db.insert(schema.categories).values({
        id: 'OUT_BELANJA_DAPUR',
        name: 'Belanja Dapur / Pasar (Multi-Kategori)',
        type: 'EXPENSE',
        group: 'operasional_dapur',
        unit: 'Rupiah',
        isInventory: true,
        isActive: true
      });
    }
  } catch (err) {
    console.error('Failed to seed categories', err);
  }

  const result = await db.query.categories.findMany({
    orderBy: (categories, { asc, desc }) => [
      desc(categories.type),
      asc(categories.name)
    ],
  });
  return c.json(result);
});

// Get single category
categories.get('/:id', async (c) => {
  const id = c.req.param('id');
  const db = getDb(c.env.DB_KEUANGAN);
  const result = await db.query.categories.findFirst({
    where: eq(schema.categories.id, id),
  });
  if (!result) return c.json({ error: 'Category not found' }, 404);
  return c.json(result);
});

// Create category
categories.post('/', requireFinanceWrite, async (c) => {
  const body = await c.req.json();
  const db = getDb(c.env.DB_KEUANGAN);
  
  try {
    await db.insert(schema.categories).values({
      id: body.id, // User provides ID like P001
      name: body.name,
      type: body.type,
      group: body.group,
      unit: body.unit || 'Rupiah',
      isInventory: body.isInventory || false,
    });
    return c.json({ success: true }, 201);
  } catch (err: any) {
    return c.json({ error: err.message }, 400);
  }
});

// Update category
categories.put('/:id', requireFinanceWrite, async (c) => {
  const id = c.req.param('id');
  const body = await c.req.json();
  const db = getDb(c.env.DB_KEUANGAN);

  try {
    await db.update(schema.categories)
      .set({
        name: body.name,
        type: body.type,
        group: body.group,
        unit: body.unit,
        isInventory: body.isInventory,
        isActive: body.isActive,
      })
      .where(eq(schema.categories.id, id));
    return c.json({ success: true });
  } catch (err: any) {
    return c.json({ error: err.message }, 400);
  }
});

export default categories;
