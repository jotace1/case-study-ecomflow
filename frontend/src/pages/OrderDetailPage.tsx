import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useParams, Link } from 'react-router-dom';
import { fetchOrder } from '../api/client';

function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [viewMode, setViewMode] = useState<'timeline' | 'list'>('timeline');

  const { data, isLoading, error } = useQuery({
    queryKey: ['order', id],
    queryFn: () => fetchOrder(id!),
    enabled: !!id,
  });

  if (isLoading) {
    return <div className="text-center py-12">Loading order details...</div>;
  }

  if (error) {
    return <div className="text-center py-12 text-red-600">Error loading order</div>;
  }

  const { order, syncRecord, events } = data;

  const getEventStyle = (eventType: string) => {
    if (eventType.includes('FAILED')) {
      return { bg: 'bg-red-500', ring: 'ring-red-200', text: 'text-red-600' };
    }
    if (eventType.includes('ACKNOWLEDGED') || eventType.includes('SUCCESS')) {
      return { bg: 'bg-green-500', ring: 'ring-green-200', text: 'text-green-600' };
    }
    if (eventType.includes('SENT') || eventType.includes('QUEUED')) {
      return { bg: 'bg-blue-500', ring: 'ring-blue-200', text: 'text-blue-600' };
    }
    if (eventType.includes('VALIDATED') || eventType.includes('RECEIVED')) {
      return { bg: 'bg-purple-500', ring: 'ring-purple-200', text: 'text-purple-600' };
    }
    return { bg: 'bg-gray-500', ring: 'ring-gray-200', text: 'text-gray-600' };
  };

  return (
    <div className="px-4 py-6">
      <div className="mb-6">
        <Link to="/orders" className="text-blue-600 hover:text-blue-900">
          ← Back to Orders
        </Link>
      </div>

      <h1 className="text-2xl font-bold text-gray-900 mb-6">Order Details</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="bg-white shadow overflow-hidden sm:rounded-lg">
          <div className="px-4 py-5 sm:px-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900">Order Information</h3>
          </div>
          <div className="border-t border-gray-200">
            <dl>
              <div className="bg-gray-50 px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-4">
                <dt className="text-sm font-medium text-gray-500">ERP Order ID</dt>
                <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">{order.erpOrderId}</dd>
              </div>
              <div className="bg-white px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-4">
                <dt className="text-sm font-medium text-gray-500">Organization ID</dt>
                <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">{order.organizationId}</dd>
              </div>
              <div className="bg-gray-50 px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-4">
                <dt className="text-sm font-medium text-gray-500">Channel ID</dt>
                <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">{order.channelId}</dd>
              </div>
              <div className="bg-white px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-4">
                <dt className="text-sm font-medium text-gray-500">Created At</dt>
                <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                  {new Date(order.createdAt).toLocaleString()}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="bg-white shadow overflow-hidden sm:rounded-lg">
          <div className="px-4 py-5 sm:px-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900">Sync Status</h3>
          </div>
          <div className="border-t border-gray-200">
            <dl>
              <div className="bg-gray-50 px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-4">
                <dt className="text-sm font-medium text-gray-500">State</dt>
                <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">{syncRecord?.state || 'UNKNOWN'}</dd>
              </div>
              <div className="bg-white px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-4">
                <dt className="text-sm font-medium text-gray-500">Mabang Order ID</dt>
                <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">{syncRecord?.mabangOrderId || '-'}</dd>
              </div>
              <div className="bg-gray-50 px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-4">
                <dt className="text-sm font-medium text-gray-500">Retry Count</dt>
                <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">{syncRecord?.retryCount || 0}</dd>
              </div>
              {syncRecord?.lastError && (
                <div className="bg-red-50 px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-4">
                  <dt className="text-sm font-medium text-red-500">Last Error</dt>
                  <dd className="mt-1 text-sm text-red-900 sm:mt-0 sm:col-span-2">{syncRecord.lastError}</dd>
                </div>
              )}
            </dl>
          </div>
        </div>
      </div>

      <div className="bg-white shadow overflow-hidden sm:rounded-lg mb-6">
        <div className="px-4 py-5 sm:px-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900">Delivery Address</h3>
        </div>
        <div className="border-t border-gray-200 px-4 py-3">
          <p className="text-sm text-gray-900">{order.deliveryAddress.name}</p>
          {order.deliveryAddress.businessName && (
            <p className="text-sm text-gray-600">{order.deliveryAddress.businessName}</p>
          )}
          <p className="text-sm text-gray-900">{order.deliveryAddress.address1}</p>
          {order.deliveryAddress.address2 && (
            <p className="text-sm text-gray-900">{order.deliveryAddress.address2}</p>
          )}
          <p className="text-sm text-gray-900">
            {order.deliveryAddress.city}, {order.deliveryAddress.zip}
          </p>
          <p className="text-sm text-gray-900">{order.deliveryAddress.countryCode}</p>
        </div>
      </div>

      <div className="bg-white shadow overflow-hidden sm:rounded-lg mb-6">
        <div className="px-4 py-5 sm:px-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900">Order Lines</h3>
        </div>
        <div className="border-t border-gray-200">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Product</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">SKU</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Quantity</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Unit Value</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {order.lines.map((line: any, index: number) => (
                <tr key={index}>
                  <td className="px-6 py-4 text-sm text-gray-900">{line.product.name}</td>
                  <td className="px-6 py-4 text-sm text-gray-500">{line.product.code}</td>
                  <td className="px-6 py-4 text-sm text-gray-900">{line.quantity}</td>
                  <td className="px-6 py-4 text-sm text-gray-900">
                    {line.unitCustomsValue} {line.currency}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white shadow overflow-hidden sm:rounded-lg">
        <div className="px-4 py-5 sm:px-6 flex justify-between items-center">
          <div>
            <h3 className="text-lg leading-6 font-medium text-gray-900">Event Timeline</h3>
            <p className="mt-1 text-sm text-gray-500">Complete audit trail of all state changes</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setViewMode('timeline')}
              className={`px-3 py-1 text-sm rounded-md ${
                viewMode === 'timeline'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Timeline
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`px-3 py-1 text-sm rounded-md ${
                viewMode === 'list'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              List
            </button>
          </div>
        </div>

        {viewMode === 'timeline' ? (
          <div className="border-t border-gray-200 px-4 py-8">
            <div className="relative">
              {events.map((event: any, index: number) => {
                const style = getEventStyle(event.type);
                const isLast = index === events.length - 1;

                return (
                  <div key={event.id} className="relative pb-8">
                    {!isLast && (
                      <span
                        className="absolute left-4 top-4 -ml-px h-full w-0.5 bg-gray-300"
                        aria-hidden="true"
                      />
                    )}
                    <div className="relative flex items-start space-x-3">
                      <div className="relative">
                        <div
                          className={`h-8 w-8 rounded-full ${style.bg} ring-8 ${style.ring} flex items-center justify-center`}
                        >
                          <svg
                            className="h-5 w-5 text-white"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path
                              fillRule="evenodd"
                              d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                              clipRule="evenodd"
                            />
                          </svg>
                        </div>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div>
                          <div className="text-sm">
                            <span className={`font-medium ${style.text}`}>
                              {event.type.replace(/_/g, ' ')}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-gray-500">
                            {new Date(event.createdAt).toLocaleString()}
                          </p>
                        </div>
                        {event.payload && Object.keys(event.payload).length > 0 && (
                          <div className="mt-2 text-xs text-gray-600 bg-gray-50 rounded p-2">
                            {Object.entries(event.payload).map(([key, value]) => (
                              <div key={key}>
                                <span className="font-medium">{key}:</span>{' '}
                                {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="border-t border-gray-200">
            <ul className="divide-y divide-gray-200">
              {events.map((event: any) => (
                <li key={event.id} className="px-4 py-3">
                  <div className="flex justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-900">{event.type}</p>
                      <p className="text-xs text-gray-500 mt-1">
                        {JSON.stringify(event.payload)}
                      </p>
                    </div>
                    <div className="text-xs text-gray-500">
                      {new Date(event.createdAt).toLocaleString()}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

export default OrderDetailPage;
