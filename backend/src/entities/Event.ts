import type { BaseEvent, EventType } from "../types/index.js";
import { randomUUID } from 'crypto';

export class Event {
  constructor(
    public readonly id: string,
    public readonly type: EventType,
    public readonly aggregateId: string,
    public readonly aggregateType: 'ORDER' | 'SYNC_RECORD' | 'RECONCILIATION',
    public readonly payload: Record<string, unknown>,
    public readonly metadata: {
      correlationId?: string;
      causationId?: string;
      userId?: string;
    },
    public readonly createdAt: Date
  ) {}

  static create(data: {
    type: EventType;
    aggregateId: string;
    aggregateType: 'ORDER' | 'SYNC_RECORD' | 'RECONCILIATION';
    payload: Record<string, unknown>;
    metadata?: {
      correlationId?: string;
      causationId?: string;
      userId?: string;
    };
  }): Omit<BaseEvent, 'id' | 'createdAt'> {
    return {
      type: data.type,
      aggregateId: data.aggregateId,
      aggregateType: data.aggregateType,
      payload: data.payload,
      metadata: data.metadata || {},
    };
  }

  toJSON(): BaseEvent {
    return {
      id: this.id,
      type: this.type,
      aggregateId: this.aggregateId,
      aggregateType: this.aggregateType,
      payload: this.payload,
      metadata: this.metadata,
      createdAt: this.createdAt,
    };
  }
}
