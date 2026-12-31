import { desc, eq } from 'drizzle-orm';
import * as schema from '../schema';

// Get current date shifted to Western Indonesian Time (WIB, UTC+7)
export const getWIBDate = (): Date => {
  return new Date(new Date().getTime() + 7 * 60 * 60 * 1000);
};

// Format a date to YYYY-MM in WIB
export const getWIBMonthString = (date: Date = getWIBDate()): string => {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
};

// Format a date to YYYY-MM-DD in WIB
export const getWIBDateString = (date: Date = getWIBDate()): string => {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

let dailyStudentLogsChecked = false;

// Ensure daily student logs table exists in D1 (once per Worker isolate)
export async function ensureDailyStudentLogsTable(d1: any) {
  if (dailyStudentLogsChecked) return;
  try {
    await d1.prepare(`
      CREATE TABLE IF NOT EXISTS daily_student_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        date TEXT NOT NULL UNIQUE,
        student_count INTEGER NOT NULL,
        note TEXT,
        created_by TEXT,
        created_at TEXT,
        updated_at TEXT
      )
    `).run();
    dailyStudentLogsChecked = true;
  } catch (err) {
    console.error('Error ensuring daily_student_logs table:', err);
  }
}

// Calculate previous month string (YYYY-MM)
export const getPreviousMonthString = (monthStr: string): string => {
  const [year, month] = monthStr.split('-').map(Number);
  let prevYear = year;
  let prevMonth = month - 1;
  if (prevMonth === 0) {
    prevMonth = 12;
    prevYear = year - 1;
  }
  return `${prevYear}-${String(prevMonth).padStart(2, '0')}`;
};

// Ensure a student log exists for a given month
export async function ensureStudentCountForMonth(
  db: any,
  kv: KVNamespace,
  monthStr: string
): Promise<number> {
  // 1. Check if record exists for this month
  const existing = await db.query.monthlyStudentLogs.findFirst({
    where: eq(schema.monthlyStudentLogs.month, monthStr),
  });

  if (existing) {
    return existing.studentCount;
  }

  // 2. If not, find the student count of the previous month
  const prevMonthStr = getPreviousMonthString(monthStr);
  const prevRecord = await db.query.monthlyStudentLogs.findFirst({
    where: eq(schema.monthlyStudentLogs.month, prevMonthStr),
  });

  let studentCount = 200; // default
  if (prevRecord) {
    studentCount = prevRecord.studentCount;
  } else {
    // try to get from KV as fallback
    const kvVal = kv ? await kv.get('active_students') : null;
    if (kvVal) {
      studentCount = parseInt(kvVal);
    } else {
      // Or search the most recent record overall in monthlyStudentLogs
      const latestRecord = await db.query.monthlyStudentLogs.findFirst({
        orderBy: [desc(schema.monthlyStudentLogs.month)],
      });
      if (latestRecord) {
        studentCount = latestRecord.studentCount;
      }
    }
  }

  // 3. Create the log for this month
  try {
    await db.insert(schema.monthlyStudentLogs).values({
      month: monthStr,
      studentCount: studentCount,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    // If it's the current month, also keep KV in sync as a fallback
    const currentMonthStr = getWIBMonthString();
    if (monthStr === currentMonthStr && kv) {
      await kv.put('active_students', studentCount.toString());
    }
  } catch (err) {
    console.error('Failed to auto-insert student log', err);
  }

  return studentCount;
}
