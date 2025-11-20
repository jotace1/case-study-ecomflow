import type { Context } from "hono";
import { logger } from "../middleware/logger.js";
import { getDatabase } from "../database/index.js";
import {
  orders,
  events,
  syncRecords,
  reconciliationRuns,
  failedSyncs,
} from "../database/schema.js";
import {
  fulfilSyncQueue,
  mabangPushQueue,
  mabangWebhookQueue,
  reconciliationQueue,
} from "../queue/setup.js";

export class SystemHandler {
  async resetDatabase(c: Context) {
    try {
      const db = getDatabase();

      logger.warn("Resetting database - deleting all data");

      await db.delete(failedSyncs);
      await db.delete(reconciliationRuns);
      await db.delete(events);
      await db.delete(syncRecords);
      await db.delete(orders);

      await Promise.all([
        fulfilSyncQueue.drain(true),
        mabangPushQueue.drain(true),
        mabangWebhookQueue.drain(true),
        reconciliationQueue.drain(true),
      ]);

      await Promise.all([
        fulfilSyncQueue.clean(0, 1000, "completed"),
        fulfilSyncQueue.clean(0, 1000, "failed"),
        mabangPushQueue.clean(0, 1000, "completed"),
        mabangPushQueue.clean(0, 1000, "failed"),
        mabangWebhookQueue.clean(0, 1000, "completed"),
        mabangWebhookQueue.clean(0, 1000, "failed"),
        reconciliationQueue.clean(0, 1000, "completed"),
        reconciliationQueue.clean(0, 1000, "failed"),
      ]);

      logger.info("Database reset complete");

      return c.json({
        success: true,
        message: "Database and queues cleared successfully",
        cleared: {
          tables: [
            "orders",
            "events",
            "sync_records",
            "reconciliation_runs",
            "failed_syncs",
          ],
          queues: [
            "fulfil_sync",
            "mabang_push",
            "mabang_webhook",
            "reconciliation",
          ],
        },
      });
    } catch (error) {
      logger.error({ error }, "Failed to reset database");
      return c.json(
        {
          error: "Failed to reset database",
          details: error instanceof Error ? error.message : "Unknown error",
        },
        500
      );
    }
  }
}
