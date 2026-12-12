import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LineChart,
  Line,
  Legend,
} from 'recharts';
import api from '../api/client';

export default function ReportsPage() {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/reports')
      .then((res) => setReport(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load reports.'))
      .finally(() => setLoading(false));
  }, []);

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const res = await api.get('/reports/export', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'amla-ai-inventory-report.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      setError('Failed to export CSV report.');
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return <div className="py-16 text-center text-sm text-[#64748B]">Generating analytics from MongoDB...</div>;
  }

  if (error || !report) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-[#DC2626]">
        {error || 'No report data available.'}
      </div>
    );
  }

  const { kpis, categoryWiseRisk, monthlySpoilageTrends, storageConditionTrends, dispatchPerformance } =
    report;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#1E293B]">Reports & Analytics</h1>
          <p className="text-sm text-[#64748B]">
            Cold-chain spoilage metrics, category risk analysis, storage trends, and dispatch performance.
          </p>
        </div>
        <button type="button" onClick={handleExportCsv} disabled={exporting} className="btn-primary">
          <Download className="h-4 w-4" />
          {exporting ? 'Exporting...' : 'Export CSV Report'}
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-4">
          <div className="text-xs font-medium text-[#64748B]">Total Batches Processed</div>
          <div className="mt-1 text-2xl font-bold text-[#1E293B]">{kpis.totalBatchesProcessed}</div>
        </div>
        <div className="card p-4">
          <div className="text-xs font-medium text-[#64748B]">Spoiled Batches</div>
          <div className="mt-1 text-2xl font-bold text-[#DC2626]">{kpis.spoiledBatchCount}</div>
        </div>
        <div className="card p-4">
          <div className="text-xs font-medium text-[#64748B]">Total Quantity Spoiled</div>
          <div className="mt-1 text-2xl font-bold text-[#DC2626]">{kpis.totalQuantitySpoiled}</div>
        </div>
        <div className="card p-4">
          <div className="text-xs font-medium text-[#64748B]">High / Critical Risk Batches</div>
          <div className="mt-1 text-2xl font-bold text-[#F59E0B]">{kpis.highRiskBatchCount}</div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <h2 className="text-base font-semibold text-[#1E293B]">Food-Category-Wise Average Risk</h2>
          <p className="text-xs text-[#64748B] mb-4">Average spoilage risk (%) per category</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryWiseRisk} margin={{ top: 5, right: 20, left: 0, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#64748B' }} angle={-15} textAnchor="end" interval={0} />
                <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip />
                <Bar dataKey="avgRisk" name="Avg Risk (%)" fill="#16845B" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="text-base font-semibold text-[#1E293B]">Monthly Spoilage & Dispatch Trends</h2>
          <p className="text-xs text-[#64748B] mb-4">Batch volume processed, dispatched, and spoiled</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlySpoilageTrends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="totalBatches" name="Total" fill="#16845B" radius={[4, 4, 0, 0]} />
                <Bar dataKey="dispatchedBatches" name="Dispatched" fill="#64748B" radius={[4, 4, 0, 0]} />
                <Bar dataKey="spoiledBatches" name="Spoiled" fill="#DC2626" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="text-base font-semibold text-[#1E293B]">Storage Condition Trends</h2>
          <p className="text-xs text-[#64748B] mb-4">Daily average temperature (°C) and humidity (%)</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={storageConditionTrends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="avgTemperature" name="Avg Temp (°C)" stroke="#DC2626" strokeWidth={2} />
                <Line type="monotone" dataKey="avgHumidity" name="Avg Humidity (%)" stroke="#16845B" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Dispatch Performance */}
        <div className="card p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#1E293B]">Dispatch Performance Summary</h2>
            <p className="text-xs text-[#64748B] mb-4">
              Ratio of successfully dispatched batches vs spoiled inventory
            </p>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-lg bg-[#E8F5EE] border border-[#BBE5CE] p-3">
                <div className="text-xs text-[#16845B]">Dispatch Success Rate</div>
                <div className="text-2xl font-bold text-[#16845B]">
                  {dispatchPerformance.dispatchSuccessRate}%
                </div>
              </div>
              <div className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-3">
                <div className="text-xs text-[#64748B]">Dispatch Events Logged</div>
                <div className="text-2xl font-bold text-[#1E293B]">
                  {dispatchPerformance.totalDispatchEvents}
                </div>
              </div>
              <div className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-3">
                <div className="text-xs text-[#64748B]">Fully Dispatched</div>
                <div className="text-xl font-bold text-[#1E293B]">
                  {dispatchPerformance.dispatchedCount}
                </div>
              </div>
              <div className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-3">
                <div className="text-xs text-[#64748B]">Partially Dispatched</div>
                <div className="text-xl font-bold text-[#1E293B]">
                  {dispatchPerformance.partialCount}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
