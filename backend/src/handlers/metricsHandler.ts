import type { Context } from 'hono';
import { register } from '../middleware/metrics.js';

export async function handleMetrics(c: Context) {
  c.header('Content-Type', register.contentType);
  return c.text(await register.metrics());
}
