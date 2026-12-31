import { Hono } from 'hono';
import { getDb, type Bindings } from '../lib/db';
import * as schema from '../schema';
import { eq, desc, sql } from 'drizzle-orm';
import { getWIBMonthString, getWIBDateString, ensureStudentCountForMonth, ensureDailyStudentLogsTable } from '../lib/student';
import { logActivity } from '../lib/audit';
import { requireFinanceWrite } from '../lib/security';

const studentLogs = new Hono<{ Bindings: Bindings }>();

// 1. Current student status (quick helper for dashboard)
studentLogs.get('/current', async (c) => {
  const db = getDb(c.env.DB_KEUANGAN);
  await ensureDailyStudentLogsTable(c.env.DB_KEUANGAN);

  const todayStr = getWIBDateString();
  const currentMonthStr = getWIBMonthString();

  // Check today's daily log
  const todayLog = await db.query.dailyStudentLogs.findFirst({
    where: eq(schema.dailyStudentLogs.date, todayStr),
  });

  if (todayLog) {
    return c.json({
      date: todayStr,
      isToday: true,
      todayRecorded: true,
      studentCount: todayLog.studentCount,
      count: todayLog.studentCount,
      note: todayLog.note,
    });
  }

  // Check latest recorded daily log
  const latestDaily = await db.query.dailyStudentLogs.findFirst({
    orderBy: [desc(schema.dailyStudentLogs.date)],
  });

  if (latestDaily) {
    return c.json({
      date: todayStr,
      isToday: false,
      todayRecorded: false,
      lastRecordedDate: latestDaily.date,
      studentCount: latestDaily.studentCount,
      count: latestDaily.studentCount,
      note: latestDaily.note,
    });
  }

  // Fallback to KV or monthly logs
  const kvCount = c.env.KV_KEUANGAN ? await c.env.KV_KEUANGAN.get('active_students') : null;
  if (kvCount) {
    const parsedKV = parseInt(kvCount, 10);
    return c.json({
      date: todayStr,
      isToday: false,
      todayRecorded: false,
      studentCount: parsedKV,
      count: parsedKV,
      note: 'KV Active Students',
    });
  }

  const mLog = await db.query.monthlyStudentLogs.findFirst({
    where: eq(schema.monthlyStudentLogs.month, currentMonthStr),
  });

  const finalCount = mLog ? mLog.studentCount : 200;
  return c.json({
    date: todayStr,
    isToday: false,
    todayRecorded: false,
    studentCount: finalCount,
    count: finalCount,
    note: null,
  });
});

// 2. Daily Student Logs List
studentLogs.get('/daily', async (c) => {
  const db = getDb(c.env.DB_KEUANGAN);
  await ensureDailyStudentLogsTable(c.env.DB_KEUANGAN);

  const startDate = c.req.query('startDate');
  const endDate = c.req.query('endDate');
  const limit = c.req.query('limit') ? parseInt(c.req.query('limit')!) : 100;

  const todayStr = getWIBDateString();
  const currentMonthStr = getWIBMonthString();

  let conditions = sql`1=1`;
  if (startDate && endDate) {
    conditions = sql`${schema.dailyStudentLogs.date} >= ${startDate} and ${schema.dailyStudentLogs.date} <= ${endDate}`;
  } else if (startDate) {
    conditions = sql`${schema.dailyStudentLogs.date} >= ${startDate}`;
  } else if (endDate) {
    conditions = sql`${schema.dailyStudentLogs.date} <= ${endDate}`;
  }

  const logs = await db.query.dailyStudentLogs.findMany({
    where: conditions as any,
    orderBy: [desc(schema.dailyStudentLogs.date)],
    limit: limit,
  });

  const todayLog = logs.find((l: any) => l.date === todayStr);

  let latestCount = 200;
  if (todayLog) {
    latestCount = todayLog.studentCount;
  } else if (logs.length > 0) {
    latestCount = logs[0].studentCount;
  } else {
    const kvCount = c.env.KV_KEUANGAN ? await c.env.KV_KEUANGAN.get('active_students') : null;
    if (kvCount) {
      latestCount = parseInt(kvCount, 10);
    } else {
      const mLog = await db.query.monthlyStudentLogs.findFirst({
        where: eq(schema.monthlyStudentLogs.month, currentMonthStr),
      });
      if (mLog) latestCount = mLog.studentCount;
    }
  }

  const resolvedCount = todayLog ? todayLog.studentCount : latestCount;

  return c.json({
    todayDate: todayStr,
    todayRecorded: !!todayLog,
    isToday: !!todayLog,
    todayCount: resolvedCount,
    studentCount: resolvedCount,
    count: resolvedCount,
    latestLog: logs[0] || null,
    logs: logs,
  });
});

