import { Hono } from 'hono';
import { getDb, type Bindings } from '../lib/db';
import * as schema from '../schema';
import { eq, desc, sql, and } from 'drizzle-orm';
import { logActivity } from '../lib/audit';
import { requireFinanceWrite } from '../lib/security';

const food = new Hono<{ Bindings: Bindings }>();

// Helper to ensure food tables exist in D1 SQLite and seed initial items if empty
async function ensureTables(c: any) {
  try {
    const d1 = c.env.DB_KEUANGAN;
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

    // Food units master table
    await d1.prepare(`
      CREATE TABLE IF NOT EXISTS food_units (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL UNIQUE,
        description TEXT,
        created_at TEXT
      )
    `).run();

    // Seed default units if empty
    const unitsCheck = await d1.prepare('SELECT count(*) as count FROM food_units').first();
    if (unitsCheck && unitsCheck.count === 0) {
      const defaultUnits = [
        { id: 'unit_kg', name: 'Kg', description: 'Kilogram' },
        { id: 'unit_gr', name: 'Gr', description: 'Gram' },
        { id: 'unit_ikat', name: 'Ikat', description: 'Satu ikat sayuran' },
        { id: 'unit_ekor', name: 'Ekor', description: 'Ekor ayam / ikan' },
        { id: 'unit_papan', name: 'Papan', description: 'Satu papan tempe' },
        { id: 'unit_biji', name: 'Biji', description: 'Per biji / buah' },
        { id: 'unit_porsi', name: 'Porsi', description: 'Per porsi' },
        { id: 'unit_liter', name: 'Liter', description: 'Per liter' },
        { id: 'unit_lusin', name: 'Lusin', description: 'Per 12 biji' },
        { id: 'unit_buah', name: 'Buah', description: 'Per buah' },
        { id: 'unit_bungkus', name: 'Bungkus', description: 'Per bungkus / kantong' },
        { id: 'unit_pack', name: 'Pack', description: 'Per kemasan pack' },
        { id: 'unit_box', name: 'Box', description: 'Per kotak / box' },
        { id: 'unit_pcs', name: 'Pcs', description: 'Per pcs' },
        { id: 'unit_kaleng', name: 'Kaleng', description: 'Per kaleng' },
        { id: 'unit_karung', name: 'Karung', description: 'Per karung' },
        { id: 'unit_botol', name: 'Botol', description: 'Per botol' },
      ];

      for (const unit of defaultUnits) {
        await d1.prepare(`
          INSERT OR IGNORE INTO food_units (id, name, description, created_at)
          VALUES (?, ?, ?, ?)
        `).bind(unit.id, unit.name, unit.description, new Date().toISOString()).run();
      }
    }

    // Seed initial food items if empty
    const check = await d1.prepare('SELECT count(*) as count FROM food_items').first();
    if (check && check.count === 0) {
      const defaultItems = [
        { id: 'lauk_ayam', name: 'Ayam', category: 'LAUK', unit: 'Ekor' },
        { id: 'lauk_tempe', name: 'Tempe', category: 'LAUK', unit: 'Papan' },
        { id: 'lauk_tahu', name: 'Tahu', category: 'LAUK', unit: 'Biji' },
        { id: 'lauk_telur', name: 'Telur Ayam', category: 'LAUK', unit: 'Kg' },
        { id: 'lauk_daging_sapi', name: 'Daging Sapi', category: 'LAUK', unit: 'Kg' },
        { id: 'lauk_ikan_lele', name: 'Ikan Lele', category: 'LAUK', unit: 'Kg' },
        { id: 'lauk_ikan_tongkol', name: 'Ikan Tongkol', category: 'LAUK', unit: 'Kg' },
        { id: 'sayur_kacang_panjang', name: 'Kacang Panjang', category: 'SAYUR', unit: 'Ikat' },
        { id: 'sayur_bayam', name: 'Sayur Bayam', category: 'SAYUR', unit: 'Ikat' },
        { id: 'sayur_kangkung', name: 'Sayur Kangkung', category: 'SAYUR', unit: 'Ikat' },
        { id: 'sayur_wortel', name: 'Wortel', category: 'SAYUR', unit: 'Kg' },
        { id: 'sayur_kubis', name: 'Kubis / Kol', category: 'SAYUR', unit: 'Kg' },
        { id: 'sayur_terong', name: 'Terong', category: 'SAYUR', unit: 'Kg' },
        { id: 'bumbu_bawang_merah', name: 'Bawang Merah', category: 'BUMBU', unit: 'Kg' },
        { id: 'bumbu_bawang_putih', name: 'Bawang Putih', category: 'BUMBU', unit: 'Kg' },
        { id: 'bumbu_cabai_merah', name: 'Cabai Merah Keriting', category: 'BUMBU', unit: 'Kg' },
        { id: 'bumbu_cabai_rawit', name: 'Cabai Rawit', category: 'BUMBU', unit: 'Kg' },
        { id: 'bumbu_tomat', name: 'Tomat', category: 'BUMBU', unit: 'Kg' },
        { id: 'bumbu_jahe', name: 'Jahe', category: 'BUMBU', unit: 'Kg' },
        { id: 'bumbu_kunyit', name: 'Kunyit', category: 'BUMBU', unit: 'Kg' },
        { id: 'bumbu_lengkuas', name: 'Lengkuas', category: 'BUMBU', unit: 'Kg' },
        { id: 'bumbu_serai', name: 'Serai', category: 'BUMBU', unit: 'Ikat' },
        { id: 'bumbu_daun_salam', name: 'Daun Salam', category: 'BUMBU', unit: 'Ikat' },
        { id: 'bumbu_daun_jeruk', name: 'Daun Jeruk', category: 'BUMBU', unit: 'Bungkus' },
        { id: 'bumbu_ketumbar', name: 'Ketumbar Bubuk', category: 'BUMBU', unit: 'Bungkus' },
        { id: 'bumbu_merica', name: 'Merica / Lada Bubuk', category: 'BUMBU', unit: 'Bungkus' },
        { id: 'bumbu_kemiri', name: 'Kemiri', category: 'BUMBU', unit: 'Gr' },
        { id: 'bumbu_garam', name: 'Garam Dapur', category: 'BUMBU', unit: 'Bungkus' },
        { id: 'bumbu_gula_pasir', name: 'Gula Pasir', category: 'BUMBU', unit: 'Kg' },
        { id: 'bumbu_gula_merah', name: 'Gula Merah', category: 'BUMBU', unit: 'Kg' },
        { id: 'bumbu_penyedap', name: 'Penyedap Rasa (Royco/Masako)', category: 'BUMBU', unit: 'Bungkus' },
        { id: 'bumbu_kecap', name: 'Kecap Manis', category: 'BUMBU', unit: 'Pouch' },
        { id: 'bumbu_saus_tiram', name: 'Saus Tiram', category: 'BUMBU', unit: 'Botol' },
        { id: 'bumbu_terasi', name: 'Terasi Udang', category: 'BUMBU', unit: 'Bungkus' },
        { id: 'bumbu_santan', name: 'Santan Instan', category: 'BUMBU', unit: 'Bungkus' },
        { id: 'bumbu_minyak_goreng', name: 'Minyak Goreng', category: 'BUMBU', unit: 'Liter' },
      ];

      for (const item of defaultItems) {
        await d1.prepare(`
          INSERT INTO food_items (id, name, category, unit, is_active, created_at)
          VALUES (?, ?, ?, ?, 1, ?)
        `).bind(item.id, item.name, item.category, item.unit, new Date().toISOString()).run();
      }
    }
  } catch (err) {
    console.error('Error ensuring food tables:', err);
  }
}

