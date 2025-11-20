import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { fetchFailedOrders, retryFailedOrder } from '../api/client';

function FailedOrdersPage() {
  const queryClient = useQueryClient();
  const [retryingJobs, setRetryingJobs] = useState<Set<string>>(new Set());
  const [retriedJobs, setRetriedJobs] = useState<Set<string>>(new Set());

  const { data, isLoading, error } = useQuery({
    queryKey: ['failed-orders'],
    queryFn: fetchFailedOrders,
    refetchInterval: 2000,
    onSuccess: (newData) => {
      const currentJobIds = new Set(newData.failed.map((job: any) => String(job.id)));
      setRetriedJobs(prev => {
        const next = new Set(prev);
        prev.forEach(jobId => {
          if (!currentJobIds.has(jobId)) {
            next.delete(jobId);
          }
        });
        return next;
      });
    },
  });

  const retryMutation = useMutation({
    mutationFn: ({ jobId, queue }: { jobId: string; queue: string }) =>
      retryFailedOrder(jobId, queue),
    onSuccess: (data, variables) => {
      setRetryingJobs(prev => {
        const next = new Set(prev);
        next.delete(variables.jobId);
        return next;
      });
      setRetriedJobs(prev => {
        const next = new Set(prev);
        next.add(variables.jobId);
        return next;
      });
      queryClient.invalidateQueries({ queryKey: ['failed-orders'] });
    },
    onError: (error, variables) => {
      alert(`Failed to retry: ${error.message}`);
      setRetryingJobs(prev => {
        const next = new Set(prev);
        next.delete(variables.jobId);
        return next;
      });
    },
  });

  if (isLoading) {
    return <div className="text-center py-12">Loading failed orders...</div>;
  }

  if (error) {
    return <div className="text-center py-12 text-red-600">Error loading failed orders</div>;
  }

  const failedOrders = data?.failed || [];
  const total = data?.total || 0;

  return (
    <div className="px-4 py-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Dead Letter Queue</h1>
        <p className="text-sm text-gray-600 mt-1">
          Failed jobs that require manual intervention
        </p>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
        <h3 className="text-sm font-semibold text-blue-900 mb-2">How Automatic Retries Work</h3>
        <div className="text-sm text-blue-800 space-y-1">
          <p>When an order fails to sync to WMS, the system automatically retries:</p>
          <ul className="list-disc list-inside ml-2 space-y-1 mt-2">
            <li><strong>Attempt 1:</strong> Immediate retry after 1 second</li>
            <li><strong>Attempt 2:</strong> Retry after 2 seconds (exponential backoff)</li>
            <li><strong>Attempt 3:</strong> Final retry after 4 seconds</li>
          </ul>
          <p className="mt-3 font-medium">
            Orders appear here after exhausting all 3 automatic retry attempts. Manual intervention is required.
          </p>
        </div>
      </div>

      <div className="bg-white shadow rounded-lg p-6 mb-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-medium text-gray-500">Failed Jobs</div>
            <div className="mt-2 text-3xl font-semibold text-red-600">{total}</div>
          </div>
          {total > 0 && (
            <div className="text-sm text-gray-500">
              These jobs have exhausted all retry attempts
            </div>
          )}
        </div>
      </div>

      {total === 0 ? (
        <div className="bg-green-50 border border-green-200 rounded-md p-4">
          <p className="text-green-800">
            No failed jobs! All orders are processing successfully.
          </p>
        </div>
      ) : (
        <div className="bg-white shadow overflow-hidden sm:rounded-lg">
          <div className="px-4 py-5 sm:px-6 border-b border-gray-200">
            <h3 className="text-lg leading-6 font-medium text-gray-900">Failed Jobs</h3>
            <p className="mt-1 text-sm text-gray-500">{total} jobs require attention</p>
          </div>
          <ul className="divide-y divide-gray-200">
            {failedOrders.map((job: any) => (
              <li key={job.id} className="px-4 py-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="px-2 py-1 text-xs font-medium rounded bg-purple-100 text-purple-800">
                        {job.queue}
                      </span>
                      <span className="text-sm font-mono text-gray-600">
                        Job ID: {job.id}
                      </span>
                    </div>

                    <div className="mb-2">
                      <p className="text-sm font-medium text-gray-900">
                        Order: {job.data?.erpOrderId || 'Unknown'}
                      </p>
                    </div>

                    <div className="bg-red-50 border border-red-200 rounded p-2 mb-2">
                      <p className="text-sm text-red-800 font-medium">Error:</p>
                      <p className="text-sm text-red-700">{job.failedReason || 'Unknown error'}</p>
                    </div>

                    <div className="flex gap-4 text-xs text-gray-500">
                      <span>Attempts: {job.attemptsMade}</span>
                      <span>
                        Failed: {job.finishedOn ? new Date(job.finishedOn).toLocaleString() : 'N/A'}
                      </span>
                    </div>
                  </div>

                  <div className="ml-4 flex flex-col gap-2">
                    <button
                      onClick={() => {
                        const jobId = String(job.id);
                        setRetryingJobs(prev => new Set(prev).add(jobId));
                        retryMutation.mutate({
                          jobId,
                          queue: job.queue
                        });
                      }}
                      disabled={retryingJobs.has(String(job.id))}
                      className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:bg-gray-400 text-sm font-medium whitespace-nowrap"
                    >
                      {retryingJobs.has(String(job.id)) ? 'Retrying...' : 'Retry'}
                    </button>
                    {retriedJobs.has(String(job.id)) && (
                      <span className="text-xs text-green-600">Processing...</span>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default FailedOrdersPage;
