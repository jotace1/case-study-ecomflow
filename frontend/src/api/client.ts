const API_BASE = '/api/v1';

export async function fetchOrders() {
  const response = await fetch(`${API_BASE}/orders`);
  if (!response.ok) throw new Error('Failed to fetch orders');
  return response.json();
}

export async function fetchOrder(id: string) {
  const response = await fetch(`${API_BASE}/orders/${id}`);
  if (!response.ok) throw new Error('Failed to fetch order');
  return response.json();
}

export async function fetchReconciliation() {
  const response = await fetch(`${API_BASE}/reconciliation`);
  if (!response.ok) {
    if (response.status === 404) {
      return null;
    }
    throw new Error('Failed to fetch reconciliation');
  }
  return response.json();
}

export async function triggerReconciliation() {
  const response = await fetch(`${API_BASE}/reconciliation/run`, {
    method: 'POST',
  });
  if (!response.ok) throw new Error('Failed to trigger reconciliation');
  return response.json();
}

export async function submitOrder(order: any) {
  const response = await fetch(`${API_BASE}/fulfil/orders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(order),
  });
  if (!response.ok) throw new Error('Failed to submit order');
  return response.json();
}

export async function fetchFailedOrders() {
  const response = await fetch(`${API_BASE}/failed-orders`);
  if (!response.ok) throw new Error('Failed to fetch failed orders');
  return response.json();
}

export async function fetchFailedOrdersStats() {
  const response = await fetch(`${API_BASE}/failed-orders/stats`);
  if (!response.ok) throw new Error('Failed to fetch failed orders stats');
  return response.json();
}

export async function retryFailedOrder(jobId: string, queue: string) {
  const response = await fetch(`${API_BASE}/failed-orders/${jobId}/retry`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ queue }),
  });
  if (!response.ok) throw new Error('Failed to retry order');
  return response.json();
}

export async function generateOrders(params: {
  successCount: number;
  retrySuccessCount: number;
  manualRetryCount: number;
}) {
  const response = await fetch(`${API_BASE}/seed/generate-orders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(params),
  });
  if (!response.ok) throw new Error('Failed to generate orders');
  return response.json();
}

export async function resetDatabase() {
  const response = await fetch(`${API_BASE}/system/reset`, {
    method: 'POST',
  });
  if (!response.ok) throw new Error('Failed to reset database');
  return response.json();
}
