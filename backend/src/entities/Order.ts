import type { Order as OrderType, OrderLine, Address, SyncState } from "../types/index.js";

export class Order {
  constructor(
    public readonly id: string,
    public readonly erpOrderId: string,
    public readonly organizationId: string,
    public readonly channelId: string,
    public readonly deliveryAddress: Address,
    public readonly lines: OrderLine[],
    public readonly createdAt: Date,
    public readonly updatedAt: Date
  ) {}

  static create(data: Omit<OrderType, 'id' | 'createdAt' | 'updatedAt'>): Omit<OrderType, 'id' | 'createdAt' | 'updatedAt'> {
    return {
      erpOrderId: data.erpOrderId,
      organizationId: data.organizationId,
      channelId: data.channelId,
      deliveryAddress: data.deliveryAddress,
      lines: data.lines,
    };
  }

  toJSON(): OrderType {
    return {
      id: this.id,
      erpOrderId: this.erpOrderId,
      organizationId: this.organizationId,
      channelId: this.channelId,
      deliveryAddress: this.deliveryAddress,
      lines: this.lines,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }

  getTotalItems(): number {
    return this.lines.reduce((sum, line) => sum + line.quantity, 0);
  }

  getTotalCustomsValue(): number {
    return this.lines.reduce((sum, line) => sum + line.unitCustomsValue * line.quantity, 0);
  }

  hasSublines(): boolean {
    return this.lines.some(line => line.sublines && line.sublines.length > 0);
  }
}
