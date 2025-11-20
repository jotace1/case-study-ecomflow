import { eq } from 'drizzle-orm';
import { getDatabase } from '../database/index.js';
import { failedSyncs } from '../database/schema.js';
import type { IFailedSyncRepository, FailedSync } from '../types/index.js';

export class DrizzleFailedSyncRepository implements IFailedSyncRepository {
  async create(failedSync: Omit<FailedSync, 'id' | 'failedAt'>): Promise<FailedSync> {
    const db = getDatabase();

    const [created] = await db
      .insert(failedSyncs)
      .values({
        orderId: failedSync.orderId,
        erpOrderId: failedSync.erpOrderId,
        jobId: failedSync.jobId,
        queue: failedSync.queue,
        failureReason: failedSync.failureReason,
        attemptsMade: failedSync.attemptsMade,
        orderData: failedSync.orderData,
      })
      .returning();

    return {
      id: created.id,
      orderId: created.orderId,
      erpOrderId: created.erpOrderId,
      jobId: created.jobId,
      queue: created.queue,
      failureReason: created.failureReason,
      attemptsMade: created.attemptsMade,
      failedAt: created.failedAt,
      orderData: created.orderData as Record<string, unknown>,
    };
  }

  async findByErpOrderId(erpOrderId: string): Promise<FailedSync | null> {
    const db = getDatabase();

    const [row] = await db
      .select()
      .from(failedSyncs)
      .where(eq(failedSyncs.erpOrderId, erpOrderId))
      .limit(1);

    if (!row) return null;

    return {
      id: row.id,
      orderId: row.orderId,
      erpOrderId: row.erpOrderId,
      jobId: row.jobId,
      queue: row.queue,
      failureReason: row.failureReason,
      attemptsMade: row.attemptsMade,
      failedAt: row.failedAt,
      orderData: row.orderData as Record<string, unknown>,
    };
  }

  async findAll(limit = 100, offset = 0): Promise<FailedSync[]> {
    const db = getDatabase();

    const rows = await db
      .select()
      .from(failedSyncs)
      .limit(limit)
      .offset(offset)
      .orderBy(failedSyncs.failedAt);

    return rows.map(row => ({
      id: row.id,
      orderId: row.orderId,
      erpOrderId: row.erpOrderId,
      jobId: row.jobId,
      queue: row.queue,
      failureReason: row.failureReason,
      attemptsMade: row.attemptsMade,
      failedAt: row.failedAt,
      orderData: row.orderData as Record<string, unknown>,
    }));
  }

  async delete(erpOrderId: string): Promise<void> {
    const db = getDatabase();

    await db
      .delete(failedSyncs)
      .where(eq(failedSyncs.erpOrderId, erpOrderId));
  }

  async count(): Promise<number> {
    const db = getDatabase();

    const [result] = await db
      .select({ count: failedSyncs.id })
      .from(failedSyncs);

    return Number(result?.count || 0);
  }
}
