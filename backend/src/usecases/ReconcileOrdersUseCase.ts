import type { IOrderRepository, ISyncRecordRepository, IReconciliationRepository, IEventRepository, ReconciliationResult, Discrepancy } from "../types/index.js";
import { EventType } from "../types/index.js";
import { Event } from '../entities/index.js';

export class ReconcileOrdersUseCase {
  constructor(
    private readonly orderRepository: IOrderRepository,
    private readonly syncRecordRepository: ISyncRecordRepository,
    private readonly reconciliationRepository: IReconciliationRepository,
    private readonly eventRepository: IEventRepository
  ) {}

  async execute(): Promise<ReconciliationResult> {
    const orders = await this.orderRepository.findAll();
    const syncRecords = await this.syncRecordRepository.findAll();

    const syncMap = new Map(syncRecords.map(sr => [sr.erpOrderId, sr]));

    const discrepancies: Discrepancy[] = [];
    let inSync = 0;
    let onlyInErp = 0;
    let onlyInWms = 0;
    let statusMismatch = 0;

    for (const order of orders) {
      const syncRecord = syncMap.get(order.erpOrderId);

      if (!syncRecord) {
        discrepancies.push({
          erpOrderId: order.erpOrderId,
          type: 'MISSING_IN_WMS',
          details: 'Order exists in ERP but has no sync record',
        });
        onlyInErp++;

        await this.eventRepository.append(Event.create({
          type: EventType.RECONCILIATION_DISCREPANCY_DETECTED,
          aggregateId: order.id,
          aggregateType: 'ORDER',
          payload: {
            erpOrderId: order.erpOrderId,
            discrepancyType: 'MISSING_IN_WMS',
            details: 'Order exists in ERP but has no sync record',
          },
        }));

        continue;
      }

      if (syncRecord.state === 'FAILED') {
        discrepancies.push({
          erpOrderId: order.erpOrderId,
          type: 'STATUS_MISMATCH',
          details: `Order failed to sync: ${syncRecord.lastError}`,
        });
        statusMismatch++;

        await this.eventRepository.append(Event.create({
          type: EventType.RECONCILIATION_DISCREPANCY_DETECTED,
          aggregateId: order.id,
          aggregateType: 'ORDER',
          payload: {
            erpOrderId: order.erpOrderId,
            discrepancyType: 'STATUS_MISMATCH',
            details: `Order failed to sync: ${syncRecord.lastError}`,
          },
        }));

        continue;
      }

      if (syncRecord.state === 'ACKNOWLEDGED_BY_WMS') {
        inSync++;
      } else {
        discrepancies.push({
          erpOrderId: order.erpOrderId,
          type: 'STATUS_MISMATCH',
          details: `Order in ${syncRecord.state} state`,
        });
        statusMismatch++;
      }
    }

    const result: ReconciliationResult = {
      id: '',
      runAt: new Date(),
      summary: {
        inSync,
        onlyInErp,
        onlyInWms,
        statusMismatch,
      },
      discrepancies,
    };

    const saved = await this.reconciliationRepository.create(result);

    return saved;
  }
}
