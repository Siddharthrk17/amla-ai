import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BrainCircuit,
  Thermometer,
  Droplets,
  Truck,
  MapPin,
  Loader2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import api from '../api/client';
import { RiskBadge, StatusBadge } from '../components/RiskBadge';
import { formatDate, formatDateTime } from '../utils/constants';

export default function BatchDetailsPage() {
  const { id } = useParams();
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [temp, setTemp] = useState('');
  const [humidity, setHumidity] = useState('');
  const [notes, setNotes] = useState('');
  const [savingReading, setSavingReading] = useState(false);
  const [runningPrediction, setRunningPrediction] = useState(false);

  const loadDetails = useCallback(async () => {
    try {
      const res = await api.get(`/batches/${id}`);
      setDetails(res.data);
      setTemp(String(res.data.batch.storageTemperature));
      setHumidity(String(res.data.batch.humidity));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load batch details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  const handleAddReading = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setSavingReading(true);
    try {
      const res = await api.post(`/batches/${id}/readings`, {
        temperature: Number(temp),
        humidity: Number(humidity),
        notes,
      });
      setNotes('');
      setNotice(
        res.data.mlWarning
          ? `Reading saved. ML note: ${res.data.mlWarning}`
          : 'New environmental reading saved and AI spoilage prediction updated.'
      );
      await loadDetails();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to record reading.');
    } finally {
      setSavingReading(false);
    }
  };

  const handleRunPrediction = async () => {
    setError('');
    setNotice('');
    setRunningPrediction(true);
    try {
      await api.post(`/batches/${id}/predict`);
      setNotice('Fresh AI spoilage prediction generated and saved.');
      await loadDetails();
    } catch (err) {
      setError(err.response?.data?.message || 'Prediction failed.');
    } finally {
      setRunningPrediction(false);
    }
  };

  if (loading) {
    return <div className="py-16 text-center text-sm text-[#64748B]">Loading batch details...</div>;
  }

  if (!details) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-[#DC2626]">
        {error || 'Batch not found.'}
      </div>
    );
  }

  const { batch, environmentalReadings, predictions, dispatchRecords } = details;
  const latestPrediction = predictions[0] || null;

  const chartData = environmentalReadings.map((r) => ({
    time: formatDateTime(r.recordedAt),
    temperature: r.temperature,
    humidity: r.humidity,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <Link
            to="/batches"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] hover:text-[#16845B] mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Batch Management
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-[#1E293B]">{batch.productName}</h1>
            <span className="font-mono text-xs bg-slate-100 border border-[#E2E8F0] rounded px-2 py-0.5 text-[#1E293B]">
              {batch.batchId}
            </span>
            <StatusBadge status={batch.status} />
          </div>
        </div>

        <button
          type="button"
          onClick={handleRunPrediction}
          disabled={runningPrediction}
          className="btn-primary"
        >
          {runningPrediction ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <BrainCircuit className="h-4 w-4" />
          )}
          {runningPrediction ? 'Predicting...' : 'Run Fresh AI Prediction'}
        </button>
      </div>

      {notice && (
        <div className="rounded-lg border border-[#BBE5CE] bg-[#E8F5EE] px-4 py-3 text-sm text-[#16845B]">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#DC2626]">
          {error}
        </div>
      )}

      {/* Top Info + Latest Prediction */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card p-5 lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <div className="text-xs font-semibold uppercase text-[#64748B] mb-2">
              Product & Supplier Details
            </div>
            <dl className="space-y-1.5">
              <div className="flex justify-between">
                <dt className="text-[#64748B]">Category</dt>
                <dd className="font-medium text-[#1E293B]">{batch.category}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#64748B]">Remaining / Total Qty</dt>
                <dd className="font-medium text-[#1E293B]">
                  {batch.quantity - (batch.dispatchedQuantity || 0)} / {batch.quantity} {batch.unit}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#64748B]">Supplier</dt>
                <dd className="font-medium text-[#1E293B]">{batch.supplier}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#64748B]">Arrival Date</dt>
                <dd className="font-medium text-[#1E293B]">{formatDate(batch.arrivalDate)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#64748B]">Expected Expiry</dt>
                <dd className="font-medium text-[#1E293B]">{formatDate(batch.expiryDate)}</dd>
              </div>
            </dl>
          </div>

          <div>
            <div className="text-xs font-semibold uppercase text-[#64748B] mb-2">
              Storage & Transportation
            </div>
            <dl className="space-y-1.5">
              <div className="flex justify-between">
                <dt className="text-[#64748B] flex items-center gap-1">
                  <Thermometer className="h-3.5 w-3.5" /> Current Temp
                </dt>
                <dd className="font-medium text-[#1E293B]">{batch.storageTemperature}°C</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#64748B] flex items-center gap-1">
                  <Droplets className="h-3.5 w-3.5" /> Humidity
                </dt>
                <dd className="font-medium text-[#1E293B]">{batch.humidity}%</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#64748B] flex items-center gap-1">
                  <Truck className="h-3.5 w-3.5" /> Transit Duration
                </dt>
                <dd className="font-medium text-[#1E293B]">{batch.transportationDuration} hrs</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#64748B]">Storage Duration</dt>
                <dd className="font-medium text-[#1E293B]">{batch.storageDuration} days</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#64748B] flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" /> Location
                </dt>
                <dd className="font-medium text-[#1E293B]">{batch.storageLocation}</dd>
              </div>
            </dl>
          </div>
        </div>

        {/* Latest AI Prediction Card */}
        <div className="card p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#1E293B]">Latest AI Prediction</h2>
              <RiskBadge level={batch.latestRiskLevel} riskPercent={batch.latestRisk} />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-3">
                <div className="text-xs text-[#64748B]">Spoilage Risk</div>
                <div className="text-2xl font-bold text-[#1E293B]">
                  {batch.latestRisk !== null && batch.latestRisk !== undefined
                    ? `${batch.latestRisk}%`
                    : '—'}
                </div>
              </div>
              <div className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-3">
                <div className="text-xs text-[#64748B]">Est. Shelf Life</div>
                <div className="text-2xl font-bold text-[#16845B]">
                  {batch.latestRemainingShelfLife !== null &&
                  batch.latestRemainingShelfLife !== undefined
                    ? `${batch.latestRemainingShelfLife}d`
                    : '—'}
                </div>
              </div>
            </div>

            <div className="mt-3 rounded-lg bg-[#E8F5EE] border border-[#BBE5CE] p-3">
              <div className="text-[11px] font-semibold uppercase text-[#16845B]">
                Recommended Action
              </div>
              <div className="text-sm font-medium text-[#1E293B] mt-0.5">
                {batch.latestRecommendedAction || 'Run prediction to generate guidance'}
              </div>
            </div>
          </div>

          <div className="mt-3 text-[11px] text-[#64748B]">
            Experimental ML estimate • Updated {formatDateTime(batch.lastPredictedAt)}
          </div>
        </div>
      </div>

      {/* Contributing factors if present */}
      {latestPrediction?.contributingFactors?.length > 0 && (
        <div className="card p-5">
          <h2 className="text-base font-semibold text-[#1E293B] mb-3">
            Factors Contributing to Latest Prediction
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {latestPrediction.contributingFactors.map((f) => (
              <div key={f.factor} className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                <div className="text-xs font-medium text-[#1E293B]">{f.label}</div>
                <div
                  className={`mt-1.5 text-sm font-bold ${
                    f.impactPoints > 2
                      ? 'text-[#DC2626]'
                      : f.impactPoints < -2
                      ? 'text-[#16845B]'
                      : 'text-[#64748B]'
                  }`}
                >
                  {f.impactPoints > 0 ? `+${f.impactPoints}%` : `${f.impactPoints}%`} risk impact
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Environmental History Chart + Log New Reading */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card p-5 lg:col-span-2">
          <h2 className="text-base font-semibold text-[#1E293B]">
            Temperature & Humidity History
          </h2>
          <p className="text-xs text-[#64748B] mb-4">
            Timestamped environmental readings stored in MongoDB
          </p>
          <div className="h-64">
            {chartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-[#64748B]">
                No environmental readings recorded yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#1E293B' }} unit="°C" />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    domain={[0, 100]}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    unit="%"
                  />
                  <Tooltip />
                  <Legend />
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="temperature"
                    name="Temperature (°C)"
                    stroke="#DC2626"
                    strokeWidth={2}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="humidity"
                    name="Humidity (%)"
                    stroke="#16845B"
                    strokeWidth={2}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="card p-5">
          <h2 className="text-base font-semibold text-[#1E293B]">Log New Reading</h2>
          <p className="text-xs text-[#64748B] mb-4">
            Saves reading with timestamp & refreshes AI prediction.
          </p>

          <form onSubmit={handleAddReading} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-[#1E293B] mb-1">
                Temperature (°C)
              </label>
              <input
                type="number"
                step="0.1"
                required
                value={temp}
                onChange={(e) => setTemp(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#1E293B] mb-1">
                Humidity (%)
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="100"
                required
                value={humidity}
                onChange={(e) => setHumidity(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#1E293B] mb-1">
                Notes (optional)
              </label>
              <input
                type="text"
                placeholder="e.g., Door seal checked"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="input-field"
              />
            </div>
            <button type="submit" disabled={savingReading} className="btn-primary w-full">
              {savingReading ? 'Saving & Predicting...' : 'Save Reading'}
            </button>
          </form>
        </div>
      </div>

      {/* Previous Predictions & Dispatch History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <h2 className="text-base font-semibold text-[#1E293B] mb-3">Prediction History</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                <tr>
                  <th className="px-3 py-2">Predicted At</th>
                  <th className="px-3 py-2">Conditions</th>
                  <th className="px-3 py-2">Risk</th>
                  <th className="px-3 py-2">Shelf Life</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {predictions.map((p) => (
                  <tr key={p._id}>
                    <td className="px-3 py-2 text-[#64748B]">{formatDateTime(p.predictedAt)}</td>
                    <td className="px-3 py-2 text-[#1E293B]">
                      {p.inputSnapshot?.storageTemperature}°C / {p.inputSnapshot?.humidity}%
                    </td>
                    <td className="px-3 py-2">
                      <RiskBadge level={p.riskLevel} riskPercent={p.spoilageRisk} />
                    </td>
                    <td className="px-3 py-2 font-medium text-[#1E293B]">
                      {p.remainingShelfLife} days
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="text-base font-semibold text-[#1E293B] mb-3">
            Environmental Readings & Dispatch Log
          </h2>
          <div className="space-y-3 max-h-64 overflow-y-auto text-xs">
            {environmentalReadings
              .slice()
              .reverse()
              .map((r) => (
                <div
                  key={r._id}
                  className="flex items-center justify-between border-b border-[#E2E8F0] pb-2"
                >
                  <div>
                    <div className="font-medium text-[#1E293B]">
                      {r.temperature}°C • {r.humidity}% RH
                    </div>
                    {r.notes && <div className="text-[#64748B]">{r.notes}</div>}
                  </div>
                  <div className="text-[#64748B]">{formatDateTime(r.recordedAt)}</div>
                </div>
              ))}
            {dispatchRecords.map((d) => (
              <div
                key={d._id}
                className="flex items-center justify-between border-b border-[#E2E8F0] pb-2 bg-[#F8FAFC] p-2 rounded"
              >
                <div>
                  <div className="font-medium text-[#1E293B]">
                    Dispatch Update: {d.status} ({d.dispatchedQuantity} {batch.unit})
                  </div>
                  {d.remarks && <div className="text-[#64748B]">{d.remarks}</div>}
                </div>
                <div className="text-[#64748B]">{formatDateTime(d.dispatchDate)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
