import { formatNaira } from '../lib/format';

interface DiscrepancyCardProps {
  attempted: number | string;
  approved: number | string;
  unsuccessful: number | string;
  discrepancy: number | string;
}

export function DiscrepancyCard({ attempted, approved, unsuccessful, discrepancy }: DiscrepancyCardProps) {
  const hasDiff = Number(discrepancy) > 0;
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <MetricTile label="Attempted Total" value={formatNaira(attempted)} sub="All financial entries" />
      <MetricTile label="Approved (Settled)" value={formatNaira(approved)} sub="Status = APPROVED" tone="emerald" />
      <MetricTile label="Unsuccessful" value={formatNaira(unsuccessful)} sub="Declined / Timeout / Rev" tone="amber" />
      <MetricTile
        label="Discrepancy"
        value={formatNaira(discrepancy)}
        sub={hasDiff ? 'Explains merchant shortfall' : 'Fully reconciled'}
        tone={hasDiff ? 'rose' : 'emerald'}
      />
    </div>
  );
}

function MetricTile({
  label,
  value,
  sub,
  tone = 'slate',
}: {
  label: string;
  value: string;
  sub: string;
  tone?: 'slate' | 'emerald' | 'amber' | 'rose';
}) {
  const ring =
    tone === 'emerald'
      ? 'border-emerald-200 bg-emerald-50/40'
      : tone === 'amber'
        ? 'border-amber-200 bg-amber-50/40'
        : tone === 'rose'
          ? 'border-rose-200 bg-rose-50/50'
          : 'border-slate-200 bg-white';
  return (
    <div className={`rounded-xl border p-4 ${ring}`}>
      <div className="text-xs font-medium text-slate-600">{label}</div>
      <div className="mt-1 text-lg sm:text-xl font-semibold tabular-nums text-slate-900">{value}</div>
      <div className="mt-0.5 text-[11px] text-slate-500">{sub}</div>
    </div>
  );
}
