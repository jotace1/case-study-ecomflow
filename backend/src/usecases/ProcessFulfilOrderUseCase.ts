import type { IOrderRepository, IEventRepository, ISyncRecordRepository, IFulfilService, ErpOrderInput } from "../types/index.js";
import { EventType } from "../types/index.js";
import { Order, SyncRecord, Event } from '../entities/index.js';

export class ProcessFulfilOrderUseCase {
  constructor(
    private readonly orderRepository: IOrderRepository,
    private readonly eventRepository: IEventRepository,
    private readonly syncRecordRepository: ISyncRecordRepository,
    private readonly fulfilService: IFulfilService
  ) {}

  async execute(input: ErpOrderInput): Promise<{ orderId: string; syncRecordId: string }> {
    const existingOrder = await this.orderRepository.findByErpOrderId(input.erpOrderId);
    if (existingOrder) {
      const existingSync = await this.syncRecordRepository.findByErpOrderId(input.erpOrderId);
      return {
        orderId: existingOrder.id,
        syncRecordId: existingSync!.id,
      };
    }

    const isValid = await this.fulfilService.validateOrder(input);
    if (!isValid) {
      throw new Error('Invalid order from Fulfil');
    }

    const order = await this.orderRepository.create({
      erpOrderId: input.erpOrderId,
      organizationId: input.organizationId,
      channelId: input.channelId,
      deliveryAddress: input.deliveryAddress,
      lines: input.lines.map(line => ({
        id: String(line.id),
        product: line.product,
        quantity: line.quantity,
        currency: line.currency,
        unitCustomsValue: line.unitCustomsValue,
        sublines: line.sublines?.map(subline => ({
          id: String(subline.id),
          product: subline.product,
          quantity: subline.quantity,
        })),
      })),
    });

    await this.eventRepository.append(Event.create({
      type: EventType.ORDER_RECEIVED_FROM_ERP,
      aggregateId: order.id,
      aggregateType: 'ORDER',
      payload: {
        erpOrderId: input.erpOrderId,
        organizationId: input.organizationId,
        channelId: input.channelId,
      },
    }));

    await this.eventRepository.append(Event.create({
      type: EventType.ORDER_VALIDATED,
      aggregateId: order.id,
      aggregateType: 'ORDER',
      payload: {
        orderId: order.id,
        erpOrderId: input.erpOrderId,
      },
    }));

    const syncRecord = await this.syncRecordRepository.create(SyncRecord.create({
      ecomflowOrderId: order.id,
      erpOrderId: input.erpOrderId,
    }));

    return {
      orderId: order.id,
      syncRecordId: syncRecord.id,
    };
  }
}
