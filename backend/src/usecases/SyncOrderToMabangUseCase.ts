import type { IOrderRepository, IEventRepository, ISyncRecordRepository, IMabangService } from "../types/index.js";
import { EventType, SyncState } from "../types/index.js";
import { Event, SyncRecord as SyncRecordEntity } from '../entities/index.js';

export class SyncOrderToMabangUseCase {
  constructor(
    private readonly orderRepository: IOrderRepository,
    private readonly syncRecordRepository: ISyncRecordRepository,
    private readonly eventRepository: IEventRepository,
    private readonly mabangService: IMabangService
  ) {}

  async execute(erpOrderId: string): Promise<{ success: boolean; error?: string; mabangOrderId?: string }> {
    const order = await this.orderRepository.findByErpOrderId(erpOrderId);
    if (!order) {
      throw new Error(`Order not found: ${erpOrderId}`);
    }

    const syncRecord = await this.syncRecordRepository.findByErpOrderId(erpOrderId);
    if (!syncRecord) {
      throw new Error(`Sync record not found: ${erpOrderId}`);
    }

    const syncEntity = new SyncRecordEntity(
      syncRecord.id,
      syncRecord.ecomflowOrderId,
      syncRecord.erpOrderId,
      syncRecord.mabangOrderId ?? null,
      syncRecord.state,
      syncRecord.lastError ?? null,
      syncRecord.retryCount,
      syncRecord.lastSyncAt ?? null,
      syncRecord.createdAt,
      syncRecord.updatedAt
    );

    if (syncEntity.isSynced()) {
      return { success: true, mabangOrderId: syncEntity.mabangOrderId ?? undefined };
    }

    try {
      const mabangInput = {
        platformOrderId: erpOrderId,
        shopId: order.organizationId,
        countryCode: order.deliveryAddress.countryCode,
        deliveryAddress: order.deliveryAddress,
        items: order.lines.map(line => ({
          mabangSKU: line.product.code,
          quantity: line.quantity,
          platformSku: line.product.code,
          erpOrderItemId: line.id,
        })),
      };

      const response = await this.mabangService.createOrder(mabangInput);

      if (!response.success || !response.orderId) {
        const updates = syncEntity.markFailed(response.error || 'Unknown error from Mabang');
        await this.syncRecordRepository.update(syncRecord.id, updates);

        await this.eventRepository.append(Event.create({
          type: EventType.ORDER_FAILED_WMS_PUSH,
          aggregateId: order.id,
          aggregateType: 'ORDER',
          payload: {
            orderId: order.id,
            error: response.error || 'Unknown error',
            retryCount: syncEntity.retryCount + 1,
          },
        }));

        return {
          success: false,
          error: response.error,
        };
      }

      const sentUpdates = syncEntity.markSentToWMS(response.orderId);
      await this.syncRecordRepository.update(syncRecord.id, sentUpdates);

      await this.eventRepository.append(Event.create({
        type: EventType.ORDER_SENT_TO_WMS,
        aggregateId: order.id,
        aggregateType: 'ORDER',
        payload: {
          orderId: order.id,
          mabangOrderId: response.orderId,
        },
      }));

      const ackUpdates = syncEntity.markAcknowledged();
      await this.syncRecordRepository.update(syncRecord.id, {
        ...sentUpdates,
        ...ackUpdates,
      });

      await this.eventRepository.append(Event.create({
        type: EventType.ORDER_ACKNOWLEDGED_BY_WMS,
        aggregateId: order.id,
        aggregateType: 'ORDER',
        payload: {
          orderId: order.id,
          mabangOrderId: response.orderId,
          status: 'ACKNOWLEDGED',
        },
      }));

      return { success: true, mabangOrderId: response.orderId };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      const updates = syncEntity.markFailed(errorMessage);
      await this.syncRecordRepository.update(syncRecord.id, updates);

      await this.eventRepository.append(Event.create({
        type: EventType.ORDER_FAILED_WMS_PUSH,
        aggregateId: order.id,
        aggregateType: 'ORDER',
        payload: {
          orderId: order.id,
          error: errorMessage,
          retryCount: syncEntity.retryCount + 1,
        },
      }));

      return {
        success: false,
        error: errorMessage,
      };
    }
  }
}
