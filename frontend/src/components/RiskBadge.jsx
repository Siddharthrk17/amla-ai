export function RiskBadge({ level, riskPercent }) {
  const styles = {
    Low: 'bg-[#E8F5EE] text-[#16845B] border-[#BBE5CE]',
    Medium: 'bg-amber-50 text-amber-700 border-amber-200',
    High: 'bg-orange-50 text-orange-700 border-orange-200',
    Critical: 'bg-red-50 text-[#DC2626] border-red-200',
  };

  const label = level || 'Unassessed';
  const cls = styles[level] || 'bg-slate-100 text-[#64748B] border-[#E2E8F0]';

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${cls}`}>
      <span>{label}</span>
      {riskPercent !== null && riskPercent !== undefined && (
        <span className="font-semibold">{riskPercent}%</span>
      )}
    </span>
  );
}

export function StatusBadge({ status }) {
  const styles = {
    'Still in Storage': 'bg-slate-100 text-[#1E293B] border-[#E2E8F0]',
    'Partially Dispatched': 'bg-amber-50 text-amber-700 border-amber-200',
    Dispatched: 'bg-[#E8F5EE] text-[#16845B] border-[#BBE5CE]',
    Spoiled: 'bg-red-50 text-[#DC2626] border-red-200',
  };

  const cls = styles[status] || 'bg-slate-100 text-[#64748B] border-[#E2E8F0]';

  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${cls}`}>
      {status}
    </span>
  );
}
