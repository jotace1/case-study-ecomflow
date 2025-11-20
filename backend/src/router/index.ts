import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { swaggerUI } from '@hono/swagger-ui';
import { requestLogger, errorHandler } from '../middleware/index.js';
import {
  handleFulfilWebhook,
  OrdersHandler,
  ReconciliationHandler,
  FailedOrdersHandler,
  SeedOrdersHandler,
  SystemHandler,
  handleMetrics,
  handleHealth,
} from '../handlers/index.js';
import {
  DrizzleOrderRepository,
  DrizzleEventRepository,
  DrizzleSyncRecordRepository,
  DrizzleReconciliationRepository,
  DrizzleFailedSyncRepository,
} from '../repository/index.js';

const orderRepository = new DrizzleOrderRepository();
const eventRepository = new DrizzleEventRepository();
const syncRecordRepository = new DrizzleSyncRecordRepository();
const reconciliationRepository = new DrizzleReconciliationRepository();
const failedSyncRepository = new DrizzleFailedSyncRepository();

const ordersHandler = new OrdersHandler(orderRepository, syncRecordRepository, eventRepository);
const reconciliationHandler = new ReconciliationHandler(reconciliationRepository);
const failedOrdersHandler = new FailedOrdersHandler(failedSyncRepository, syncRecordRepository, orderRepository, eventRepository);
const seedOrdersHandler = new SeedOrdersHandler();
const systemHandler = new SystemHandler();

