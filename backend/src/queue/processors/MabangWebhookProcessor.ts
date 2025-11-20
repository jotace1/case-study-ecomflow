import { Worker, type Job } from 'bullmq';
import type { MabangStatusUpdate } from "../../types/index.js";
import { HandleMabangWebhookUseCase } from '../../usecases/index.js';
import { connection, QUEUES } from '../setup.js';

export function createMabangWebhookWorker(useCase: HandleMabangWebhookUseCase) {
  return new Worker<MabangStatusUpdate>(
    QUEUES.MABANG_WEBHOOK,
    async (job: Job<MabangStatusUpdate>) => {
      const { data } = job;

      try {
        await useCase.execute(data);
        return { success: true };
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        throw new Error(`Failed to process Mabang webhook: ${errorMessage}`);
      }
    },
    {
      connection,
      concurrency: 10,
      removeOnComplete: { count: 100 },
      removeOnFail: { count: 1000 },
    }
  );
}