// ======================= FOOD ITEMS (Master Lauk, Sayur & Bumbu) =======================

// 1. Get List of Food Items (Master Lauk, Sayur & Bumbu)
food.get('/items', async (c) => {
  await ensureTables(c);
  const db = getDb(c.env.DB_KEUANGAN);
  // Optional filter by category via query param: ?category=LAUK, ?category=SAYUR, or ?category=BUMBU
  const categoryParam = c.req.query('category');

  let items;
  if (categoryParam && (categoryParam === 'LAUK' || categoryParam === 'SAYUR' || categoryParam === 'BUMBU' || categoryParam === 'LAINNYA')) {
    items = await db.query.foodItems.findMany({
      where: and(
        eq(schema.foodItems.isActive, true),
        eq(schema.foodItems.category, categoryParam as 'LAUK' | 'SAYUR' | 'BUMBU' | 'LAINNYA')
      ),
      orderBy: [schema.foodItems.name],
    });
  } else {
    items = await db.query.foodItems.findMany({
      where: eq(schema.foodItems.isActive, true),
      orderBy: [schema.foodItems.category, schema.foodItems.name],
    });
  }

  return c.json(items);
});

// 2. Create New Food Item
food.post('/items', requireFinanceWrite, async (c) => {
  await ensureTables(c);
  const db = getDb(c.env.DB_KEUANGAN);
  const body = await c.req.json();
  const payload = c.get('jwtPayload') as any;

  if (!body.name || !body.category) {
    return c.json({ error: 'Nama dan Kategori wajib diisi' }, 400);
  }

  const id = `item_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  const newItem = await db.insert(schema.foodItems).values({
    id,
    name: body.name.trim(),
    category: body.category,
    unit: body.unit || 'Kg',
    isActive: true,
    createdAt: new Date().toISOString(),
  }).returning();

  await logActivity(c.env.DB_KEUANGAN, payload?.sub || 'system', 'CREATE', 'food_items', id, body);
  return c.json(newItem[0], 201);
});

// 3. Update Food Item
food.put('/items/:id', requireFinanceWrite, async (c) => {
  await ensureTables(c);
  const id = c.req.param('id');
  const db = getDb(c.env.DB_KEUANGAN);
  const body = await c.req.json();
  const payload = c.get('jwtPayload') as any;

  const updated = await db.update(schema.foodItems)
    .set({
      name: body.name?.trim(),
      category: body.category,
      unit: body.unit,
    })
    .where(eq(schema.foodItems.id, id))
    .returning();

  await logActivity(c.env.DB_KEUANGAN, payload?.sub || 'system', 'UPDATE', 'food_items', id, body);
  return c.json(updated[0]);
});

// 4. Delete Food Item (Deactivate)
food.delete('/items/:id', requireFinanceWrite, async (c) => {
  await ensureTables(c);
  const id = c.req.param('id');
  const db = getDb(c.env.DB_KEUANGAN);
  const payload = c.get('jwtPayload') as any;

  await db.update(schema.foodItems)
    .set({ isActive: false })
    .where(eq(schema.foodItems.id, id));

  await logActivity(c.env.DB_KEUANGAN, payload?.sub || 'system', 'DELETE', 'food_items', id);
  return c.json({ success: true });
});

// ======================= FOOD UNITS (Master Satuan) =======================

// 5. Get All Units
food.get('/units', async (c) => {
  await ensureTables(c);
  const d1 = c.env.DB_KEUANGAN;
  const result = await d1.prepare('SELECT * FROM food_units ORDER BY name ASC').all();
  return c.json(result.results || []);
});

// 6. Create Unit
food.post('/units', requireFinanceWrite, async (c) => {
  await ensureTables(c);
  const d1 = c.env.DB_KEUANGAN;
  const body = await c.req.json();
  const payload = c.get('jwtPayload') as any;

  if (!body.name) {
    return c.json({ error: 'Nama satuan wajib diisi' }, 400);
  }

  const id = `unit_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  try {
    await d1.prepare(
      'INSERT INTO food_units (id, name, description, created_at) VALUES (?, ?, ?, ?)'
    ).bind(id, body.name.trim(), body.description || null, new Date().toISOString()).run();

    await logActivity(c.env.DB_KEUANGAN, payload?.sub || 'system', 'CREATE', 'food_units', id, body);
    return c.json({ id, name: body.name.trim(), description: body.description || null }, 201);
  } catch (err: any) {
    if (err.message?.includes('UNIQUE')) {
      return c.json({ error: 'Nama satuan sudah ada' }, 409);
    }
    return c.json({ error: err.message }, 400);
  }
});

