import { register, Counter, Histogram, Gauge, collectDefaultMetrics } from 'prom-client';

collectDefaultMetrics({ register });

export const metrics = {
  ordersReceived: new Counter({
    name: 'ecomflow_orders_received_total',
    help: 'Total number of orders received from ERP',
    labelNames: ['organization_id'],
    registers: [register],
  }),

  ordersSynced: new Counter({
    name: 'ecomflow_orders_synced_total',
    help: 'Total number of orders successfully synced to WMS',
    registers: [register],
  }),

  ordersFailed: new Counter({
    name: 'ecomflow_orders_failed_total',
    help: 'Total number of orders that failed to sync',
    labelNames: ['reason'],
    registers: [register],
  }),

  syncDuration: new Histogram({
    name: 'ecomflow_sync_duration_seconds',
    help: 'Duration of order sync operations in seconds',
    buckets: [0.1, 0.5, 1, 2, 5, 10],
    registers: [register],
  }),

  reconciliationDiscrepancies: new Gauge({
    name: 'ecomflow_reconciliation_discrepancies',
    help: 'Number of discrepancies found in latest reconciliation',
    labelNames: ['type'],
    registers: [register],
  }),

  queueSize: new Gauge({
    name: 'ecomflow_queue_size',
    help: 'Current size of job queues',
    labelNames: ['queue'],
    registers: [register],
  }),

  httpRequestDuration: new Histogram({
    name: 'ecomflow_http_request_duration_seconds',
    help: 'HTTP request duration in seconds',
    labelNames: ['method', 'route', 'status'],
    buckets: [0.01, 0.05, 0.1, 0.5, 1, 2, 5],
    registers: [register],
  }),

  httpRequestsTotal: new Counter({
    name: 'ecomflow_http_requests_total',
    help: 'Total number of HTTP requests',
    labelNames: ['method', 'route', 'status'],
    registers: [register],
  }),
};

export { register };
