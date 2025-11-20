import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchReconciliation, triggerReconciliation } from '../api/client';

function ReconciliationPage() {
  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ['reconciliation'],
    queryFn: fetchReconciliation,
  });

  const triggerMutation = useMutation({
    mutationFn: triggerReconciliation,
    onSuccess: () => {
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ['reconciliation'] });
      }, 3000);
    },
  });

  if (isLoading) {
    return <div className="text-center py-12">Loading reconciliation data...</div>;
  }

  if (error) {
    return <div className="text-center py-12 text-red-600">Error loading reconciliation</div>;
  }

  const summary = data?.summary || {
    inSync: 0,
    onlyInErp: 0,
    onlyInWms: 0,
    statusMismatch: 0,
  };

  const discrepancies = data?.discrepancies || [];
  const totalOrders = summary.inSync + summary.onlyInErp + summary.onlyInWms + summary.statusMismatch;
  const healthScore = totalOrders > 0 ? Math.round((summary.inSync / totalOrders) * 100) : 100;

  return (
    <div className="px-4 py-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Reconciliation</h1>
          {data?.runAt && (
            <p className="text-sm text-gray-600 mt-1">
              Last run: {new Date(data.runAt).toLocaleString()}
            </p>
          )}
        </div>
        <button
          onClick={() => triggerMutation.mutate()}
          disabled={triggerMutation.isPending}
          className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:bg-gray-400"
        >
          {triggerMutation.isPending ? 'Running...' : 'Run Reconciliation'}
        </button>
      </div>

      {!data && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4 mb-6">
          <p className="text-yellow-800">
            No reconciliation has been run yet. Click "Run Reconciliation" to start.
          </p>
        </div>
      )}

      {data && (
        <>
          <div className="bg-white shadow rounded-lg p-6 mb-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">Health Score</h2>
              <div className={`text-3xl font-bold ${healthScore >= 90 ? 'text-green-600' : healthScore >= 70 ? 'text-yellow-600' : 'text-red-600'}`}>
                {healthScore}%
              </div>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-4">
              <div
                className={`h-4 rounded-full ${healthScore >= 90 ? 'bg-green-600' : healthScore >= 70 ? 'bg-yellow-600' : 'bg-red-600'}`}
                style={{ width: `${healthScore}%` }}
              ></div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-white shadow rounded-lg p-6">
              <div className="text-sm font-medium text-gray-500">In Sync</div>
              <div className="mt-2 text-3xl font-semibold text-green-600">{summary.inSync}</div>
            </div>
            <div className="bg-white shadow rounded-lg p-6">
              <div className="text-sm font-medium text-gray-500">Only in ERP</div>
              <div className="mt-2 text-3xl font-semibold text-yellow-600">{summary.onlyInErp}</div>
            </div>
            <div className="bg-white shadow rounded-lg p-6">
              <div className="text-sm font-medium text-gray-500">Only in WMS</div>
              <div className="mt-2 text-3xl font-semibold text-orange-600">{summary.onlyInWms}</div>
            </div>
            <div className="bg-white shadow rounded-lg p-6">
              <div className="text-sm font-medium text-gray-500">Status Mismatch</div>
              <div className="mt-2 text-3xl font-semibold text-red-600">{summary.statusMismatch}</div>
            </div>
          </div>

          {discrepancies.length > 0 && (
            <div className="bg-white shadow overflow-hidden sm:rounded-lg">
              <div className="px-4 py-5 sm:px-6">
                <h3 className="text-lg leading-6 font-medium text-gray-900">Discrepancies</h3>
                <p className="mt-1 text-sm text-gray-500">{discrepancies.length} issues found</p>
              </div>
              <div className="border-t border-gray-200">
                <ul className="divide-y divide-gray-200">
                  {discrepancies.map((discrepancy: any, index: number) => (
                    <li key={index} className="px-4 py-4">
                      <div className="flex justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-900">{discrepancy.erpOrderId}</p>
                          <p className="text-sm text-gray-500 mt-1">{discrepancy.details}</p>
                        </div>
                        <div>
                          <span className={`px-2 py-1 text-xs font-medium rounded ${
                            discrepancy.type === 'MISSING_IN_WMS' ? 'bg-yellow-100 text-yellow-800' :
                            discrepancy.type === 'MISSING_IN_ERP' ? 'bg-orange-100 text-orange-800' :
                            'bg-red-100 text-red-800'
                          }`}>
                            {discrepancy.type}
                          </span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {discrepancies.length === 0 && (
            <div className="bg-green-50 border border-green-200 rounded-md p-4">
              <p className="text-green-800">
                All systems in sync! No discrepancies found.
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default ReconciliationPage;
