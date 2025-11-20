import type { IReconciliationRepository, ReconciliationResult } from "../types/index.js";
import { getDatabase, reconciliationRuns } from "../database/index.js";
import { desc } from 'drizzle-orm';

export class DrizzleReconciliationRepository implements IReconciliationRepository {
  private db = getDatabase();

  async create(resultData: Omit<ReconciliationResult, 'id'>): Promise<ReconciliationResult> {
    const [created] = await this.db.insert(reconciliationRuns).values({
      runAt: resultData.runAt,
      summary: resultData.summary as any,
      discrepancies: resultData.discrepancies as any,
    }).returning();

    return this.mapToReconciliationResult(created);
  }

  async findLatest(): Promise<ReconciliationResult | null> {
    const [result] = await this.db.select()
      .from(reconciliationRuns)
      .orderBy(desc(reconciliationRuns.runAt))
      .limit(1);

    return result ? this.mapToReconciliationResult(result) : null;
  }

  async findAll(limit = 10): Promise<ReconciliationResult[]> {
    const results = await this.db.select()
      .from(reconciliationRuns)
      .orderBy(desc(reconciliationRuns.runAt))
      .limit(limit);

    return results.map(r => this.mapToReconciliationResult(r));
  }

  private mapToReconciliationResult(row: typeof reconciliationRuns.$inferSelect): ReconciliationResult {
    return {
      id: row.id,
      runAt: row.runAt,
      summary: row.summary as any,
      discrepancies: row.discrepancies as any,
    };
  }
}
