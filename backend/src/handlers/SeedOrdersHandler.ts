import type { Context } from "hono";
import { logger } from "../middleware/logger.js";
import { metrics } from "../middleware/metrics.js";
import { fulfilSyncQueue } from "../queue/setup.js";
import { ErpOrderInputSchema } from "../validation/index.js";

interface GenerateOrdersRequest {
  successCount: number;
  retrySuccessCount: number;
  manualRetryCount: number;
}

export class SeedOrdersHandler {
  async generateOrders(c: Context) {
    try {
      const body = (await c.req.json()) as GenerateOrdersRequest;
      const { successCount, retrySuccessCount, manualRetryCount } = body;

      if (
        typeof successCount !== "number" ||
        typeof retrySuccessCount !== "number" ||
        typeof manualRetryCount !== "number"
      ) {
        return c.json(
          { error: "Invalid input: all counts must be numbers" },
          400
        );
      }

      if (successCount < 0 || retrySuccessCount < 0 || manualRetryCount < 0) {
        return c.json(
          { error: "Invalid input: counts cannot be negative" },
          400
        );
      }

      const totalOrders = successCount + retrySuccessCount + manualRetryCount;
      if (totalOrders > 100) {
        return c.json({ error: "Maximum 100 orders allowed per batch" }, 400);
      }

      const timestamp = Date.now();
      const orders: any[] = [];

      for (let i = 0; i < successCount; i++) {
        orders.push(this.createValidOrder(timestamp, i + 1));
      }

      for (let i = 0; i < retrySuccessCount; i++) {
        orders.push(this.createRetryOrder(timestamp, i + 1));
      }

      for (let i = 0; i < manualRetryCount; i++) {
        orders.push(this.createMultiRetryOrder(timestamp, i + 1));
      }

      const results = await Promise.allSettled(
        orders.map(async (order) => {
          const validated = ErpOrderInputSchema.parse(order);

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

          metrics.ordersReceived.inc({
            organization_id: validated.organizationId,
          });
          return { erpOrderId: validated.erpOrderId };
        })
      );

      const successful = results.filter((r) => r.status === "fulfilled").length;
      const failed = results.filter((r) => r.status === "rejected").length;

      logger.info(
        {
          successCount,
          retrySuccessCount,
          manualRetryCount,
          successful,
          failed,
        },
        "Generated and submitted orders"
      );

      return c.json({
        success: true,
        message: `Generated ${totalOrders} orders`,
        stats: {
          total: totalOrders,
          successful,
          failed,
          breakdown: {
            successOrders: successCount,
            retryOrders: retrySuccessCount,
            manualRetryOrders: manualRetryCount,
          },
        },
      });
    } catch (error) {
      logger.error({ error }, "Failed to generate orders");
      return c.json(
        {
          error: "Failed to generate orders",
          details: error instanceof Error ? error.message : "Unknown error",
        },
        500
      );
    }
  }

  private createValidOrder(timestamp: number, index: number) {
    const products = [
      {
        name: "Premium Laptop Bag",
        code: "SKU-BAG-001",
        hsCode: "4202920000",
        price: 45.99,
      },
      {
        name: "Wireless Headphones",
        code: "SKU-AUDIO-050",
        hsCode: "8518300000",
        price: 89.99,
      },
      {
        name: "Smart Watch",
        code: "SKU-WATCH-500",
        hsCode: "9102110000",
        price: 199.99,
      },
      {
        name: "Mechanical Keyboard",
        code: "SKU-KEYBOARD-200",
        hsCode: "8471607000",
        price: 89.99,
      },
      {
        name: "USB-C Cable",
        code: "SKU-CABLE-010",
        hsCode: "8544421000",
        price: 12.5,
      },
    ];

    const cities = [
      { name: "Barcelona", zip: "08001", code: "B" },
      { name: "Madrid", zip: "28013", code: "M" },
      { name: "Valencia", zip: "46001", code: "V" },
      { name: "Sevilla", zip: "41010", code: "SE" },
    ];

    const product = products[index % products.length];
    const city = cities[index % cities.length];

    return {
      erpOrderId: `ORD-${timestamp}-VALID-${String(index).padStart(3, "0")}`,
      organizationId: `org-${index % 5}`,
      channelId: "shopify-store",
      deliveryAddress: {
        name: `Customer ${index}`,
        address1: `${index} Main Street`,
        city: city.name,
        zip: city.zip,
        countryCode: "ES",
        subdivisionCode: city.code,
        phone: `+3461${String(index).padStart(7, "0")}`,
      },
      lines: [
        {
          id: 1,
          product: {
            id: 100 + index,
            name: product.name,
            code: product.code,
            hsCode: product.hsCode,
          },
          quantity: (index % 3) + 1,
          currency: "EUR",
          unitCustomsValue: product.price,
        },
      ],
    };
  }

  private createRetryOrder(timestamp: number, index: number) {
    return {
      erpOrderId: `ORD-${timestamp}-TIMEOUT-${String(index).padStart(3, "0")}`,
      organizationId: `org-retry-${index}`,
      channelId: "amazon-store",
      deliveryAddress: {
        name: `Retry Customer ${index}`,
        address1: `${index} Retry Avenue`,
        city: "Malaga",
        zip: "29001",
        countryCode: "ES",
        subdivisionCode: "MA",
        phone: `+3462${String(index).padStart(7, "0")}`,
      },
      lines: [
        {
          id: 1,
          product: {
            id: 300 + index,
            name: "Wireless Charger",
            code: "SKU-CHARGER-050",
            hsCode: "8504401000",
          },
          quantity: (index % 5) + 1,
          currency: "EUR",
          unitCustomsValue: 29.99,
        },
      ],
    };
  }

  private createMultiRetryOrder(timestamp: number, index: number) {
    return {
      erpOrderId: `ORD-${timestamp}-MULTI-RETRY-${String(index).padStart(
        3,
        "0"
      )}`,
      organizationId: `org-unstable-${index}`,
      channelId: "woocommerce-store",
      deliveryAddress: {
        name: `Manual Retry Customer ${index}`,
        address1: `${index} Manual Retry Boulevard`,
        city: "Bilbao",
        zip: "48001",
        countryCode: "ES",
        subdivisionCode: "BI",
        phone: `+3463${String(index).padStart(7, "0")}`,
      },
      lines: [
        {
          id: 1,
          product: {
            id: 400 + index,
            name: "Gaming Mouse Pro",
            code: "SKU-MOUSE-500",
            hsCode: "8471607000",
          },
          quantity: (index % 3) + 1,
          currency: "EUR",
          unitCustomsValue: 79.99,
        },
      ],
    };
  }
}
