import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { fetchOrders } from '../api/client';

function OrdersPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['orders'],
    queryFn: fetchOrders,
  });

  if (isLoading) {
    return <div className="text-center py-12">Loading orders...</div>;
  }

  if (error) {
    return <div className="text-center py-12 text-red-600">Error loading orders</div>;
  }

  const orders = data?.orders || [];

  const getSyncStateBadge = (state: string) => {
    const badges: Record<string, string> = {
      PENDING_SYNC: 'bg-yellow-100 text-yellow-800',
      SENT_TO_WMS: 'bg-blue-100 text-blue-800',
      ACKNOWLEDGED_BY_WMS: 'bg-green-100 text-green-800',
      FAILED: 'bg-red-100 text-red-800',
      UNKNOWN: 'bg-gray-100 text-gray-800',
    };

    return badges[state] || badges.UNKNOWN;
  };

  return (
    <div className="px-4 py-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Orders</h1>
        <div className="text-sm text-gray-600">
          Total: {orders.length}
        </div>
      </div>

      <div className="bg-white shadow overflow-hidden sm:rounded-lg overflow-x-auto">
        <table className="w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Order ID
              </th>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase hidden sm:table-cell">
                Org
              </th>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Status
              </th>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase hidden md:table-cell">
                WMS ID
              </th>
              <th className="px-3 py-3 text-center text-xs font-medium text-gray-500 uppercase w-16">
                Retry
              </th>
              <th className="px-3 py-3 text-right text-xs font-medium text-gray-500 uppercase w-20">
                Action
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {orders.map((order: any) => (
              <tr key={order.id} className="hover:bg-gray-50">
                <td className="px-3 py-3 text-sm font-medium text-gray-900">
                  <div className="truncate max-w-xs">{order.erpOrderId}</div>
                </td>
                <td className="px-3 py-3 text-sm text-gray-500 hidden sm:table-cell">
                  <div className="truncate max-w-xs">{order.organizationId}</div>
                </td>
                <td className="px-3 py-3">
                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getSyncStateBadge(order.syncState)}`}>
                    {order.syncState.replace('_', ' ').split(' ')[0]}
                  </span>
                </td>
                <td className="px-3 py-3 text-sm text-gray-500 hidden md:table-cell">
                  {order.mabangOrderId ? <div className="truncate max-w-xs">{order.mabangOrderId}</div> : '-'}
                </td>
                <td className="px-3 py-3 text-sm text-gray-500 text-center">
                  {order.retryCount}
                </td>
                <td className="px-3 py-3 text-right text-sm font-medium">
                  <Link
                    to={`/orders/${order.id}`}
                    className="inline-flex items-center px-2 py-1 text-xs font-medium rounded text-white bg-blue-600 hover:bg-blue-700"
                  >
                    View
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {orders.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          No orders found. Submit a test order from the home page.
        </div>
      )}
    </div>
  );
}

export default OrdersPage;
