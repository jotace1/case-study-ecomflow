import type {
  IMabangService,
  MabangOrderInput,
  MabangOrderResponse,
  MabangStatusUpdate,
} from "../types/index.js";
import { randomUUID } from "crypto";

export class MabangServiceMock implements IMabangService {
  private orders = new Map<
    string,
    { input: MabangOrderInput; status: string; trackNumber?: string }
  >();
  private shouldFail = false;
  private failureRate = 0;
  private failedOnce = new Set<string>();
  private attemptCounts = new Map<string, number>();

  async createOrder(input: MabangOrderInput): Promise<MabangOrderResponse> {
    if (input.platformOrderId.includes("MULTI-RETRY")) {
      const attempts = this.attemptCounts.get(input.platformOrderId) || 0;
      this.attemptCounts.set(input.platformOrderId, attempts + 1);

      if (attempts < 3) {
        return {
          success: false,
          error: `WMS connection error (attempt ${
            attempts + 1
          }/3 - needs manual retry)`,
        };
      }
    }

    if (input.platformOrderId.includes("TIMEOUT")) {
      if (!this.failedOnce.has(input.platformOrderId)) {
        this.failedOnce.add(input.platformOrderId);
        return {
          success: false,
          error: "WMS timeout: Request took too long (retry will succeed)",
        };
      }
    }

    if (this.shouldFail || Math.random() < this.failureRate) {
      return {
        success: false,
        error: "WMS temporarily unavailable",
      };
    }

    const orderId = randomUUID();

    this.orders.set(orderId, {
      input,
      status: "PENDING",
    });

    setTimeout(() => {
      const order = this.orders.get(orderId);
      if (order) {
        order.status = "PROCESSING";
        order.trackNumber = `TRACK-${Date.now()}`;
      }
    }, 2000);

    return {
      success: true,
      orderId,
    };
  }

  async getOrderStatus(orderId: string): Promise<MabangStatusUpdate | null> {
    const order = this.orders.get(orderId);

    if (!order) {
      return null;
    }

    return {
      orderId,
      status: order.status,
      trackNumber: order.trackNumber,
      timestamp: new Date(),
    };
  }

  async updateOrderStatus(orderId: string, status: string): Promise<boolean> {
    const order = this.orders.get(orderId);

    if (!order) {
      return false;
    }

    order.status = status;
    return true;
  }

  setFailureMode(shouldFail: boolean): void {
    this.shouldFail = shouldFail;
  }

  setFailureRate(rate: number): void {
    this.failureRate = Math.max(0, Math.min(1, rate));
  }

  getOrder(orderId: string) {
    return this.orders.get(orderId);
  }

  getAllOrders() {
    return Array.from(this.orders.entries()).map(([id, data]) => ({
      id,
      ...data,
    }));
  }
}
