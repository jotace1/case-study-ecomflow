export enum SyncState {
  PENDING_SYNC = 'PENDING_SYNC',
  SENT_TO_WMS = 'SENT_TO_WMS',
  ACKNOWLEDGED_BY_WMS = 'ACKNOWLEDGED_BY_WMS',
  FAILED = 'FAILED',
}

export enum IssueStatus {
  NO_ISSUE = 'NO_ISSUE',
  UNRESOLVED = 'UNRESOLVED',
  RESOLVED = 'RESOLVED',
}

export interface Address {
  name: string;
  address1: string;
  address2?: string | null;
  businessName?: string | null;
  city: string;
  zip: string;
  countryCode: string;
  subdivisionCode?: string | null;
  phone?: string | null;
}

export interface ProductInfo {
  id: number;
  name: string;
  code: string;
  hsCode?: string | null;
}

export interface OrderSubline {
  id: string;
  product: ProductInfo;
  quantity: number;
}

export interface OrderLine {
  id: string;
  product: ProductInfo;
  quantity: number;
  currency: string;
  unitCustomsValue: number;
  sublines?: OrderSubline[];
}

export interface Order {
  id: string;
  erpOrderId: string;
  organizationId: string;
  channelId: string;
  deliveryAddress: Address;
  lines: OrderLine[];
  createdAt: Date;
  updatedAt: Date;
}

export interface SyncRecord {
  id: string;
  ecomflowOrderId: string;
  erpOrderId: string;
  mabangOrderId?: string | null;
  state: SyncState;
  lastError?: string | null;
  retryCount: number;
  lastSyncAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface MabangOrder {
  id: string;
  platformOrderId?: string | null;
  shopId: string;
  orderStatus?: string | null;
  trackNumber?: string | null;
  countryCode?: string | null;
  issueStatus: IssueStatus;
  isManualHold: boolean;
  createdAt: Date;
}

export interface MabangOrderItem {
  id: string;
  orderId: string;
  mabangSKU?: string | null;
  quantity: number;
  platformSku?: string | null;
  erpOrderItemId?: string | null;
}

export interface ReconciliationResult {
  id: string;
  runAt: Date;
  summary: ReconciliationSummary;
  discrepancies: Discrepancy[];
}

export interface ReconciliationSummary {
  inSync: number;
  onlyInErp: number;
  onlyInWms: number;
  statusMismatch: number;
}

export interface Discrepancy {
  erpOrderId: string;
  type: 'MISSING_IN_WMS' | 'MISSING_IN_ERP' | 'STATUS_MISMATCH';
  details: string;
}

export interface FailedSync {
  id: string;
  orderId: string;
  erpOrderId: string;
  jobId: string;
  queue: string;
  failureReason: string;
  attemptsMade: number;
  failedAt: Date;
  orderData: Record<string, unknown>;
}
