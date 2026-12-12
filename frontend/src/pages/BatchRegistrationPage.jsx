import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, Info } from 'lucide-react';
import api from '../api/client';
import { BATCH_UNITS, CATEGORY_HINTS, FOOD_CATEGORIES } from '../utils/constants';

export default function BatchRegistrationPage() {
  const navigate = useNavigate();

  const today = new Date().toISOString().split('T')[0];
  const nextWeek = new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];

  const [form, setForm] = useState({
    productName: '',
    category: 'Fruits',
    quantity: '',
    unit: 'kg',
    supplier: '',
    arrivalDate: today,
    storageTemperature: '6.0',
    humidity: '88',
    expiryDate: nextWeek,
    transportationDuration: '8',
    storageLocation: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (Number(form.quantity) <= 0) {
      setError('Quantity must be greater than 0.');
      return;
    }
    if (new Date(form.expiryDate) <= new Date(form.arrivalDate)) {
      setError('Expected expiry date must be after the arrival date.');
      return;
    }
    if (Number(form.humidity) < 0 || Number(form.humidity) > 100) {
      setError('Storage humidity must be between 0% and 100%.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/batches', {
        ...form,
        quantity: Number(form.quantity),
        storageTemperature: Number(form.storageTemperature),
        humidity: Number(form.humidity),
        transportationDuration: Number(form.transportationDuration),
      });
      navigate(`/batches/${res.data.batch._id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to register batch.');
    } finally {
      setSubmitting(false);
    }
  };

  const hint = CATEGORY_HINTS[form.category];

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[#1E293B]">Register Incoming Food Batch</h1>
        <p className="text-sm text-[#64748B]">
          Log incoming perishable stock. Amla AI automatically assigns a Batch ID, stores initial environmental conditions, and runs an ML spoilage risk prediction.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#DC2626]">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="card p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-[#1E293B] mb-1">Batch ID</label>
            <input
              type="text"
              disabled
              value="Auto-generated on save (AML-YYYYMMDD-XXXX)"
              className="input-field bg-[#F8FAFC] text-[#64748B]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#1E293B] mb-1">Product Name *</label>
            <input
              name="productName"
              type="text"
              required
              placeholder="e.g., Fresh Atlantic Salmon"
              value={form.productName}
              onChange={handleChange}
              className="input-field"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#1E293B] mb-1">Food Category *</label>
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
            <label className="block text-sm font-medium text-[#1E293B] mb-1">Supplier Name *</label>
            <input
              name="supplier"
              type="text"
              required
              placeholder="e.g., Coastal Cold Marine Ltd."
              value={form.supplier}
              onChange={handleChange}
              className="input-field"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#1E293B] mb-1">Quantity *</label>
            <input
              name="quantity"
              type="number"
              step="0.01"
              min="0.01"
              required
              placeholder="e.g., 250"
              value={form.quantity}
              onChange={handleChange}
              className="input-field"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#1E293B] mb-1">Unit *</label>
            <select name="unit" value={form.unit} onChange={handleChange} className="input-field">
              {BATCH_UNITS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#1E293B] mb-1">Arrival Date *</label>
            <input
              name="arrivalDate"
              type="date"
              required
              value={form.arrivalDate}
              onChange={handleChange}
              className="input-field"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#1E293B] mb-1">Expected Expiry Date *</label>
            <input
              name="expiryDate"
              type="date"
              required
              value={form.expiryDate}
              onChange={handleChange}
              className="input-field"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#1E293B] mb-1">
              Initial Storage Temperature (°C) *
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
            <label className="block text-sm font-medium text-[#1E293B] mb-1">
              Storage Humidity (%) *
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
            <label className="block text-sm font-medium text-[#1E293B] mb-1">
              Transportation Duration (hours) *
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
            <label className="block text-sm font-medium text-[#1E293B] mb-1">
              Storage Location *
            </label>
            <input
              name="storageLocation"
              type="text"
              required
              placeholder="e.g., Cold Room A - Zone 2"
              value={form.storageLocation}
              onChange={handleChange}
              className="input-field"
            />
          </div>
        </div>

        {hint && (
          <div className="flex items-start gap-2.5 rounded-lg border border-[#BBE5CE] bg-[#E8F5EE] p-3 text-xs text-[#1E293B]">
            <Info className="h-4 w-4 text-[#16845B] shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">{form.category} Reference Band:</span> Ideal temp{' '}
              {hint.temp}, humidity {hint.humidity}, typical shelf life {hint.shelfLife}.
            </div>
          </div>
        )}

        <div className="flex justify-end gap-3 pt-2 border-t border-[#E2E8F0]">
          <button type="button" onClick={() => navigate('/batches')} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {submitting ? 'Registering & Running AI...' : 'Register Batch'}
          </button>
        </div>
      </form>
    </div>
  );
}
