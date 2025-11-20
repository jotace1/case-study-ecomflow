import type { IEventRepository, BaseEvent } from "../types/index.js";
import { getDatabase, events } from "../database/index.js";
import { eq, desc } from 'drizzle-orm';

export class DrizzleEventRepository implements IEventRepository {
  private db = getDatabase();

  async append(eventData: Omit<BaseEvent, 'id' | 'createdAt'>): Promise<BaseEvent> {
    const [created] = await this.db.insert(events).values({
      type: eventData.type,
      aggregateId: eventData.aggregateId,
      aggregateType: eventData.aggregateType,
      payload: eventData.payload as any,
      metadata: eventData.metadata as any,
    }).returning();

    return this.mapToEvent(created);
  }

  async findByAggregateId(aggregateId: string): Promise<BaseEvent[]> {
    const results = await this.db.select()
      .from(events)
      .where(eq(events.aggregateId, aggregateId))
      .orderBy(desc(events.createdAt));

    return results.map(r => this.mapToEvent(r));
  }

  async findByType(type: string, limit = 100): Promise<BaseEvent[]> {
    const results = await this.db.select()
      .from(events)
      .where(eq(events.type, type as any))
      .orderBy(desc(events.createdAt))
      .limit(limit);

    return results.map(r => this.mapToEvent(r));
  }

  async findAll(limit = 100, offset = 0): Promise<BaseEvent[]> {
    const results = await this.db.select()
      .from(events)
      .orderBy(desc(events.createdAt))
      .limit(limit)
      .offset(offset);

    return results.map(r => this.mapToEvent(r));
  }

  private mapToEvent(row: typeof events.$inferSelect): BaseEvent {
    return {
      id: row.id,
      type: row.type as any,
      aggregateId: row.aggregateId,
      aggregateType: row.aggregateType as any,
      payload: row.payload as Record<string, unknown>,
      metadata: row.metadata as any,
      createdAt: row.createdAt,
    };
  }
}
