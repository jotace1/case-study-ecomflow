import type { Context } from 'hono';
import { getDatabase } from "../database/index.js";
import { fulfilSyncQueue, mabangPushQueue } from '../queue/setup.js';

export async function handleHealth(c: Context) {
  const checks = {
    database: false,
    redis: false,
    queues: false,
  };

  try {
    const db = getDatabase();
    await db.execute('SELECT 1' as any);
    checks.database = true;
  } catch (error) {
    checks.database = false;
  }

  try {
    await fulfilSyncQueue.getJobCounts();
    checks.redis = true;
    checks.queues = true;
  } catch (error) {
    checks.redis = false;
    checks.queues = false;
  }

  const allHealthy = Object.values(checks).every(v => v === true);

  return c.json(
    {
      status: allHealthy ? 'healthy' : 'unhealthy',
      checks,
      timestamp: new Date().toISOString(),
    },
    allHealthy ? 200 : 503
  );
}
