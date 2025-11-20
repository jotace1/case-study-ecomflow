import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { generateOrders, resetDatabase } from '../api/client';

function HomePage() {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({
    successCount: 5,
    retrySuccessCount: 3,
    manualRetryCount: 1,
  });

  const generateMutation = useMutation({
    mutationFn: generateOrders,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
  });

  const resetMutation = useMutation({
    mutationFn: resetDatabase,
    onSuccess: () => {
      queryClient.invalidateQueries();
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    generateMutation.mutate(formData);
  };

  const handleReset = () => {
    if (window.confirm('⚠️ WARNING: This will delete ALL data from the database and clear all queues.\n\nThis action cannot be undone.\n\nAre you sure you want to continue?')) {
      resetMutation.mutate();
    }
  };

  return (
    <div className="px-4 py-6">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Ecomflow Integration Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-4">Generate Test Orders</h2>
          <p className="text-sm text-gray-600 mb-4">
            Create multiple orders with different failure scenarios to test the system
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="bg-green-50 border border-green-200 rounded-lg p-3">
              <label className="block text-sm font-medium text-green-900 mb-1">
                Success Orders
              </label>
              <input
                type="number"
                min="0"
                max="50"
                value={formData.successCount}
                onChange={(e) => setFormData({ ...formData, successCount: parseInt(e.target.value) || 0 })}
                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-green-500 focus:ring-green-500 p-2 border"
              />
              <p className="text-xs text-green-700 mt-1">Orders that sync immediately without errors</p>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
              <label className="block text-sm font-medium text-yellow-900 mb-1">
                Auto-Retry Orders
              </label>
              <input
                type="number"
                min="0"
                max="50"
                value={formData.retrySuccessCount}
                onChange={(e) => setFormData({ ...formData, retrySuccessCount: parseInt(e.target.value) || 0 })}
                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-yellow-500 focus:ring-yellow-500 p-2 border"
              />
              <p className="text-xs text-yellow-700 mt-1">Orders that fail once, then auto-succeed on retry</p>
            </div>

            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
              <label className="block text-sm font-medium text-red-900 mb-1">
                Manual Retry Orders
              </label>
              <input
                type="number"
                min="0"
                max="50"
                value={formData.manualRetryCount}
                onChange={(e) => setFormData({ ...formData, manualRetryCount: parseInt(e.target.value) || 0 })}
                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 p-2 border"
              />
              <p className="text-xs text-red-700 mt-1">Orders that fail all retries and need manual intervention</p>
            </div>

            <div className="bg-gray-100 rounded-lg p-3">
              <div className="text-sm font-medium text-gray-700">
                Total: {formData.successCount + formData.retrySuccessCount + formData.manualRetryCount} orders
              </div>
            </div>

            <button
              type="submit"
              disabled={generateMutation.isPending}
              className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:bg-gray-400 font-medium"
            >
              {generateMutation.isPending ? 'Generating Orders...' : 'Generate & Submit Orders'}
            </button>
          </form>

          {generateMutation.isSuccess && (
            <div className="mt-4 p-4 bg-green-50 border border-green-200 text-green-800 rounded">
              <p className="font-medium">Orders generated successfully!</p>
              {generateMutation.data?.stats && (
                <p className="text-sm mt-1">
                  {generateMutation.data.stats.successful} orders queued for processing
                </p>
              )}
            </div>
          )}

          {generateMutation.isError && (
            <div className="mt-4 p-4 bg-red-50 border border-red-200 text-red-800 rounded">
              Error generating orders: {generateMutation.error?.message}
            </div>
          )}

          <div className="mt-6 pt-6 border-t border-gray-200">
            <h3 className="text-sm font-semibold text-gray-700 mb-2">Danger Zone</h3>
            <button
              onClick={handleReset}
              disabled={resetMutation.isPending}
              className="w-full bg-red-600 text-white py-2 px-4 rounded-md hover:bg-red-700 disabled:bg-gray-400 font-medium"
            >
              {resetMutation.isPending ? 'Resetting Database...' : 'Reset Database'}
            </button>
            <p className="text-xs text-gray-500 mt-2">
              Deletes all orders, events, and queues. Use for demo reset.
            </p>

            {resetMutation.isSuccess && (
              <div className="mt-3 p-3 bg-green-50 border border-green-200 text-green-800 rounded text-sm">
                Database reset successfully!
              </div>
            )}

            {resetMutation.isError && (
              <div className="mt-3 p-3 bg-red-50 border border-red-200 text-red-800 rounded text-sm">
                Error: {resetMutation.error?.message}
              </div>
            )}
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-4">System Overview</h2>
          <div className="space-y-3">
            <div className="p-3 bg-gray-50 rounded">
              <p className="text-sm font-medium text-gray-700">Flow</p>
              <p className="text-xs text-gray-600 mt-1">Fulfil ERP → Ecomflow → Mabang WMS</p>
            </div>
            <div className="p-3 bg-gray-50 rounded">
              <p className="text-sm font-medium text-gray-700">Queue System</p>
              <p className="text-xs text-gray-600 mt-1">BullMQ with Redis (production-grade)</p>
            </div>
            <div className="p-3 bg-gray-50 rounded">
              <p className="text-sm font-medium text-gray-700">Architecture</p>
              <p className="text-xs text-gray-600 mt-1">Clean Architecture with Event Sourcing</p>
            </div>
            <div className="p-3 bg-gray-50 rounded">
              <p className="text-sm font-medium text-gray-700">Monitoring</p>
              <p className="text-xs text-gray-600 mt-1">Prometheus metrics + structured logging</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default HomePage;
