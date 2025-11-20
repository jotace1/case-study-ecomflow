import { Worker, type Job } from 'bullmq';
import type { ErpOrderInput } from "../../types/index.js";
import { ProcessFulfilOrderUseCase } from '../../usecases/index.js';
import { mabangPushQueue, connection, QUEUES } from '../setup.js';

export function createFulfilOrderWorker(useCase: ProcessFulfilOrderUseCase) {
  return new Worker<ErpOrderInput>(
    QUEUES.FULFIL_SYNC,
    async (job: Job<ErpOrderInput>) => {
      const { data } = job;

      try {
        const result = await useCase.execute(data);

        await mabangPushQueue.add(
          'sync-to-mabang',
          { erpOrderId: data.erpOrderId },
          {
            attempts: 3,
            backoff: {
              type: 'exponential',
              delay: 1000,
            },
            removeOnComplete: 100,
            removeOnFail: false,
          }
        );

        return result;
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        throw new Error(`Failed to process Fulfil order: ${errorMessage}`);
      }
    },
    {
      connection,
      concurrency: 5,
      removeOnComplete: { count: 100 },
      removeOnFail: { count: 1000 },
      settings: {
        backoffStrategy: (attemptsMade: number, type?: string, err?: Error, job?: Job) => {
          return Math.pow(2, attemptsMade - 1) * 1000;
        },
      },
    }
  );
}
