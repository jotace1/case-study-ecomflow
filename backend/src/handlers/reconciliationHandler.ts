import type { Context } from "hono";
import type { IReconciliationRepository } from "../types/index.js";
import { reconciliationQueue } from "../queue/setup.js";
import { logger } from "../middleware/logger.js";

export class ReconciliationHandler {
  constructor(
    private readonly reconciliationRepository: IReconciliationRepository
  ) {}

  async getLatestReconciliation(c: Context) {
    try {
      const latest = await this.reconciliationRepository.findLatest();

      if (!latest) {
        return c.json({ message: "No reconciliation runs found" }, 404);
      }

      return c.json(latest);
    } catch (error) {
      logger.error({ error }, "Failed to fetch reconciliation");
      return c.json({ error: "Failed to fetch reconciliation" }, 500);
    }
  }

  async listReconciliations(c: Context) {
    try {
      const limit = parseInt(c.req.query("limit") || "10");
      const results = await this.reconciliationRepository.findAll(limit);

      return c.json({ reconciliations: results });
    } catch (error) {
      logger.error({ error }, "Failed to fetch reconciliations");
      return c.json({ error: "Failed to fetch reconciliations" }, 500);
    }
  }

  async triggerReconciliation(c: Context) {
    try {
      await reconciliationQueue.add(
        "reconcile",
        {},
        {
          removeOnComplete: 100,
        }
      );

      logger.info("Reconciliation triggered manually");

      return c.json({ message: "Reconciliation job queued" }, 202);
    } catch (error) {
      logger.error({ error }, "Failed to trigger reconciliation");
      return c.json({ error: "Failed to trigger reconciliation" }, 500);
    }
  }
}
