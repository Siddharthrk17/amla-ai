import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  Eye,
  Pencil,
  Trash2,
  Thermometer,
  BrainCircuit,
  Plus,
  X,
} from 'lucide-react';
import api from '../api/client';
import { RiskBadge, StatusBadge } from '../components/RiskBadge';
import ConfirmModal from '../components/ConfirmModal';
import ReadingModal from '../components/ReadingModal';
import {
  BATCH_STATUSES,
  BATCH_UNITS,
  FOOD_CATEGORIES,
  formatDate,
} from '../utils/constants';

export default function BatchManagementPage() {
  const [searchParams] = useSearchParams();
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    category: 'All',
    riskLevel: 'All',
    status: 'All',
    expiryBefore: '',
  });

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [readingTarget, setReadingTarget] = useState(null);
  const [editTarget, setEditTarget] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [predictingId, setPredictingId] = useState(null);

  useEffect(() => {
    const q = searchParams.get('search') || '';
    if (q) {
      setFilters((prev) => ({ ...prev, search: q }));
    }
  }, [searchParams]);

  const fetchBatches = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (filters.search.trim()) params.search = filters.search.trim();
      if (filters.category !== 'All') params.category = filters.category;
      if (filters.riskLevel !== 'All') params.riskLevel = filters.riskLevel;
      if (filters.status !== 'All') params.status = filters.status;
      if (filters.expiryBefore) params.expiryBefore = filters.expiryBefore;

      const res = await api.get('/batches', { params });
      setBatches(res.data.batches);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load batches.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchBatches();
  }, [fetchBatches]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/batches/${deleteTarget._id}`);
      setMessage(`Batch ${deleteTarget.batchId} deleted.`);
      setDeleteTarget(null);
      fetchBatches();
    } catch (err) {
      setError(err.response?.data?.message || 'Delete failed.');
    } finally {
      setDeleting(false);
    }
  };

  const handleRunPrediction = async (batch) => {
    setPredictingId(batch._id);
    setError('');
    setMessage('');
    try {
      const res = await api.post(`/batches/${batch._id}/predict`);
      setMessage(
        `AI prediction updated for ${batch.batchId}: ${res.data.prediction.riskLevel} Risk (${res.data.prediction.spoilageRisk}%).`
      );
      fetchBatches();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to run prediction.');
    } finally {
      setPredictingId(null);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editTarget) return;
    setSavingEdit(true);
    try {
      await api.put(`/batches/${editTarget._id}`, {
        productName: editTarget.productName,
        category: editTarget.category,
        quantity: Number(editTarget.quantity),
        unit: editTarget.unit,
        supplier: editTarget.supplier,
        storageLocation: editTarget.storageLocation,
        status: editTarget.status,
      });
      setMessage(`Batch ${editTarget.batchId} updated.`);
      setEditTarget(null);
      fetchBatches();
    } catch (err) {
      setError(err.response?.data?.message || 'Update failed.');
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#1E293B]">Batch Management</h1>
          <p className="text-sm text-[#64748B]">
            Search, filter, update storage readings, and run AI spoilage predictions across batches.
          </p>
        </div>
        <Link to="/batches/new" className="btn-primary">
          <Plus className="h-4 w-4" />
          Register New Batch
        </Link>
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

      {/* Filters */}
      <div className="card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative">
          <Search className="h-4 w-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search ID, product, supplier..."
            value={filters.search}
            onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))}
            className="input-field pl-9"
          />
        </div>

        <select
          value={filters.category}
          onChange={(e) => setFilters((p) => ({ ...p, category: e.target.value }))}
          className="input-field"
        >
          <option value="All">All Categories</option>
          {FOOD_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={filters.riskLevel}
          onChange={(e) => setFilters((p) => ({ ...p, riskLevel: e.target.value }))}
          className="input-field"
        >
          <option value="All">All Risk Levels</option>
          <option value="Low">Low</option>
          <option value="Medium">Medium</option>
          <option value="High">High</option>
          <option value="Critical">Critical</option>
        </select>

        <select
          value={filters.status}
          onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))}
          className="input-field"
        >
          <option value="All">All Statuses</option>
          {BATCH_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <input
          type="date"
          value={filters.expiryBefore}
          onChange={(e) => setFilters((p) => ({ ...p, expiryBefore: e.target.value }))}
          title="Expiry on or before"
          className="input-field"
        />
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs font-semibold uppercase text-[#64748B]">
              <tr>
                <th className="px-4 py-3">Batch ID</th>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Quantity</th>
                <th className="px-4 py-3">Arrival Date</th>
                <th className="px-4 py-3">Expiry Date</th>
                <th className="px-4 py-3">Current Risk</th>
                <th className="px-4 py-3">Remaining Shelf Life</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {loading ? (
                <tr>
                  <td colSpan={10} className="px-4 py-10 text-center text-[#64748B]">
                    Loading batches...
                  </td>
                </tr>
              ) : batches.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-10 text-center text-[#64748B]">
                    No batches match your current filters.
                  </td>
                </tr>
              ) : (
                batches.map((b) => (
                  <tr key={b._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-[#1E293B]">
                      <Link to={`/batches/${b._id}`} className="hover:text-[#16845B] hover:underline">
                        {b.batchId}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-[#1E293B]">{b.productName}</div>
                      <div className="text-xs text-[#64748B]">{b.storageLocation}</div>
                    </td>
                    <td className="px-4 py-3 text-[#64748B]">{b.category}</td>
                    <td className="px-4 py-3 text-[#1E293B]">
                      {b.quantity - (b.dispatchedQuantity || 0)} / {b.quantity} {b.unit}
                    </td>
                    <td className="px-4 py-3 text-[#64748B]">{formatDate(b.arrivalDate)}</td>
                    <td className="px-4 py-3 text-[#64748B]">{formatDate(b.expiryDate)}</td>
                    <td className="px-4 py-3">
                      <RiskBadge level={b.latestRiskLevel} riskPercent={b.latestRisk} />
                    </td>
                    <td className="px-4 py-3 font-medium text-[#1E293B]">
                      {b.latestRemainingShelfLife !== null && b.latestRemainingShelfLife !== undefined
                        ? `${b.latestRemainingShelfLife} days`
                        : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={b.status} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          to={`/batches/${b._id}`}
                          className="p-1.5 rounded-lg border border-[#E2E8F0] text-[#64748B] hover:text-[#16845B] hover:bg-[#E8F5EE]"
                          title="View Details"
                        >
                          <Eye className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => setEditTarget({ ...b })}
                          className="p-1.5 rounded-lg border border-[#E2E8F0] text-[#64748B] hover:text-[#1E293B] hover:bg-slate-100"
                          title="Edit Batch"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setReadingTarget(b)}
                          className="p-1.5 rounded-lg border border-[#E2E8F0] text-[#64748B] hover:text-[#16845B] hover:bg-[#E8F5EE]"
                          title="Update Environmental Conditions"
                        >
                          <Thermometer className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRunPrediction(b)}
                          disabled={predictingId === b._id}
                          className="p-1.5 rounded-lg border border-[#E2E8F0] text-[#64748B] hover:text-[#16845B] hover:bg-[#E8F5EE] disabled:opacity-50"
                          title="Run Spoilage Prediction"
                        >
                          <BrainCircuit className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(b)}
                          className="p-1.5 rounded-lg border border-[#E2E8F0] text-[#64748B] hover:text-[#DC2626] hover:bg-red-50"
                          title="Delete Batch"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delete confirmation */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Batch"
        message={
          deleteTarget
            ? `Are you sure you want to delete ${deleteTarget.batchId} (${deleteTarget.productName})? All environmental logs and predictions for this batch will also be removed.`
            : ''
        }
        confirmLabel="Delete Batch"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Update environmental conditions */}
      <ReadingModal
        batch={readingTarget}
        onClose={() => setReadingTarget(null)}
        onSaved={(res) => {
          setMessage(
            `Reading recorded for ${res.batch.batchId}. Updated risk: ${
              res.latestPrediction?.riskLevel || 'saved'
            }.`
          );
          fetchBatches();
        }}
      />

      {/* Edit Modal */}
      {editTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="card w-full max-w-lg p-6">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <h3 className="text-base font-semibold text-[#1E293B]">
                Edit Batch ({editTarget.batchId})
              </h3>
              <button type="button" onClick={() => setEditTarget(null)} className="text-[#64748B]">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#1E293B] mb-1">Product Name</label>
                <input
                  type="text"
                  required
                  value={editTarget.productName}
                  onChange={(e) => setEditTarget((p) => ({ ...p, productName: e.target.value }))}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1E293B] mb-1">Category</label>
                <select
                  value={editTarget.category}
                  onChange={(e) => setEditTarget((p) => ({ ...p, category: e.target.value }))}
                  className="input-field"
                >
                  {FOOD_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1E293B] mb-1">Status</label>
                <select
                  value={editTarget.status}
                  onChange={(e) => setEditTarget((p) => ({ ...p, status: e.target.value }))}
                  className="input-field"
                >
                  {BATCH_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1E293B] mb-1">Quantity</label>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  required
                  value={editTarget.quantity}
                  onChange={(e) => setEditTarget((p) => ({ ...p, quantity: e.target.value }))}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1E293B] mb-1">Unit</label>
                <select
                  value={editTarget.unit}
                  onChange={(e) => setEditTarget((p) => ({ ...p, unit: e.target.value }))}
                  className="input-field"
                >
                  {BATCH_UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1E293B] mb-1">Supplier</label>
                <input
                  type="text"
                  required
                  value={editTarget.supplier}
                  onChange={(e) => setEditTarget((p) => ({ ...p, supplier: e.target.value }))}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1E293B] mb-1">Storage Location</label>
                <input
                  type="text"
                  required
                  value={editTarget.storageLocation}
                  onChange={(e) => setEditTarget((p) => ({ ...p, storageLocation: e.target.value }))}
                  className="input-field"
                />
              </div>
              <div className="sm:col-span-2 flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setEditTarget(null)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={savingEdit} className="btn-primary">
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
