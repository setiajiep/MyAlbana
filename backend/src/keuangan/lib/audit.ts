import { getDb } from './db';
import * as schema from '../schema';

export async function logActivity(
  dbOrD1: any,
  userId: string,
  action: string,
  entity: string,
  entityId?: string | number | null,
  details?: any,
  ipAddress?: string
) {
  try {
    const db = dbOrD1 && typeof dbOrD1.insert === 'function' ? dbOrD1 : getDb(dbOrD1);
    await db.insert(schema.auditLogs).values({
      userId: userId || 'system',
      action,
      entity,
      entityId: entityId !== undefined && entityId !== null ? String(entityId) : null,
      details: details ? (typeof details === 'string' ? details : JSON.stringify(details)) : null,
      ipAddress: ipAddress || null,
      createdAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error('Failed to log activity:', err);
  }
}
