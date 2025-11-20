import { pgTable, text, timestamp, integer, jsonb, uuid, pgEnum, boolean } from 'drizzle-orm/pg-core';

export const syncStateEnum = pgEnum('sync_state', ['PENDING_SYNC', 'SENT_TO_WMS', 'ACKNOWLEDGED_BY_WMS', 'FAILED']);

export const issueStatusEnum = pgEnum('issue_status', ['NO_ISSUE', 'UNRESOLVED', 'RESOLVED']);

export const eventTypeEnum = pgEnum('event_type', [
  'ORDER_RECEIVED_FROM_ERP',
  'ORDER_VALIDATED',
  'ORDER_QUEUED_FOR_WMS',
  'ORDER_SENT_TO_WMS',
  'ORDER_ACKNOWLEDGED_BY_WMS',
  'ORDER_FAILED_WMS_PUSH',
  'ORDER_MANUAL_RETRY',
  'SYNC_PERMANENTLY_FAILED',
  'SYNC_RETRY_SUCCESS',
  'WMS_STATUS_UPDATED',
  'RECONCILIATION_DISCREPANCY_DETECTED',
]);

export const aggregateTypeEnum = pgEnum('aggregate_type', ['ORDER', 'SYNC_RECORD', 'RECONCILIATION']);

export const orders = pgTable('orders', {
  id: uuid('id').defaultRandom().primaryKey(),
  erpOrderId: text('erp_order_id').notNull().unique(),
  organizationId: text('organization_id').notNull(),
  channelId: text('channel_id').notNull(),
  deliveryAddress: jsonb('delivery_address').notNull(),
  lines: jsonb('lines').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const events = pgTable('events', {
  id: uuid('id').defaultRandom().primaryKey(),
  type: eventTypeEnum('type').notNull(),
  aggregateId: text('aggregate_id').notNull(),
  aggregateType: aggregateTypeEnum('aggregate_type').notNull(),
  payload: jsonb('payload').notNull(),
  metadata: jsonb('metadata').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const syncRecords = pgTable('sync_records', {
  id: uuid('id').defaultRandom().primaryKey(),
  ecomflowOrderId: uuid('ecomflow_order_id').notNull().references(() => orders.id),
  erpOrderId: text('erp_order_id').notNull().unique(),
  mabangOrderId: text('mabang_order_id'),
  state: syncStateEnum('state').notNull().default('PENDING_SYNC'),
  lastError: text('last_error'),
  retryCount: integer('retry_count').notNull().default(0),
  lastSyncAt: timestamp('last_sync_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const mabangOrders = pgTable('mabang_orders', {
  id: uuid('id').defaultRandom().primaryKey(),
  platformOrderId: text('platform_order_id').unique(),
  shopId: text('shop_id').notNull(),
  orderStatus: text('order_status'),
  trackNumber: text('track_number'),
  countryCode: text('country_code'),
  issueStatus: issueStatusEnum('issue_status').notNull().default('NO_ISSUE'),
  isManualHold: boolean('is_manual_hold').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const mabangOrderItems = pgTable('mabang_order_items', {
  id: uuid('id').defaultRandom().primaryKey(),
  orderId: uuid('order_id').notNull().references(() => mabangOrders.id),
  mabangSKU: text('mabang_sku'),
  quantity: integer('quantity').notNull(),
  platformSku: text('platform_sku'),
  erpOrderItemId: text('erp_order_item_id'),
});

export const reconciliationRuns = pgTable('reconciliation_runs', {
  id: uuid('id').defaultRandom().primaryKey(),
  runAt: timestamp('run_at').defaultNow().notNull(),
  summary: jsonb('summary').notNull(),
  discrepancies: jsonb('discrepancies').notNull(),
});

export const failedSyncs = pgTable('failed_syncs', {
  id: uuid('id').defaultRandom().primaryKey(),
  orderId: uuid('order_id').notNull().references(() => orders.id),
  erpOrderId: text('erp_order_id').notNull().unique(),
  jobId: text('job_id').notNull(),
  queue: text('queue').notNull(),
  failureReason: text('failure_reason').notNull(),
  attemptsMade: integer('attempts_made').notNull(),
  failedAt: timestamp('failed_at').defaultNow().notNull(),
  orderData: jsonb('order_data').notNull(),
});
