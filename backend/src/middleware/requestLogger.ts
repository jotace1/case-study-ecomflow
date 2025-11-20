import type { MiddlewareHandler } from 'hono';
import { logger } from './logger.js';
import { metrics } from './metrics.js';

export const requestLogger: MiddlewareHandler = async (c, next) => {
  const start = Date.now();
  const { method, path } = c.req;

  logger.info({ method, path }, 'Incoming request');

  await next();

  const duration = (Date.now() - start) / 1000;
  const status = c.res.status;

  logger.info({ method, path, status, duration }, 'Request completed');

  metrics.httpRequestDuration.observe({ method, route: path, status: String(status) }, duration);
  metrics.httpRequestsTotal.inc({ method, route: path, status: String(status) });
};
