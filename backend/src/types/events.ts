export enum EventType {
  ORDER_RECEIVED_FROM_ERP = 'ORDER_RECEIVED_FROM_ERP',
  ORDER_VALIDATED = 'ORDER_VALIDATED',
  ORDER_QUEUED_FOR_WMS = 'ORDER_QUEUED_FOR_WMS',
  ORDER_SENT_TO_WMS = 'ORDER_SENT_TO_WMS',
  ORDER_ACKNOWLEDGED_BY_WMS = 'ORDER_ACKNOWLEDGED_BY_WMS',
  ORDER_FAILED_WMS_PUSH = 'ORDER_FAILED_WMS_PUSH',
  ORDER_MANUAL_RETRY = 'ORDER_MANUAL_RETRY',
  SYNC_PERMANENTLY_FAILED = 'SYNC_PERMANENTLY_FAILED',
  SYNC_RETRY_SUCCESS = 'SYNC_RETRY_SUCCESS',
  WMS_STATUS_UPDATED = 'WMS_STATUS_UPDATED',
  RECONCILIATION_DISCREPANCY_DETECTED = 'RECONCILIATION_DISCREPANCY_DETECTED',
}

export interface BaseEvent {
  id: string;
  type: EventType;
  aggregateId: string;
  aggregateType: 'ORDER' | 'SYNC_RECORD' | 'RECONCILIATION';
  payload: Record<string, unknown>;
  metadata: {
    correlationId?: string;
    causationId?: string;
    userId?: string;
  };
  createdAt: Date;
}

export interface OrderReceivedEvent extends BaseEvent {
  type: EventType.ORDER_RECEIVED_FROM_ERP;
  payload: {
    erpOrderId: string;
    organizationId: string;
    channelId: string;
  };
}

export interface OrderValidatedEvent extends BaseEvent {
  type: EventType.ORDER_VALIDATED;
  payload: {
    orderId: string;
    erpOrderId: string;
  };
}

export interface OrderQueuedForWMSEvent extends BaseEvent {
  type: EventType.ORDER_QUEUED_FOR_WMS;
  payload: {
    orderId: string;
    queueJobId: string;
  };
}

export interface OrderSentToWMSEvent extends BaseEvent {
  type: EventType.ORDER_SENT_TO_WMS;
  payload: {
    orderId: string;
    mabangOrderId: string;
  };
}

export interface OrderAcknowledgedByWMSEvent extends BaseEvent {
  type: EventType.ORDER_ACKNOWLEDGED_BY_WMS;
  payload: {
    orderId: string;
    mabangOrderId: string;
    status: string;
  };
}

export interface OrderFailedWMSPushEvent extends BaseEvent {
  type: EventType.ORDER_FAILED_WMS_PUSH;
  payload: {
    orderId: string;
    error: string;
    retryCount: number;
  };
}

export interface WMSStatusUpdatedEvent extends BaseEvent {
  type: EventType.WMS_STATUS_UPDATED;
  payload: {
    mabangOrderId: string;
    status: string;
    trackNumber?: string;
  };
}

export interface ReconciliationDiscrepancyEvent extends BaseEvent {
  type: EventType.RECONCILIATION_DISCREPANCY_DETECTED;
  payload: {
    erpOrderId: string;
    discrepancyType: string;
    details: string;
  };
}

export interface SyncPermanentlyFailedEvent extends BaseEvent {
  type: EventType.SYNC_PERMANENTLY_FAILED;
  payload: {
    orderId: string;
    erpOrderId: string;
    error: string;
    attemptsMade: number;
    jobId: string;
    queue: string;
  };
}

export interface SyncRetrySuccessEvent extends BaseEvent {
  type: EventType.SYNC_RETRY_SUCCESS;
  payload: {
    orderId: string;
    erpOrderId: string;
    mabangOrderId: string;
    previousFailureReason: string;
  };
}

export interface OrderManualRetryEvent extends BaseEvent {
  type: EventType.ORDER_MANUAL_RETRY;
  payload: {
    orderId: string;
    erpOrderId: string;
    previousFailureReason: string;
    retryCount: number;
    jobId: string;
  };
}

export type DomainEvent =
  | OrderReceivedEvent
  | OrderValidatedEvent
  | OrderQueuedForWMSEvent
  | OrderSentToWMSEvent
  | OrderAcknowledgedByWMSEvent
  | OrderFailedWMSPushEvent
  | OrderManualRetryEvent
  | SyncPermanentlyFailedEvent
  | SyncRetrySuccessEvent
  | WMSStatusUpdatedEvent
  | ReconciliationDiscrepancyEvent;