// 7. Update Unit
food.put('/units/:id', requireFinanceWrite, async (c) => {
  await ensureTables(c);
  const id = c.req.param('id');
  const d1 = c.env.DB_KEUANGAN;
  const body = await c.req.json();
  const payload = c.get('jwtPayload') as any;

  if (!body.name) {
    return c.json({ error: 'Nama satuan wajib diisi' }, 400);
  }

  try {
    await d1.prepare(
      'UPDATE food_units SET name = ?, description = ? WHERE id = ?'
    ).bind(body.name.trim(), body.description || null, id).run();

    await logActivity(c.env.DB_KEUANGAN, payload?.sub || 'system', 'UPDATE', 'food_units', id, body);
    return c.json({ success: true });
  } catch (err: any) {
    return c.json({ error: err.message }, 400);
  }
});

// 8. Delete Unit
food.delete('/units/:id', requireFinanceWrite, async (c) => {
  await ensureTables(c);
  const id = c.req.param('id');
  const d1 = c.env.DB_KEUANGAN;
  const payload = c.get('jwtPayload') as any;

  await d1.prepare('DELETE FROM food_units WHERE id = ?').bind(id).run();
  await logActivity(c.env.DB_KEUANGAN, payload?.sub || 'system', 'DELETE', 'food_units', id);
  return c.json({ success: true });
});

