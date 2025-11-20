import { serve } from '@hono/node-server';
import { createApp } from './router/index.js';
import { logger } from './middleware/logger.js';
import {
  createFulfilOrderWorker,
  createMabangPushWorker,
  createMabangWebhookWorker,
  createReconciliationWorker,
} from './queue/processors/index.js';
import {
  ProcessFulfilOrderUseCase,
  SyncOrderToMabangUseCase,
  HandleMabangWebhookUseCase,
  ReconcileOrdersUseCase,
} from './usecases/index.js';
import {
  DrizzleOrderRepository,
  DrizzleEventRepository,
  DrizzleSyncRecordRepository,
  DrizzleReconciliationRepository,
} from './repository/index.js';
import { FulfilServiceMock, MabangServiceMock } from './services/index.js';
import { reconciliationQueue } from './queue/setup.js';

const PORT = parseInt(process.env.API_PORT || '3000');
const HOST = process.env.API_HOST || '0.0.0.0';

async function main() {
  const orderRepository = new DrizzleOrderRepository();
  const eventRepository = new DrizzleEventRepository();
  const syncRecordRepository = new DrizzleSyncRecordRepository();
  const reconciliationRepository = new DrizzleReconciliationRepository();

  const fulfilService = new FulfilServiceMock();
  const mabangService = new MabangServiceMock();

  const processFulfilOrderUseCase = new ProcessFulfilOrderUseCase(
    orderRepository,
    eventRepository,
    syncRecordRepository,
    fulfilService
  );

  const syncOrderToMabangUseCase = new SyncOrderToMabangUseCase(
    orderRepository,
    syncRecordRepository,
    eventRepository,
    mabangService
  );

  const handleMabangWebhookUseCase = new HandleMabangWebhookUseCase(
    syncRecordRepository,
    eventRepository
  );

  const reconcileOrdersUseCase = new ReconcileOrdersUseCase(
    orderRepository,
    syncRecordRepository,
    reconciliationRepository,
    eventRepository
  );

  createFulfilOrderWorker(processFulfilOrderUseCase);
  createMabangPushWorker(syncOrderToMabangUseCase);
  createMabangWebhookWorker(handleMabangWebhookUseCase);
  createReconciliationWorker(reconcileOrdersUseCase);

  await reconciliationQueue.add(
    'scheduled-reconciliation',
    {},
    {
      repeat: {
        pattern: '*/5 * * * *',
      },
      removeOnComplete: 10,
    }
  );

  const app = createApp();

  logger.info(`Starting server on ${HOST}:${PORT}`);

  serve({
    fetch: app.fetch,
    port: PORT,
    hostname: HOST,
  });

  logger.info(`Server running at http://${HOST}:${PORT}`);
  logger.info(`Health check: http://${HOST}:${PORT}/health`);
  logger.info(`Metrics: http://${HOST}:${PORT}/metrics`);
}

main().catch((error) => {
  logger.error({ error }, 'Failed to start server');
  process.exit(1);
});
