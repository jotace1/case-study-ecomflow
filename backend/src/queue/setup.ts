import { Queue, Worker, QueueEvents, type ConnectionOptions } from 'bullmq';

const connection: ConnectionOptions = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
};

export const QUEUES = {
  FULFIL_SYNC: 'fulfil-sync-queue',
  MABANG_PUSH: 'mabang-push-queue',
  MABANG_WEBHOOK: 'mabang-webhook-queue',
  RECONCILIATION: 'reconciliation-queue',
} as const;

export const fulfilSyncQueue = new Queue(QUEUES.FULFIL_SYNC, { connection });
export const mabangPushQueue = new Queue(QUEUES.MABANG_PUSH, { connection });
export const mabangWebhookQueue = new Queue(QUEUES.MABANG_WEBHOOK, { connection });
export const reconciliationQueue = new Queue(QUEUES.RECONCILIATION, { connection });

export const queueEvents = {
  fulfilSync: new QueueEvents(QUEUES.FULFIL_SYNC, { connection }),
  mabangPush: new QueueEvents(QUEUES.MABANG_PUSH, { connection }),
  mabangWebhook: new QueueEvents(QUEUES.MABANG_WEBHOOK, { connection }),
  reconciliation: new QueueEvents(QUEUES.RECONCILIATION, { connection }),
};

export async function closeQueues() {
  await Promise.all([
    fulfilSyncQueue.close(),
    mabangPushQueue.close(),
    mabangWebhookQueue.close(),
    reconciliationQueue.close(),
    ...Object.values(queueEvents).map(qe => qe.close()),
  ]);
}

export { connection };