// ======================= FOOD LOGS (Entry History - Used by Transactions) =======================

// 9. Get List of Food Logs
food.get('/logs', async (c) => {
  await ensureTables(c);
  const db = getDb(c.env.DB_KEUANGAN);
  const startDate = c.req.query('startDate');
  const endDate = c.req.query('endDate');
  const month = c.req.query('month'); // YYYY-MM

  let whereClause: any = undefined;

  if (month) {
    whereClause = sql`strftime('%Y-%m', ${schema.foodLogs.date}) = ${month}`;
  } else if (startDate && endDate) {
    whereClause = and(
      sql`${schema.foodLogs.date} >= ${startDate}`,
      sql`${schema.foodLogs.date} <= ${endDate}`
    );
  }

  const logs = await db.query.foodLogs.findMany({
    where: whereClause,
    with: {
      foodItem: true,
      transaction: true,
    },
    orderBy: [desc(schema.foodLogs.date), desc(schema.foodLogs.createdAt)],
    limit: 300,
  });

  return c.json(logs);
});

// 10. Create Food Log Entry (called by transactions module)
food.post('/logs', requireFinanceWrite, async (c) => {
  await ensureTables(c);
  const db = getDb(c.env.DB_KEUANGAN);
  const body = await c.req.json();
  const payload = c.get('jwtPayload') as any;

  // Support single object or array of objects (batch input)
  const entries = Array.isArray(body) ? body : [body];
  const createdRecords = [];

  for (const entry of entries) {
    if (!entry.date || !entry.foodItemId || !entry.qty) {
      continue;
    }

    const foodItem = await db.query.foodItems.findFirst({
      where: eq(schema.foodItems.id, entry.foodItemId),
    });

    const result = await db.insert(schema.foodLogs).values({
      date: entry.date,
      foodItemId: entry.foodItemId,
      qty: Number(entry.qty),
      unit: entry.unit || foodItem?.unit || 'Kg',
      cost: Math.round(Number(entry.cost || 0)),
      transactionId: entry.transactionId ? Number(entry.transactionId) : null,
      note: entry.note || null,
      createdBy: payload?.sub || 'system',
      createdAt: new Date().toISOString(),
    }).returning();

    createdRecords.push(result[0]);
  }

  await logActivity(c.env.DB_KEUANGAN, payload?.sub || 'system', 'CREATE', 'food_logs', 'batch', { count: createdRecords.length });
  return c.json(createdRecords, 201);
});

