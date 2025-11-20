import type { ISyncRecordRepository, SyncRecord } from "../types/index.js";
import { SyncState } from "../types/index.js";
import { getDatabase, syncRecords } from "../database/index.js";
import { eq, desc } from 'drizzle-orm';

export class DrizzleSyncRecordRepository implements ISyncRecordRepository {
  private db = getDatabase();

  async create(recordData: Omit<SyncRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<SyncRecord> {
    const [created] = await this.db.insert(syncRecords).values({
      ecomflowOrderId: recordData.ecomflowOrderId,
      erpOrderId: recordData.erpOrderId,
      mabangOrderId: recordData.mabangOrderId,
      state: recordData.state,
      lastError: recordData.lastError,
      retryCount: recordData.retryCount,
      lastSyncAt: recordData.lastSyncAt,
    }).returning();

    return this.mapToSyncRecord(created);
  }

  async findById(id: string): Promise<SyncRecord | null> {
    const [record] = await this.db.select().from(syncRecords).where(eq(syncRecords.id, id)).limit(1);
    return record ? this.mapToSyncRecord(record) : null;
  }

  async findByErpOrderId(erpOrderId: string): Promise<SyncRecord | null> {
    const [record] = await this.db.select().from(syncRecords).where(eq(syncRecords.erpOrderId, erpOrderId)).limit(1);
    return record ? this.mapToSyncRecord(record) : null;
  }

  async findByState(state: string, limit = 100): Promise<SyncRecord[]> {
    const results = await this.db.select()
      .from(syncRecords)
      .where(eq(syncRecords.state, state as any))
      .orderBy(desc(syncRecords.createdAt))
      .limit(limit);

    return results.map(r => this.mapToSyncRecord(r));
  }

  async findAll(limit = 100, offset = 0): Promise<SyncRecord[]> {
    const results = await this.db.select()
      .from(syncRecords)
      .orderBy(desc(syncRecords.createdAt))
      .limit(limit)
      .offset(offset);

    return results.map(r => this.mapToSyncRecord(r));
  }

  async update(id: string, updates: Partial<SyncRecord>): Promise<SyncRecord> {
    const [updated] = await this.db.update(syncRecords)
      .set({
        ...updates,
        updatedAt: new Date(),
      })
      .where(eq(syncRecords.id, id))
      .returning();

    return this.mapToSyncRecord(updated);
  }

  private mapToSyncRecord(row: typeof syncRecords.$inferSelect): SyncRecord {
    return {
      id: row.id,
      ecomflowOrderId: row.ecomflowOrderId,
      erpOrderId: row.erpOrderId,
      mabangOrderId: row.mabangOrderId ?? null,
      state: row.state as SyncState,
      lastError: row.lastError ?? null,
      retryCount: row.retryCount,
      lastSyncAt: row.lastSyncAt ?? null,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }
}
