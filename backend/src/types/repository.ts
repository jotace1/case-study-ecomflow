import type { BaseEvent, Order, SyncRecord, ReconciliationResult, MabangOrder, MabangOrderItem, FailedSync } from './index.js';

export interface IOrderRepository {
  create(order: Omit<Order, 'id' | 'createdAt' | 'updatedAt'>): Promise<Order>;
  findById(id: string): Promise<Order | null>;
  findByErpOrderId(erpOrderId: string): Promise<Order | null>;
  findAll(limit?: number, offset?: number): Promise<Order[]>;
  update(id: string, updates: Partial<Order>): Promise<Order>;
}

export interface IEventRepository {
  append(event: Omit<BaseEvent, 'id' | 'createdAt'>): Promise<BaseEvent>;
  findByAggregateId(aggregateId: string): Promise<BaseEvent[]>;
  findByType(type: string, limit?: number): Promise<BaseEvent[]>;
  findAll(limit?: number, offset?: number): Promise<BaseEvent[]>;
}

export interface ISyncRecordRepository {
  create(record: Omit<SyncRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<SyncRecord>;
  findById(id: string): Promise<SyncRecord | null>;
  findByErpOrderId(erpOrderId: string): Promise<SyncRecord | null>;
  findByState(state: string, limit?: number): Promise<SyncRecord[]>;
  update(id: string, updates: Partial<SyncRecord>): Promise<SyncRecord>;
  findAll(limit?: number, offset?: number): Promise<SyncRecord[]>;
}

export interface IMabangOrderRepository {
  create(order: Omit<MabangOrder, 'id' | 'createdAt'>): Promise<MabangOrder>;
  findById(id: string): Promise<MabangOrder | null>;
  findByPlatformOrderId(platformOrderId: string): Promise<MabangOrder | null>;
  findAll(limit?: number, offset?: number): Promise<MabangOrder[]>;
  update(id: string, updates: Partial<MabangOrder>): Promise<MabangOrder>;
}

export interface IMabangOrderItemRepository {
  create(item: Omit<MabangOrderItem, 'id'>): Promise<MabangOrderItem>;
  findByOrderId(orderId: string): Promise<MabangOrderItem[]>;
  findAll(limit?: number): Promise<MabangOrderItem[]>;
}

export interface IReconciliationRepository {
  create(result: Omit<ReconciliationResult, 'id'>): Promise<ReconciliationResult>;
  findLatest(): Promise<ReconciliationResult | null>;
  findAll(limit?: number): Promise<ReconciliationResult[]>;
}

export interface IFailedSyncRepository {
  create(failedSync: Omit<FailedSync, 'id' | 'failedAt'>): Promise<FailedSync>;
  findByErpOrderId(erpOrderId: string): Promise<FailedSync | null>;
  findAll(limit?: number, offset?: number): Promise<FailedSync[]>;
  delete(erpOrderId: string): Promise<void>;
  count(): Promise<number>;
}