// 3. Upsert Daily Student Log
studentLogs.post('/daily', requireFinanceWrite, async (c) => {
  const body = await c.req.json();
  const db = getDb(c.env.DB_KEUANGAN);
  const payload = c.get('jwtPayload') as any;
  await ensureDailyStudentLogsTable(c.env.DB_KEUANGAN);

  const date = body.date || getWIBDateString();
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return c.json({ error: 'Format tanggal harus YYYY-MM-DD' }, 400);
  }

  const rawCount = body.studentCount !== undefined ? body.studentCount : body.count;
  const countNum = parseInt(rawCount, 10);
  if (isNaN(countNum) || countNum < 0) {
    return c.json({ error: 'Jumlah santri harus berupa angka positif' }, 400);
  }

  const note = body.note || null;
  const now = new Date().toISOString();

  try {
    const existing = await db.query.dailyStudentLogs.findFirst({
      where: eq(schema.dailyStudentLogs.date, date),
    });

    let recordId: number;

    if (existing) {
      await db.update(schema.dailyStudentLogs)
        .set({
          studentCount: countNum,
          note,
          updatedAt: now,
        })
        .where(eq(schema.dailyStudentLogs.date, date));
      recordId = existing.id;

      await logActivity(
        c.env.DB_KEUANGAN,
        payload?.sub || 'system',
        'UPDATE',
        'daily_student_logs',
        existing.id.toString(),
        { date, studentCount: countNum, note }
      );
    } else {
      const result = await db.insert(schema.dailyStudentLogs).values({
        date,
        studentCount: countNum,
        note,
        createdBy: payload?.sub || 'system',
        createdAt: now,
        updatedAt: now,
      }).returning();
      recordId = result[0].id;

      await logActivity(
        c.env.DB_KEUANGAN,
        payload?.sub || 'system',
        'CREATE',
        'daily_student_logs',
        recordId.toString(),
        { date, studentCount: countNum, note }
      );
    }

    // Keep KV in sync if it's today
    const todayStr = getWIBDateString();
    if (date === todayStr && c.env.KV_KEUANGAN) {
      await c.env.KV_KEUANGAN.put('active_students', countNum.toString());
    }

    // Also sync to monthlyStudentLogs for that month
    const monthStr = date.substring(0, 7);
    const existingMonth = await db.query.monthlyStudentLogs.findFirst({
      where: eq(schema.monthlyStudentLogs.month, monthStr),
    });
    if (existingMonth) {
      await db.update(schema.monthlyStudentLogs)
        .set({ studentCount: countNum, updatedAt: now })
        .where(eq(schema.monthlyStudentLogs.month, monthStr));
    } else {
      await db.insert(schema.monthlyStudentLogs).values({
        month: monthStr,
        studentCount: countNum,
        createdAt: now,
        updatedAt: now,
      });
    }

    return c.json({ success: true, id: recordId, date, studentCount: countNum });
  } catch (err: any) {
    return c.json({ error: err.message }, 400);
  }
});

