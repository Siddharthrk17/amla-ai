import { useEffect, useState } from 'react';
import { Thermometer, Droplets, X } from 'lucide-react';
import api from '../api/client';

export default function ReadingModal({ batch, onClose, onSaved }) {
  const [temperature, setTemperature] = useState('');
  const [humidity, setHumidity] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (batch) {
      setTemperature(String(batch.storageTemperature ?? ''));
      setHumidity(String(batch.humidity ?? ''));
      setNotes('');
      setError('');
    }
  }, [batch]);

  if (!batch) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const res = await api.post(`/batches/${batch._id}/readings`, {
        temperature: Number(temperature),
        humidity: Number(humidity),
        notes,
      });
      onSaved(res.data);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save environmental reading.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div className="card w-full max-w-md p-6">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
          <div>
            <h3 className="text-base font-semibold text-[#1E293B]">Update Storage Conditions</h3>
            <p className="text-xs text-[#64748B]">
              {batch.batchId} • {batch.productName}
            </p>
          </div>
          <button type="button" onClick={onClose} className="text-[#64748B] hover:text-[#1E293B]">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-[#DC2626]">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1 flex items-center gap-1.5 text-sm font-medium text-[#1E293B]">
              <Thermometer className="h-4 w-4 text-[#16845B]" />
              Storage Temperature (°C)
            </label>
            <input
              type="number"
              step="0.1"
              required
              value={temperature}
              onChange={(e) => setTemperature(e.target.value)}
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1 flex items-center gap-1.5 text-sm font-medium text-[#1E293B]">
              <Droplets className="h-4 w-4 text-[#16845B]" />
              Relative Humidity (%)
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
            <label className="mb-1 block text-sm font-medium text-[#1E293B]">Notes (Optional)</label>
            <input
              type="text"
              placeholder="e.g., Afternoon cold-room sensor check"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="input-field"
            />
          </div>

          <p className="text-xs text-[#64748B]">
            Saving a reading stores a timestamped record in MongoDB and automatically refreshes the AI spoilage prediction.
          </p>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving & Predicting...' : 'Save Reading'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
