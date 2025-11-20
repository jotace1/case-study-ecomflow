import { Worker, type Job } from "bullmq";
import { ReconcileOrdersUseCase } from "../../usecases/index.js";
import { connection, QUEUES } from "../setup.js";

export function createReconciliationWorker(useCase: ReconcileOrdersUseCase) {
  return new Worker(
    QUEUES.RECONCILIATION,
    async (job: Job) => {
      try {
        const result = await useCase.execute();
        return result;
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : "Unknown error";
        throw new Error(`Failed to run reconciliation: ${errorMessage}`);
      }
    },
    {
      connection,
      concurrency: 1,
      removeOnComplete: { count: 100 },
      removeOnFail: { count: 1000 },
    }
  );
}
