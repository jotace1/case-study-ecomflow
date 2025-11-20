import type { Context } from "hono";
import { mabangPushQueue } from "../queue/setup.js";
import { logger } from "../middleware/logger.js";
import type {
  IFailedSyncRepository,
  ISyncRecordRepository,
  IEventRepository,
  IOrderRepository,
} from "../types/index.js";
import { SyncState, EventType } from "../types/index.js";
import { Event } from "../entities/index.js";

export class FailedOrdersHandler {
  constructor(
    private readonly failedSyncRepository: IFailedSyncRepository,
    private readonly syncRecordRepository: ISyncRecordRepository,
    private readonly orderRepository: IOrderRepository,
    private readonly eventRepository: IEventRepository
  ) {}

  async listFailedOrders(c: Context) {
    try {
      const failedSyncs = await this.failedSyncRepository.findAll(100, 0);

      const formattedFailed = failedSyncs.map((sync) => ({
        id: sync.jobId,
        queue: sync.queue,
        data: sync.orderData,
        erpOrderId: sync.erpOrderId,
        failedReason: sync.failureReason,
        attemptsMade: sync.attemptsMade,
        finishedOn: sync.failedAt.getTime(),
      }));

      return c.json({
        total: formattedFailed.length,
        failed: formattedFailed,
      });
    } catch (error) {
      logger.error({ error }, "Failed to fetch failed orders");
      return c.json({ error: "Failed to fetch failed orders" }, 500);
    }
  }

  async retryFailedOrder(c: Context) {
    try {
      const { jobId } = c.req.param();
      const { queue } = await c.req.json();

      if (!jobId || !queue) {
        return c.json({ error: "Job ID and queue are required" }, 400);
      }

      const failedSync = await this.failedSyncRepository.findAll(100, 0);
      const sync = failedSync.find((s) => s.jobId === jobId);

      if (!sync) {
        return c.json({ error: "Failed order not found" }, 404);
      }

      await this.failedSyncRepository.delete(sync.erpOrderId);

      const syncRecord = await this.syncRecordRepository.findByErpOrderId(
        sync.erpOrderId
      );
      if (!syncRecord) {
        return c.json({ error: "Sync record not found" }, 404);
      }

      await this.syncRecordRepository.update(syncRecord.id, {
        state: SyncState.PENDING_SYNC,
        lastError: null,
        retryCount: syncRecord.retryCount + 1,
      });

      const order = await this.orderRepository.findByErpOrderId(
        sync.erpOrderId
      );
      if (order) {
        await this.eventRepository.append(
          Event.create({
            type: EventType.ORDER_MANUAL_RETRY,
            aggregateId: order.id,
            aggregateType: "ORDER",
            payload: {
              orderId: order.id,
              erpOrderId: sync.erpOrderId,
              previousFailureReason: sync.failureReason,
              retryCount: syncRecord.retryCount + 1,
              jobId: String(jobId),
            },
          })
        );
      }

      const job = await mabangPushQueue.add(
        "retry-failed-order",
        sync.orderData,
        {
          attempts: 3,
          backoff: {
            type: "exponential",
            delay: 1000,
          },
        }
      );

      return c.json({
        success: true,
        message: "Order queued for retry",
        erpOrderId: sync.erpOrderId,
        newJobId: job.id,
      });
    } catch (error) {
      logger.error(
        { error, jobId: c.req.param("jobId") },
        "Failed to retry order"
      );
      return c.json(
        {
          error: "Failed to retry order",
          details: error instanceof Error ? error.message : "Unknown error",
        },
        500
      );
    }
  }

  async getFailedOrderStats(c: Context) {
    try {
      const total = await this.failedSyncRepository.count();

      return c.json({
        total,
      });
    } catch (error) {
      logger.error({ error }, "Failed to fetch failed order stats");
      return c.json({ error: "Failed to fetch stats" }, 500);
    }
  }
}
