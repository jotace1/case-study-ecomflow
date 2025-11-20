import type { IEventRepository, ISyncRecordRepository, MabangStatusUpdate } from "../types/index.js";
import { EventType } from "../types/index.js";
import { Event } from '../entities/index.js';

export class HandleMabangWebhookUseCase {
  constructor(
    private readonly syncRecordRepository: ISyncRecordRepository,
    private readonly eventRepository: IEventRepository
  ) {}

  async execute(update: MabangStatusUpdate): Promise<void> {
    const syncRecord = await this.syncRecordRepository.findByErpOrderId(update.orderId);

    if (!syncRecord) {
      throw new Error(`Sync record not found for order: ${update.orderId}`);
    }

    await this.eventRepository.append(Event.create({
      type: EventType.WMS_STATUS_UPDATED,
      aggregateId: syncRecord.ecomflowOrderId,
      aggregateType: 'ORDER',
      payload: {
        mabangOrderId: syncRecord.mabangOrderId || update.orderId,
        status: update.status,
        trackNumber: update.trackNumber,
      },
    }));
  }
}
