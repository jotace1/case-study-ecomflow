import type { Context } from "hono";
import type { ErpOrderInput } from "../types/index.js";
import { ErpOrderInputSchema } from "../validation/index.js";
import { fulfilSyncQueue } from "../queue/setup.js";
import { logger } from "../middleware/logger.js";
import { metrics } from "../middleware/metrics.js";

export async function handleFulfilWebhook(c: Context) {
  try {
    const body = await c.req.json();
    const validated = ErpOrderInputSchema.parse(body);

    await fulfilSyncQueue.add("process-fulfil-order", validated, {
      jobId: validated.erpOrderId,
      attempts: 3,
      backoff: {
        type: "exponential",
        delay: 1000,
      },
      removeOnComplete: 100,
      removeOnFail: false,
    });

    logger.info(
      { erpOrderId: validated.erpOrderId },
      "Order queued for processing"
    );
    metrics.ordersReceived.inc({ organization_id: validated.organizationId });

    return c.json(
      {
        success: true,
        erpOrderId: validated.erpOrderId,
        message: "Order queued for processing",
      },
      202
    );
  } catch (error) {
    logger.error({ error }, "Failed to process Fulfil webhook");

    if (error instanceof Error && error.name === "ZodError") {
      return c.json(
        { error: "Invalid order payload", details: error.message },
        400
      );
    }

    return c.json({ error: "Internal server error" }, 500);
  }
}
