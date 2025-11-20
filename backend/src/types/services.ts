import type { Address, OrderLine } from './index.js';

export interface ErpOrderInput {
  erpOrderId: string;
  organizationId: string;
  channelId: string;
  deliveryAddress: Address;
  lines: OrderLine[];
}

export interface MabangOrderInput {
  platformOrderId: string;
  shopId: string;
  countryCode: string;
  deliveryAddress: Address;
  items: MabangOrderItemInput[];
}

export interface MabangOrderItemInput {
  mabangSKU: string;
  quantity: number;
  platformSku: string;
  erpOrderItemId: string;
}

export interface MabangOrderResponse {
  success: boolean;
  orderId?: string;
  error?: string;
}

export interface MabangStatusUpdate {
  orderId: string;
  status: string;
  trackNumber?: string;
  timestamp: Date;
}

export interface IFulfilService {
  validateOrder(input: ErpOrderInput): Promise<boolean>;
  getOrder(erpOrderId: string): Promise<ErpOrderInput | null>;
}

export interface IMabangService {
  createOrder(input: MabangOrderInput): Promise<MabangOrderResponse>;
  getOrderStatus(orderId: string): Promise<MabangStatusUpdate | null>;
  updateOrderStatus(orderId: string, status: string): Promise<boolean>;
}
