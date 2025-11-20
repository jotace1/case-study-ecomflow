import type {
  SyncRecord as SyncRecordType,
  SyncState,
} from "../types/index.js";

const MAX_RETRIES = 5;

export class SyncRecord {
  constructor(
    public readonly id: string,
    public readonly ecomflowOrderId: string,
    public readonly erpOrderId: string,
    public readonly mabangOrderId: string | null,
    public readonly state: SyncState,
    public readonly lastError: string | null,
    public readonly retryCount: number,
    public readonly lastSyncAt: Date | null,
    public readonly createdAt: Date,
    public readonly updatedAt: Date
  ) {}

  static create(data: {
    ecomflowOrderId: string;
    erpOrderId: string;
  }): Omit<SyncRecordType, "id" | "createdAt" | "updatedAt"> {
    return {
      ecomflowOrderId: data.ecomflowOrderId,
      erpOrderId: data.erpOrderId,
      mabangOrderId: null,
      state: "PENDING_SYNC" as SyncState,
      lastError: null,
      retryCount: 0,
      lastSyncAt: null,
    };
  }

  toJSON(): SyncRecordType {
    return {
      id: this.id,
      ecomflowOrderId: this.ecomflowOrderId,
      erpOrderId: this.erpOrderId,
      mabangOrderId: this.mabangOrderId,
      state: this.state,
      lastError: this.lastError,
      retryCount: this.retryCount,
      lastSyncAt: this.lastSyncAt,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }

  isSynced(): boolean {
    return this.state === "ACKNOWLEDGED_BY_WMS";
  }

  markSentToWMS(mabangOrderId: string): Partial<SyncRecordType> {
    return {
      mabangOrderId,
      state: "SENT_TO_WMS" as SyncState,
      lastSyncAt: new Date(),
    };
  }

  markAcknowledged(): Partial<SyncRecordType> {
    return {
      state: "ACKNOWLEDGED_BY_WMS" as SyncState,
      lastError: null,
    };
  }

  markFailed(error: string): Partial<SyncRecordType> {
    return {
      state: "FAILED" as SyncState,
      lastError: error,
      retryCount: this.retryCount + 1,
    };
  }
}
