import type { ErrorHandler } from 'hono';
import { logger } from './logger.js';

export const errorHandler: ErrorHandler = (err, c) => {
  logger.error({ err, path: c.req.path }, 'Request error');

  const status = err instanceof Error && 'status' in err ? (err as any).status : 500;

  return c.json(
    {
      error: {
        message: err.message || 'Internal server error',
        status,
      },
    },
    status
  );
};