// 4. Delete Daily Student Log
studentLogs.delete('/daily/:id', requireFinanceWrite, async (c) => {
  const idStr = c.req.param('id');
  const id = parseInt(idStr, 10);
  const db = getDb(c.env.DB_KEUANGAN);
  const payload = c.get('jwtPayload') as any;
  await ensureDailyStudentLogsTable(c.env.DB_KEUANGAN);

  try {
    const existing = await db.query.dailyStudentLogs.findFirst({
      where: eq(schema.dailyStudentLogs.id, id),
    });

    if (!existing) {
      return c.json({ error: 'Log harian tidak ditemukan' }, 404);
    }

    await db.delete(schema.dailyStudentLogs)
      .where(eq(schema.dailyStudentLogs.id, id));

    await logActivity(
      c.env.DB_KEUANGAN,
      payload?.sub || 'system',
      'DELETE',
      'daily_student_logs',
      id.toString(),
      existing
    );

    return c.json({ success: true });
  } catch (err: any) {
    return c.json({ error: err.message }, 400);
  }
});

// 5. Existing Monthly Endpoints (Backward Compatibility)
studentLogs.get('/', async (c) => {
  const db = getDb(c.env.DB_KEUANGAN);
  const currentMonthStr = getWIBMonthString();

  await ensureStudentCountForMonth(db, c.env.KV_KEUANGAN, currentMonthStr);

  const result = await db.query.monthlyStudentLogs.findMany({
    orderBy: [desc(schema.monthlyStudentLogs.month)],
  });

  return c.json(result);
});

studentLogs.post('/', requireFinanceWrite, async (c) => {
  const { month, studentCount } = await c.req.json();
  const db = getDb(c.env.DB_KEUANGAN);
  const payload = c.get('jwtPayload') as any;

  if (!month || !/^\d{4}-\d{2}$/.test(month)) {
    return c.json({ error: 'Format bulan harus YYYY-MM' }, 400);
  }

  const countNum = parseInt(studentCount, 10);
  if (isNaN(countNum) || countNum < 0) {
    return c.json({ error: 'Jumlah santri harus berupa angka positif' }, 400);
  }

  try {
    const existing = await db.query.monthlyStudentLogs.findFirst({
      where: eq(schema.monthlyStudentLogs.month, month),
    });

    if (existing) {
      await db.update(schema.monthlyStudentLogs)
        .set({
          studentCount: countNum,
          updatedAt: new Date().toISOString(),
        })
        .where(eq(schema.monthlyStudentLogs.month, month));

      await logActivity(
        c.env.DB_KEUANGAN,
        payload.sub,
        'UPDATE',
        'student_logs',
        existing.id.toString(),
        { month, studentCount: countNum }
      );
    } else {
      const result = await db.insert(schema.monthlyStudentLogs).values({
        month,
        studentCount: countNum,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }).returning();

      await logActivity(
        c.env.DB_KEUANGAN,
        payload.sub,
        'CREATE',
        'student_logs',
        result[0].id.toString(),
        { month, studentCount: countNum }
      );
    }

    const currentMonthStr = getWIBMonthString();
    if (month === currentMonthStr && c.env.KV_KEUANGAN) {
      await c.env.KV_KEUANGAN.put('active_students', countNum.toString());
    }

    return c.json({ success: true });
  } catch (err: any) {
    return c.json({ error: err.message }, 400);
  }
});

// 5. Configurable Daily Target HPP
studentLogs.get('/target-hpp', async (c) => {
  const kvVal = c.env.KV_KEUANGAN ? await c.env.KV_KEUANGAN.get('target_hpp_daily') : null;
  const target = kvVal ? parseInt(kvVal, 10) : 15000;
  return c.json({ targetHpp: target || 15000 });
});

studentLogs.post('/target-hpp', requireFinanceWrite, async (c) => {
  const body = await c.req.json();
  const target = parseInt(body.targetHpp !== undefined ? body.targetHpp : body.target, 10);
  if (isNaN(target) || target <= 0) {
    return c.json({ error: 'Target HPP harus berupa angka positif' }, 400);
  }
  if (c.env.KV_KEUANGAN) {
    await c.env.KV_KEUANGAN.put('target_hpp_daily', target.toString());
  }
  return c.json({ success: true, targetHpp: target });
});

export default studentLogs;
