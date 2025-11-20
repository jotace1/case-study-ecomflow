import type { Context } from 'hono';
import type { IOrderRepository, ISyncRecordRepository, IEventRepository } from "../types/index.js";

export class OrdersHandler {
  constructor(
    private readonly orderRepository: IOrderRepository,
    private readonly syncRecordRepository: ISyncRecordRepository,
    private readonly eventRepository: IEventRepository
  ) {}

  async listOrders(c: Context) {
    try {
      const limit = parseInt(c.req.query('limit') || '50');
      const offset = parseInt(c.req.query('offset') || '0');

      const orders = await this.orderRepository.findAll(limit, offset);
      const syncRecords = await this.syncRecordRepository.findAll(limit, offset);

      const syncMap = new Map(syncRecords.map(sr => [sr.erpOrderId, sr]));

      const ordersWithSync = orders.map(order => ({
        ...order,
        syncState: syncMap.get(order.erpOrderId)?.state || 'UNKNOWN',
        mabangOrderId: syncMap.get(order.erpOrderId)?.mabangOrderId,
        lastError: syncMap.get(order.erpOrderId)?.lastError,
        retryCount: syncMap.get(order.erpOrderId)?.retryCount || 0,
      }));

      return c.json({ orders: ordersWithSync });
    } catch (error) {
      return c.json({ error: 'Failed to fetch orders' }, 500);
    }
  }

  async getOrder(c: Context) {
    try {
      const id = c.req.param('id');

      const order = await this.orderRepository.findById(id);
      if (!order) {
        return c.json({ error: 'Order not found' }, 404);
      }

      const syncRecord = await this.syncRecordRepository.findByErpOrderId(order.erpOrderId);
      const events = await this.eventRepository.findByAggregateId(order.id);

      return c.json({
        order,
        syncRecord,
        events: events.map(e => ({
          id: e.id,
          type: e.type,
          payload: e.payload,
          createdAt: e.createdAt,
        })),
      });
    } catch (error) {
      return c.json({ error: 'Failed to fetch order' }, 500);
    }
  }
}
