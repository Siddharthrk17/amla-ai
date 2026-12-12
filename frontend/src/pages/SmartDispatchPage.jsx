import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Truck, X } from 'lucide-react';
import api from '../api/client';
import { RiskBadge, StatusBadge } from '../components/RiskBadge';
import { BATCH_STATUSES, formatDate, formatDateTime } from '../utils/constants';

export default function SmartDispatchPage() {
  const [recommendations, setRecommendations] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [dispatchForm, setDispatchForm] = useState({
    status: 'Dispatched',
    dispatchedQuantity: '',
    remarks: '',
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [recRes, histRes] = await Promise.all([
        api.get('/dispatch/recommendations'),
        api.get('/dispatch/history'),
      ]);
      setRecommendations(recRes.data.recommendations || []);
      setHistory(histRes.data.history || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load dispatch queue.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openModal = (batch) => {
    setSelectedBatch(batch);
    setDispatchForm({
      status: 'Dispatched',
      dispatchedQuantity: String(batch.remainingQuantity),
      remarks: '',
    });
    setError('');
  };

  const handleDispatchSubmit = async (e) => {
    e.preventDefault();
    if (!selectedBatch) return;
    setSaving(true);
    setError('');
    try {
      await api.post('/dispatch', {
        batchId: selectedBatch._id,
        status: dispatchForm.status,
        dispatchedQuantity: Number(dispatchForm.dispatchedQuantity || 0),
        remarks: dispatchForm.remarks,
      });
      setMessage(`Updated ${selectedBatch.batchId} to "${dispatchForm.status}".`);
      setSelectedBatch(null);
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update dispatch status.');
    } finally {
      setSaving(false);
    }
  };

  const priorityBadgeStyle = (rank) => {
    if (rank === 1) return 'bg-red-50 text-[#DC2626] border-red-200';
    if (rank === 2) return 'bg-orange-50 text-orange-700 border-orange-200';
    if (rank === 3) return 'bg-amber-50 text-amber-700 border-amber-200';
    return 'bg-[#E8F5EE] text-[#16845B] border-[#BBE5CE]';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1E293B]">Smart Dispatch Recommendations</h1>
        <p className="text-sm text-[#64748B]">
          Batches ranked by predicted spoilage risk, remaining shelf life, expiry date, and storage conditions.
        </p>
      </div>

      {message && (
        <div className="rounded-lg border border-[#BBE5CE] bg-[#E8F5EE] px-4 py-3 text-sm text-[#16845B]">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#DC2626]">
          {error}
        </div>
      )}

      {/* Priority Queue */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#1E293B]">Priority Dispatch Queue</h2>
          <span className="text-xs text-[#64748B]">{recommendations.length} active batches</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs font-semibold uppercase text-[#64748B]">
              <tr>
                <th className="px-4 py-3">Priority Rank</th>
                <th className="px-4 py-3">Batch & Product</th>
                <th className="px-4 py-3">Available Qty</th>
                <th className="px-4 py-3">Spoilage Risk</th>
                <th className="px-4 py-3">Est. Shelf Life</th>
                <th className="px-4 py-3">Expiry</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-[#64748B]">
                    Computing priority queue...
                  </td>
                </tr>
              ) : recommendations.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-[#64748B]">
                    No active batches awaiting dispatch.
                  </td>
                </tr>
              ) : (
                recommendations.map((b) => (
                  <tr key={b._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${priorityBadgeStyle(
                          b.priorityRank
                        )}`}
                      >
                        {b.priorityRank}. {b.priorityLabel}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        to={`/batches/${b._id}`}
                        className="font-medium text-[#1E293B] hover:text-[#16845B] hover:underline"
                      >
                        {b.productName}
                      </Link>
                      <div className="text-xs text-[#64748B]">
                        {b.batchId} • {b.category} • {b.storageTemperature}°C
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[#1E293B]">
                      {b.remainingQuantity} {b.unit}
                    </td>
                    <td className="px-4 py-3">
                      <RiskBadge level={b.latestRiskLevel} riskPercent={b.latestRisk} />
                    </td>
                    <td className="px-4 py-3 font-medium text-[#1E293B]">
                      {b.latestRemainingShelfLife !== null ? `${b.latestRemainingShelfLife} days` : '—'}
                    </td>
                    <td className="px-4 py-3 text-[#64748B]">{formatDate(b.expiryDate)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={b.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openModal(b)}
                        className="btn-primary px-3 py-1.5 text-xs"
                      >
                        <Truck className="h-3.5 w-3.5" />
                        Update Dispatch
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Dispatch History */}
      <div className="card p-5">
        <h2 className="text-base font-semibold text-[#1E293B] mb-3">Recent Dispatch & Status Log</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="px-3 py-2">Date</th>
                <th className="px-3 py-2">Batch</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Quantity</th>
                <th className="px-3 py-2">Updated By</th>
                <th className="px-3 py-2">Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {history.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-3 py-6 text-center text-[#64748B]">
                    No dispatch events logged yet.
                  </td>
                </tr>
              ) : (
                history.map((h) => (
                  <tr key={h._id}>
                    <td className="px-3 py-2 text-[#64748B]">{formatDateTime(h.dispatchDate)}</td>
                    <td className="px-3 py-2 font-medium text-[#1E293B]">
                      {h.batchId ? `${h.batchId.batchId} (${h.batchId.productName})` : 'Deleted Batch'}
                    </td>
                    <td className="px-3 py-2">
                      <StatusBadge status={h.status} />
                    </td>
                    <td className="px-3 py-2 text-[#1E293B]">
                      {h.dispatchedQuantity} {h.batchId?.unit || ''}
                    </td>
                    <td className="px-3 py-2 text-[#64748B]">{h.dispatchedBy?.name || 'System'}</td>
                    <td className="px-3 py-2 text-[#64748B]">{h.remarks || '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Update Dispatch Modal */}
      {selectedBatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="card w-full max-w-md p-6">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <div>
                <h3 className="text-base font-semibold text-[#1E293B]">Update Batch Dispatch Status</h3>
                <p className="text-xs text-[#64748B]">
                  {selectedBatch.batchId} • {selectedBatch.productName} ({selectedBatch.remainingQuantity}{' '}
                  {selectedBatch.unit} remaining)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBatch(null)}
                className="text-[#64748B]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleDispatchSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#1E293B] mb-1">New Status</label>
                <select
                  value={dispatchForm.status}
                  onChange={(e) =>
                    setDispatchForm((p) => ({ ...p, status: e.target.value }))
                  }
                  className="input-field"
                >
                  {BATCH_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              {dispatchForm.status === 'Partially Dispatched' && (
                <div>
                  <label className="block text-sm font-medium text-[#1E293B] mb-1">
                    Quantity to Dispatch ({selectedBatch.unit})
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    max={selectedBatch.remainingQuantity - 0.01}
                    required
                    value={dispatchForm.dispatchedQuantity}
                    onChange={(e) =>
                      setDispatchForm((p) => ({ ...p, dispatchedQuantity: e.target.value }))
                    }
                    className="input-field"
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-[#1E293B] mb-1">
                  Remarks (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g., Dispatched to Metro Supermarket Hub"
                  value={dispatchForm.remarks}
                  onChange={(e) =>
                    setDispatchForm((p) => ({ ...p, remarks: e.target.value }))
                  }
                  className="input-field"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedBatch(null)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? 'Updating...' : 'Save Status'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