export function createApp() {
  const app = new Hono();

  app.use('*', cors());
  app.use('*', requestLogger);

  app.get('/health', handleHealth);
  app.get('/metrics', handleMetrics);

  const api = new Hono();

  api.post('/fulfil/orders', handleFulfilWebhook);

  api.get('/orders', (c) => ordersHandler.listOrders(c));
  api.get('/orders/:id', (c) => ordersHandler.getOrder(c));

  api.get('/reconciliation', (c) => reconciliationHandler.getLatestReconciliation(c));
  api.get('/reconciliation/history', (c) => reconciliationHandler.listReconciliations(c));
  api.post('/reconciliation/run', (c) => reconciliationHandler.triggerReconciliation(c));

  api.get('/failed-orders', (c) => failedOrdersHandler.listFailedOrders(c));
  api.get('/failed-orders/stats', (c) => failedOrdersHandler.getFailedOrderStats(c));
  api.post('/failed-orders/:jobId/retry', (c) => failedOrdersHandler.retryFailedOrder(c));

  api.post('/seed/generate-orders', (c) => seedOrdersHandler.generateOrders(c));

  api.post('/system/reset', (c) => systemHandler.resetDatabase(c));

  app.route('/api/v1', api);

  app.get('/doc', swaggerUI({
    url: '/api/spec'
  }));

  app.get('/api/spec', (c) => {
    return c.json({
      openapi: '3.0.0',
      info: {
        title: 'Ecomflow API',
        version: '1.0.0',
        description: 'ERP-WMS Integration System with Event Sourcing'
      },
      servers: [
        {
          url: 'http://localhost:3000',
          description: 'Development server'
        }
      ],
      tags: [
        {
          name: 'Health & Monitoring',
          description: 'System health checks and metrics'
        },
        {
          name: 'Orders',
          description: 'Order management and ERP integration'
        },
        {
          name: 'Reconciliation',
          description: 'Data reconciliation between ERP and WMS'
        },
        {
          name: 'Failed Orders',
          description: 'Failed order management and retry operations'
        },
        {
          name: 'Development',
          description: 'Testing and development utilities'
        },
        {
          name: 'System',
          description: 'System administration operations'
        }
      ],
      paths: {
        '/health': {
          get: {
            tags: ['Health & Monitoring'],
            summary: 'Health check',
            responses: {
              '200': {
                description: 'Service is healthy'
              }
            }
          }
        },
        '/metrics': {
          get: {
            tags: ['Health & Monitoring'],
            summary: 'Prometheus metrics',
            responses: {
              '200': {
                description: 'Metrics in Prometheus format'
              }
            }
          }
        },
        '/api/v1/fulfil/orders': {
          post: {
            tags: ['Orders'],
            summary: 'Receive order from Fulfil ERP',
            requestBody: {
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    required: ['erpOrderId', 'organizationId', 'channelId', 'deliveryAddress', 'lines'],
                    properties: {
                      erpOrderId: { type: 'string' },
                      organizationId: { type: 'string' },
                      channelId: { type: 'string' },
                      deliveryAddress: { type: 'object' },
                      lines: { type: 'array' }
                    }
                  }
                }
              }
            },
            responses: {
              '200': {
                description: 'Order received successfully'
              }
            }
          }
        },
        '/api/v1/orders': {
          get: {
            tags: ['Orders'],
            summary: 'List all orders',
            responses: {
              '200': {
                description: 'List of orders'
              }
            }
          }
        },
        '/api/v1/orders/{id}': {
          get: {
            tags: ['Orders'],
            summary: 'Get order details',
            parameters: [
              {
                name: 'id',
                in: 'path',
                required: true,
                schema: { type: 'string' }
              }
            ],
            responses: {
              '200': {
                description: 'Order details'
              }
            }
          }
        },
        '/api/v1/reconciliation': {
          get: {
            tags: ['Reconciliation'],
            summary: 'Get latest reconciliation report',
            responses: {
              '200': {
                description: 'Latest reconciliation data'
              }
            }
          }
        },
        '/api/v1/reconciliation/history': {
          get: {
            tags: ['Reconciliation'],
            summary: 'Get reconciliation history',
            responses: {
              '200': {
                description: 'List of reconciliation reports'
              }
            }
          }
        },
        '/api/v1/reconciliation/run': {
          post: {
            tags: ['Reconciliation'],
            summary: 'Trigger manual reconciliation',
            responses: {
              '200': {
                description: 'Reconciliation triggered'
              }
            }
          }
        },
        '/api/v1/failed-orders': {
          get: {
            tags: ['Failed Orders'],
            summary: 'List all failed orders',
            description: 'Get a list of all orders that failed to sync to WMS after maximum retry attempts',
            parameters: [
              {
                name: 'limit',
                in: 'query',
                schema: { type: 'integer', default: 50 },
                description: 'Maximum number of results to return'
              },
              {
                name: 'offset',
                in: 'query',
                schema: { type: 'integer', default: 0 },
                description: 'Number of results to skip'
              }
            ],
            responses: {
              '200': {
                description: 'List of failed orders with sync details',
                content: {
                  'application/json': {
                    schema: {
                      type: 'array',
                      items: {
                        type: 'object',
                        properties: {
                          id: { type: 'string' },
                          orderId: { type: 'string' },
                          erpOrderId: { type: 'string' },
                          jobId: { type: 'string' },
                          queue: { type: 'string' },
                          failureReason: { type: 'string' },
                          attemptsMade: { type: 'integer' },
                          lastFailedAt: { type: 'string', format: 'date-time' },
                          retried: { type: 'boolean' }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        },
        '/api/v1/failed-orders/stats': {
          get: {
            tags: ['Failed Orders'],
            summary: 'Get failed orders statistics',
            description: 'Get aggregate statistics about failed orders including total count and breakdown by queue',
            responses: {
              '200': {
                description: 'Failed orders statistics',
                content: {
                  'application/json': {
                    schema: {
                      type: 'object',
                      properties: {
                        totalFailed: { type: 'integer', description: 'Total number of failed orders' },
                        pendingRetry: { type: 'integer', description: 'Number of failed orders not yet retried' },
                        retried: { type: 'integer', description: 'Number of failed orders that have been retried' },
                        byQueue: {
                          type: 'object',
                          description: 'Breakdown of failures by queue name'
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        },
        '/api/v1/failed-orders/{jobId}/retry': {
          post: {
            tags: ['Failed Orders'],
            summary: 'Retry a failed order',
            description: 'Manually retry syncing a failed order to the WMS system',
            parameters: [
              {
                name: 'jobId',
                in: 'path',
                required: true,
                schema: { type: 'string' },
                description: 'The job ID of the failed sync operation'
              }
            ],
            responses: {
              '200': {
                description: 'Order retry queued successfully',
                content: {
                  'application/json': {
                    schema: {
                      type: 'object',
                      properties: {
                        message: { type: 'string' },
                        jobId: { type: 'string' },
                        newJobId: { type: 'string' }
                      }
                    }
                  }
                }
              },
              '404': {
                description: 'Failed order not found'
              },
              '400': {
                description: 'Order has already been retried'
              }
            }
          }
        },
        '/api/v1/seed/generate-orders': {
          post: {
            tags: ['Development'],
            summary: 'Generate test orders',
            description: 'Create synthetic orders for testing and development purposes',
            requestBody: {
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      count: {
                        type: 'integer',
                        default: 10,
                        minimum: 1,
                        maximum: 100,
                        description: 'Number of orders to generate'
                      },
                      organizationId: {
                        type: 'string',
                        description: 'Organization ID for the generated orders'
                      },
                      channelId: {
                        type: 'string',
                        description: 'Channel ID for the generated orders'
                      }
                    }
                  }
                }
              }
            },
            responses: {
              '200': {
                description: 'Orders generated successfully',
                content: {
                  'application/json': {
                    schema: {
                      type: 'object',
                      properties: {
                        message: { type: 'string' },
                        count: { type: 'integer' },
                        orderIds: {
                          type: 'array',
                          items: { type: 'string' }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        },
        '/api/v1/system/reset': {
          post: {
            tags: ['System'],
            summary: 'Reset database',
            description: 'Delete all data from the system (orders, sync records, events, reconciliations). Use with caution - this operation cannot be undone.',
            responses: {
              '200': {
                description: 'Database reset successfully',
                content: {
                  'application/json': {
                    schema: {
                      type: 'object',
                      properties: {
                        message: { type: 'string' },
                        deletedRecords: {
                          type: 'object',
                          properties: {
                            orders: { type: 'integer' },
                            syncRecords: { type: 'integer' },
                            events: { type: 'integer' },
                            reconciliations: { type: 'integer' },
                            failedSyncs: { type: 'integer' }
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    });
  });

  app.onError(errorHandler);

  return app;
}
