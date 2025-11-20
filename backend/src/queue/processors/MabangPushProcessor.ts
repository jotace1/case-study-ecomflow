import { Worker, type Job } from 'bullmq';
import { SyncOrderToMabangUseCase } from '../../usecases/index.js';
import { connection, QUEUES } from '../setup.js';
import { DrizzleFailedSyncRepository, DrizzleOrderRepository, DrizzleEventRepository } from '../../repository/index.js';
import { EventType } from '../../types/index.js';
import { logger } from '../../middleware/logger.js';
import { metrics } from '../../middleware/metrics.js';

interface MabangPushJob extends Record<string, unknown> {
  erpOrderId: string;
}

export function createMabangPushWorker(useCase: SyncOrderToMabangUseCase) {
  const failedSyncRepo = new DrizzleFailedSyncRepository();
  const orderRepo = new DrizzleOrderRepository();
  const eventRepo = new DrizzleEventRepository();

  const worker = new Worker<MabangPushJob>(
    QUEUES.MABANG_PUSH,
    async (job: Job<MabangPushJob>) => {
      const { erpOrderId } = job.data;

      try {
        const result = await useCase.execute(erpOrderId);

        if (!result.success) {
          throw new Error(result.error || 'Failed to sync to Mabang');
        }

        metrics.ordersSynced.inc();

        const existingFailed = await failedSyncRepo.findByErpOrderId(erpOrderId);
        if (existingFailed) {
          await failedSyncRepo.delete(erpOrderId);

          const order = await orderRepo.findByErpOrderId(erpOrderId);
          if (order) {
            await eventRepo.append({
              type: EventType.SYNC_RETRY_SUCCESS,
              aggregateId: order.id,
              aggregateType: 'ORDER',
              payload: {
                orderId: order.id,
                erpOrderId: order.erpOrderId,
                mabangOrderId: result.mabangOrderId || '',
                previousFailureReason: existingFailed.failureReason,
              },
              metadata: {},
            });
            logger.info({ erpOrderId, jobId: job.id }, 'Previously failed order now synced successfully');
          }
        }

        return result;
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        throw new Error(`Failed to push order to Mabang: ${errorMessage}`);
      }
    },
    {
      connection,
      concurrency: 3,
      removeOnComplete: { count: 100 },
      removeOnFail: { count: 1000 },
      settings: {
        backoffStrategy: (attemptsMade: number, type?: string, err?: Error, job?: Job) => {
          return Math.pow(2, attemptsMade - 1) * 1000;
        },
      },
    }
  );

  worker.on('failed', async (job, error) => {
    if (!job) return;

    const { erpOrderId } = job.data;
    const attemptsMade = job.attemptsMade;
    const maxAttempts = job.opts.attempts || 3;

    if (attemptsMade >= maxAttempts) {
      try {
        const order = await orderRepo.findByErpOrderId(erpOrderId);
        if (!order) {
          logger.error({ erpOrderId }, 'Order not found for failed sync');
          return;
        }

        const existingFailed = await failedSyncRepo.findByErpOrderId(erpOrderId);

        if (!existingFailed) {
          metrics.ordersFailed.inc({ reason: 'max_retries_exceeded' });

          await failedSyncRepo.create({
            orderId: order.id,
            erpOrderId,
            jobId: String(job.id),
            queue: QUEUES.MABANG_PUSH,
            failureReason: error.message,
            attemptsMade,
            orderData: job.data,
          });

          await eventRepo.append({
            type: EventType.SYNC_PERMANENTLY_FAILED,
            aggregateId: order.id,
            aggregateType: 'ORDER',
            payload: {
              orderId: order.id,
              erpOrderId,
              error: error.message,
              attemptsMade,
              jobId: String(job.id),
              queue: QUEUES.MABANG_PUSH,
            },
            metadata: {},
          });

          logger.error({ erpOrderId, attemptsMade, error: error.message }, 'Order permanently failed after all retries');
        } else {
          logger.warn({ erpOrderId, attemptsMade, error: error.message }, 'Order retry failed again - already in failed_syncs table');
        }
      } catch (err) {
        logger.error({ err, erpOrderId }, 'Failed to record permanent failure');
      }
    }
  });

  return worker;
}
