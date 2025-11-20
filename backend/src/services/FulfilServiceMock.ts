import type { IFulfilService, ErpOrderInput } from "../types/index.js";

export class FulfilServiceMock implements IFulfilService {
  private orders = new Map<string, ErpOrderInput>();

  async validateOrder(input: ErpOrderInput): Promise<boolean> {
    if (!input.erpOrderId || !input.organizationId || !input.channelId) {
      return false;
    }

    if (!input.deliveryAddress || !input.lines || input.lines.length === 0) {
      return false;
    }

    return true;
  }

  async getOrder(erpOrderId: string): Promise<ErpOrderInput | null> {
    return this.orders.get(erpOrderId) || null;
  }

  registerOrder(order: ErpOrderInput): void {
    this.orders.set(order.erpOrderId, order);
  }
}