// 11. Update Food Log Entry
food.put('/logs/:id', requireFinanceWrite, async (c) => {
  await ensureTables(c);
  const id = parseInt(c.req.param('id'));
  const db = getDb(c.env.DB_KEUANGAN);
  const body = await c.req.json();
  const payload = c.get('jwtPayload') as any;

  const result = await db.update(schema.foodLogs)
    .set({
      date: body.date,
      foodItemId: body.foodItemId,
      qty: Number(body.qty),
      unit: body.unit,
      cost: Math.round(Number(body.cost || 0)),
      transactionId: body.transactionId ? Number(body.transactionId) : null,
      note: body.note,
    })
    .where(eq(schema.foodLogs.id, id))
    .returning();

  await logActivity(c.env.DB_KEUANGAN, payload?.sub || 'system', 'UPDATE', 'food_logs', id.toString(), body);
  return c.json(result[0]);
});

// 12. Delete Food Log Entry
food.delete('/logs/:id', requireFinanceWrite, async (c) => {
  await ensureTables(c);
  const id = parseInt(c.req.param('id'));
  const db = getDb(c.env.DB_KEUANGAN);
  const payload = c.get('jwtPayload') as any;

  await db.delete(schema.foodLogs).where(eq(schema.foodLogs.id, id));
  await logActivity(c.env.DB_KEUANGAN, payload?.sub || 'system', 'DELETE', 'food_logs', id.toString());
  return c.json({ success: true });
});

// 13. Monthly Food Report
food.get('/report', async (c) => {
  await ensureTables(c);
  const d1 = c.env.DB_KEUANGAN;
  
  const now = new Date();
  const currentMonthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const month = c.req.query('month') || currentMonthStr;

  const rawReport = await d1.prepare(`
    SELECT 
      fi.id as foodItemId,
      fi.name as name,
      fi.category as category,
      fi.unit as defaultUnit,
      fl.unit as logUnit,
      SUM(fl.qty) as totalQty,
      SUM(fl.cost) as totalCost,
      COUNT(fl.id) as logCount
    FROM food_logs fl
    INNER JOIN food_items fi ON fl.food_item_id = fi.id
    WHERE strftime('%Y-%m', fl.date) = ?
    GROUP BY fi.id, fi.name, fi.category, fi.unit, fl.unit
    ORDER BY fi.category ASC, SUM(fl.qty) DESC
  `).bind(month).all();

  const results = rawReport.results || [];

  let totalLaukQty = 0;
  let totalSayurQty = 0;
  let totalBumbuQty = 0;
  let totalCost = 0;

  results.forEach((row: any) => {
    totalCost += Number(row.totalCost || 0);
    if (row.category === 'LAUK') {
      totalLaukQty += Number(row.totalQty || 0);
    } else if (row.category === 'SAYUR') {
      totalSayurQty += Number(row.totalQty || 0);
    } else if (row.category === 'BUMBU') {
      totalBumbuQty += Number(row.totalQty || 0);
    }
  });

  return c.json({
    month,
    summary: {
      totalLaukQty,
      totalSayurQty,
      totalBumbuQty,
      totalCost,
      totalItemsCount: results.length,
    },
    items: results,
  });
});

export default food;
