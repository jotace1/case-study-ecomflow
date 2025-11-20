import type { IOrderRepository, Order } from "../types/index.js";
import { getDatabase, orders } from "../database/index.js";
import { eq } from 'drizzle-orm';

export class DrizzleOrderRepository implements IOrderRepository {
  private db = getDatabase();

  async create(orderData: Omit<Order, 'id' | 'createdAt' | 'updatedAt'>): Promise<Order> {
    const [created] = await this.db.insert(orders).values({
      erpOrderId: orderData.erpOrderId,
      organizationId: orderData.organizationId,
      channelId: orderData.channelId,
      deliveryAddress: orderData.deliveryAddress as any,
      lines: orderData.lines as any,
    }).returning();

    return this.mapToOrder(created);
  }

  async findById(id: string): Promise<Order | null> {
    const [order] = await this.db.select().from(orders).where(eq(orders.id, id)).limit(1);
    return order ? this.mapToOrder(order) : null;
  }

  async findByErpOrderId(erpOrderId: string): Promise<Order | null> {
    const [order] = await this.db.select().from(orders).where(eq(orders.erpOrderId, erpOrderId)).limit(1);
    return order ? this.mapToOrder(order) : null;
  }

  async findAll(limit = 100, offset = 0): Promise<Order[]> {
    const results = await this.db.select().from(orders).limit(limit).offset(offset);
    return results.map(r => this.mapToOrder(r));
  }

  async update(id: string, updates: Partial<Order>): Promise<Order> {
    const [updated] = await this.db.update(orders)
      .set({
        ...updates,
        deliveryAddress: updates.deliveryAddress as any,
        lines: updates.lines as any,
        updatedAt: new Date(),
      })
      .where(eq(orders.id, id))
      .returning();

    return this.mapToOrder(updated);
  }

  private mapToOrder(row: typeof orders.$inferSelect): Order {
    return {
      id: row.id,
      erpOrderId: row.erpOrderId,
      organizationId: row.organizationId,
      channelId: row.channelId,
      deliveryAddress: row.deliveryAddress as any,
      lines: row.lines as any,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }
}
