import { z } from 'zod';
import { SyncState, IssueStatus, EventType } from "../types/index.js";

export const AddressSchema = z.object({
  name: z.string().min(1),
  address1: z.string().min(1),
  address2: z.string().nullable().optional(),
  businessName: z.string().nullable().optional(),
  city: z.string().min(1),
  zip: z.string().min(1),
  countryCode: z.string().length(2),
  subdivisionCode: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
});

export const ProductInfoSchema = z.object({
  id: z.number(),
  name: z.string().min(1),
  code: z.string().min(1),
  hsCode: z.string().nullable().optional(),
});

export const OrderSublineSchema = z.object({
  id: z.number(),
  product: ProductInfoSchema,
  quantity: z.number().positive(),
});

export const OrderLineSchema = z.object({
  id: z.number(),
  product: ProductInfoSchema,
  quantity: z.number().positive(),
  currency: z.string().length(3),
  unitCustomsValue: z.number().nonnegative(),
  sublines: z.array(OrderSublineSchema).optional(),
});

export const ErpOrderInputSchema = z.object({
  erpOrderId: z.string().min(1),
  organizationId: z.string().min(1),
  channelId: z.string().min(1),
  deliveryAddress: AddressSchema,
  lines: z.array(OrderLineSchema).min(1),
});

export const MabangOrderItemInputSchema = z.object({
  mabangSKU: z.string().min(1),
  quantity: z.number().positive(),
  platformSku: z.string().min(1),
  erpOrderItemId: z.string().min(1),
});

export const MabangOrderInputSchema = z.object({
  platformOrderId: z.string().min(1),
  shopId: z.string().min(1),
  countryCode: z.string().length(2),
  deliveryAddress: AddressSchema,
  items: z.array(MabangOrderItemInputSchema).min(1),
});

export const MabangStatusUpdateSchema = z.object({
  orderId: z.string().min(1),
  status: z.string().min(1),
  trackNumber: z.string().optional(),
  timestamp: z.coerce.date(),
});

export const SyncStateSchema = z.nativeEnum(SyncState);
export const IssueStatusSchema = z.nativeEnum(IssueStatus);
export const EventTypeSchema = z.nativeEnum(EventType);

export const BaseEventSchema = z.object({
  id: z.string().uuid(),
  type: EventTypeSchema,
  aggregateId: z.string(),
  aggregateType: z.enum(['ORDER', 'SYNC_RECORD', 'RECONCILIATION']),
  payload: z.record(z.unknown()),
  metadata: z.object({
    correlationId: z.string().optional(),
    causationId: z.string().optional(),
    userId: z.string().optional(),
  }),
  createdAt: z.coerce.date(),
});
