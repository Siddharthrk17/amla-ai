import { useEffect, useState } from 'react';
import { BrainCircuit, Info, Loader2, ShieldAlert } from 'lucide-react';
import api from '../api/client';
import { RiskBadge } from '../components/RiskBadge';
import { CATEGORY_HINTS, FOOD_CATEGORIES, formatDateTime } from '../utils/constants';

export default function AIPredictionsPage() {
  const [form, setForm] = useState({
    batchId: '',
    category: 'Dairy Products',
    productName: 'Whole Milk',
    storageTemperature: '6.5',
    humidity: '78',
    transportationDuration: '10',
    storageDuration: '3.5',
    quantity: '250',
    initialShelfLife: '10',
  });

  const [batches, setBatches] = useState([]);
  const [recentPredictions, setRecentPredictions] = useState([]);
  const [modelInfo, setModelInfo] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      api.get('/batches').catch(() => ({ data: { batches: [] } })),
      api.get('/predictions?limit=8').catch(() => ({ data: { predictions: [] } })),
      api.get('/predictions/model-info').catch(() => ({ data: null })),
    ]).then(([bRes, pRes, mRes]) => {
      setBatches(bRes.data.batches || []);
      setRecentPredictions(pRes.data.predictions || []);
      setModelInfo(mRes.data);
    });
  }, []);

  const handleBatchSelect = (selectedId) => {
    setForm((prev) => ({ ...prev, batchId: selectedId }));
    const b = batches.find((x) => x._id === selectedId);
    if (!b) return;
    const initialShelf = Math.max(
      1,
      Math.round((new Date(b.expiryDate) - new Date(b.arrivalDate)) / 86400000)
    );
    setForm({
      batchId: b._id,
      category: b.category,
      productName: b.productName,
      storageTemperature: String(b.storageTemperature),
      humidity: String(b.humidity),
      transportationDuration: String(b.transportationDuration),
      storageDuration: String(b.storageDuration || 1),
      quantity: String(b.quantity),
      initialShelfLife: String(initialShelf),
    });
  };

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handlePredict = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/predictions/predict', {
        batchId: form.batchId || undefined,
        category: form.category,
        productName: form.productName || undefined,
        storageTemperature: Number(form.storageTemperature),
        humidity: Number(form.humidity),
        transportationDuration: Number(form.transportationDuration),
        storageDuration: Number(form.storageDuration),
        quantity: Number(form.quantity),
        initialShelfLife: Number(form.initialShelfLife),
      });
      setResult(res.data);

      const pRes = await api.get('/predictions?limit=8');
      setRecentPredictions(pRes.data.predictions || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Prediction request failed.');
    } finally {
      setLoading(false);
    }
  };

  const hint = CATEGORY_HINTS[form.category];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1E293B]">AI Spoilage Risk Prediction</h1>
        <p className="text-sm text-[#64748B]">
          Food-category-aware Random Forest inference via Node.js → Python FastAPI ML Service.
        </p>
      </div>

      {/* Experimental Disclaimer */}
      <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-[#1E293B]">
        <ShieldAlert className="h-4 w-4 text-[#F59E0B] shrink-0 mt-0.5" />
        <span>
          <strong>Experimental Estimate Notice:</strong> The bundled Scikit-learn models are trained on synthetic cold-chain data for prototype evaluation. Predictions are decision-support estimates and <strong>do not guarantee food safety</strong>.
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Input Form */}
        <form onSubmit={handlePredict} className="card p-6 lg:col-span-2 space-y-4">
          <h2 className="text-base font-semibold text-[#1E293B]">Prediction Parameters</h2>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-[#DC2626]">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#1E293B] mb-1">
              Pre-fill from Existing Batch (Optional)
            </label>
            <select
              value={form.batchId}
              onChange={(e) => handleBatchSelect(e.target.value)}
              className="input-field"
            >
              <option value="">-- Custom / What-If Simulation --</option>
              {batches.map((b) => (
                <option key={b._id} value={b._id}>
                  {b.batchId} – {b.productName} ({b.category})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#1E293B] mb-1">
                Food Category *
              </label>
              <select
                name="category"
                value={form.category}
                onChange={handleChange}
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
              <label className="block text-xs font-medium text-[#1E293B] mb-1">
                Product Specifics
              </label>
              <input
                name="productName"
                type="text"
                placeholder="e.g., Greek Yogurt"
                value={form.productName}
                onChange={handleChange}
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#1E293B] mb-1">
                Storage Temp (°C) *
              </label>
              <input
                name="storageTemperature"
                type="number"
                step="0.1"
                required
                value={form.storageTemperature}
                onChange={handleChange}
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#1E293B] mb-1">
                Humidity (%) *
              </label>
              <input
                name="humidity"
                type="number"
                step="0.1"
                min="0"
                max="100"
                required
                value={form.humidity}
                onChange={handleChange}
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#1E293B] mb-1">
                Transport Duration (hrs) *
              </label>
              <input
                name="transportationDuration"
                type="number"
                step="0.5"
                min="0"
                required
                value={form.transportationDuration}
                onChange={handleChange}
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#1E293B] mb-1">
                Storage Duration (days) *
              </label>
              <input
                name="storageDuration"
                type="number"
                step="0.1"
                min="0"
                required
                value={form.storageDuration}
                onChange={handleChange}
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#1E293B] mb-1">
                Quantity *
              </label>
              <input
                name="quantity"
                type="number"
                step="1"
                min="1"
                required
                value={form.quantity}
                onChange={handleChange}
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#1E293B] mb-1">
                Initial Shelf Life (days) *
              </label>
              <input
                name="initialShelfLife"
                type="number"
                step="0.5"
                min="1"
                required
                value={form.initialShelfLife}
                onChange={handleChange}
                className="input-field"
              />
            </div>
          </div>

          {hint && (
            <div className="flex items-start gap-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-3 text-xs text-[#64748B]">
              <Info className="h-4 w-4 text-[#16845B] shrink-0 mt-0.5" />
              <span>
                <strong className="text-[#1E293B]">{form.category}</strong> optimal profile: {hint.temp}, {hint.humidity} RH, baseline {hint.shelfLife}.
              </span>
            </div>
          )}

          <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <BrainCircuit className="h-4 w-4" />
            )}
            {loading ? 'Running ML Prediction...' : 'Predict Spoilage Risk'}
          </button>
        </form>

        {/* Output Panel */}
        <div className="lg:col-span-3 space-y-6">
          <div className="card p-6">
            <h2 className="text-base font-semibold text-[#1E293B]">Prediction Output</h2>

            {!result ? (
              <div className="py-14 text-center text-sm text-[#64748B]">
                Adjust the parameters on the left and click <strong>Predict Spoilage Risk</strong> to see ML inference results and feature contributions.
              </div>
            ) : (
              <div className="mt-4 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                    <div className="text-xs text-[#64748B]">Spoilage Risk</div>
                    <div className="mt-1 text-3xl font-bold text-[#1E293B]">
                      {result.spoilageRisk}%
                    </div>
                    <div className="mt-2">
                      <RiskBadge level={result.riskLevel} />
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                    <div className="text-xs text-[#64748B]">Est. Remaining Shelf Life</div>
                    <div className="mt-1 text-3xl font-bold text-[#16845B]">
                      {result.remainingShelfLife} <span className="text-base font-medium">days</span>
                    </div>
                    <div className="mt-2 text-xs text-[#64748B]">Experimental estimate</div>
                  </div>

                  <div className="rounded-xl border border-[#BBE5CE] bg-[#E8F5EE] p-4">
                    <div className="text-xs font-semibold uppercase text-[#16845B]">
                      Recommended Action
                    </div>
                    <div className="mt-1.5 text-sm font-semibold text-[#1E293B]">
                      {result.recommendedAction}
                    </div>
                  </div>
                </div>

                {/* Contributing Factors */}
                <div>
                  <h3 className="text-sm font-semibold text-[#1E293B] mb-2">
                    Factors Contributing to This Prediction
                  </h3>
                  <div className="space-y-2.5">
                    {result.contributingFactors?.map((f) => {
                      const absImpact = Math.min(100, Math.abs(f.impactPoints) * 2);
                      const isPositive = f.impactPoints > 2;
                      const isNegative = f.impactPoints < -2;
                      return (
                        <div
                          key={f.factor}
                          className="rounded-lg border border-[#E2E8F0] bg-white p-3"
                        >
                          <div className="flex items-center justify-between gap-3 text-xs">
                            <span className="font-medium text-[#1E293B]">{f.label}</span>
                            <span
                              className={`font-bold shrink-0 ${
                                isPositive
                                  ? 'text-[#DC2626]'
                                  : isNegative
                                  ? 'text-[#16845B]'
                                  : 'text-[#64748B]'
                              }`}
                            >
                              {f.impactPoints > 0 ? `+${f.impactPoints}%` : `${f.impactPoints}%`}
                            </span>
                          </div>
                          <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                isPositive
                                  ? 'bg-[#DC2626]'
                                  : isNegative
                                  ? 'bg-[#16845B]'
                                  : 'bg-slate-400'
                              }`}
                              style={{ width: `${Math.max(4, absImpact)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {result.disclaimer && (
                  <p className="text-xs text-[#64748B] border-t border-[#E2E8F0] pt-3">
                    {result.disclaimer}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Model Metrics */}
          {modelInfo?.metrics && (
            <div className="card p-5">
              <h3 className="text-sm font-semibold text-[#1E293B] mb-3">
                Trained Model Evaluation Metrics (Test Split)
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-3">
                  <div className="text-[#64748B]">Classifier F1 / ROC-AUC</div>
                  <div className="mt-1 font-bold text-[#1E293B]">
                    {modelInfo.metrics.classification?.f1Weighted} /{' '}
                    {modelInfo.metrics.classification?.rocAucWeightedOvr}
                  </div>
                </div>
                <div className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-3">
                  <div className="text-[#64748B]">Precision / Recall</div>
                  <div className="mt-1 font-bold text-[#1E293B]">
                    {modelInfo.metrics.classification?.precisionWeighted} /{' '}
                    {modelInfo.metrics.classification?.recallWeighted}
                  </div>
                </div>
                <div className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-3">
                  <div className="text-[#64748B]">Shelf Life MAE / RMSE</div>
                  <div className="mt-1 font-bold text-[#1E293B]">
                    {modelInfo.metrics.shelfLifeRegression?.maeDays}d /{' '}
                    {modelInfo.metrics.shelfLifeRegression?.rmseDays}d
                  </div>
                </div>
                <div className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-3">
                  <div className="text-[#64748B]">Shelf Life R² Score</div>
                  <div className="mt-1 font-bold text-[#16845B]">
                    {modelInfo.metrics.shelfLifeRegression?.r2Score}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Recent Predictions Log */}
      <div className="card p-5">
        <h2 className="text-base font-semibold text-[#1E293B] mb-3">Recent Predictions</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="px-3 py-2">Time</th>
                <th className="px-3 py-2">Batch / Product</th>
                <th className="px-3 py-2">Category</th>
                <th className="px-3 py-2">Temp / RH</th>
                <th className="px-3 py-2">Risk</th>
                <th className="px-3 py-2">Remaining Shelf Life</th>
                <th className="px-3 py-2">Recommended Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {recentPredictions.map((p) => (
                <tr key={p._id}>
                  <td className="px-3 py-2 text-[#64748B]">{formatDateTime(p.predictedAt)}</td>
                  <td className="px-3 py-2 font-medium text-[#1E293B]">
                    {p.batchCode ? `${p.batchCode} • ` : ''}
                    {p.inputSnapshot?.productName || 'Ad-hoc Simulation'}
                  </td>
                  <td className="px-3 py-2 text-[#64748B]">{p.inputSnapshot?.category}</td>
                  <td className="px-3 py-2 text-[#1E293B]">
                    {p.inputSnapshot?.storageTemperature}°C / {p.inputSnapshot?.humidity}%
                  </td>
                  <td className="px-3 py-2">
                    <RiskBadge level={p.riskLevel} riskPercent={p.spoilageRisk} />
                  </td>
                  <td className="px-3 py-2 font-medium text-[#1E293B]">
                    {p.remainingShelfLife} days
                  </td>
                  <td className="px-3 py-2 text-[#64748B]">{p.recommendedAction}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
