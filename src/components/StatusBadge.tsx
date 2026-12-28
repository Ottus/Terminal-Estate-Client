const TONE_MAP: Record<string, string> = {
  ACTIVE: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  COMPLIANT: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  DUAL_UP: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  APPROVED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  COMPLETE: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  ARCHIVE: 'bg-slate-100 text-slate-700 border-slate-300',
  ARCHIVED: 'bg-slate-100 text-slate-700 border-slate-300',
  HOT: 'bg-sky-50 text-sky-800 border-sky-200',
  PENDING_BREACH: 'bg-amber-50 text-amber-800 border-amber-200',
  LOW_ACCURACY: 'bg-amber-50 text-amber-800 border-amber-200',
  NIBSS_DEGRADED: 'bg-amber-50 text-amber-800 border-amber-200',
  UPSL_DEGRADED: 'bg-amber-50 text-amber-800 border-amber-200',
  OFFLINE: 'bg-amber-50 text-amber-800 border-amber-200',
  PARTIAL: 'bg-amber-50 text-amber-800 border-amber-200',
  GEO_BREACH: 'bg-rose-50 text-rose-800 border-rose-200',
  BOTH_DOWN: 'bg-rose-50 text-rose-800 border-rose-200',
  MISSING: 'bg-rose-50 text-rose-800 border-rose-200',
  DECLINED: 'bg-rose-50 text-rose-800 border-rose-200',
  TIMEOUT: 'bg-rose-50 text-rose-800 border-rose-200',
  REVERSED: 'bg-purple-50 text-purple-800 border-purple-200',
  DORMANT: 'bg-slate-100 text-slate-700 border-slate-200',
  GHOST: 'bg-slate-200 text-slate-800 border-slate-300',
  DECOMMISSIONED: 'bg-slate-100 text-slate-500 border-slate-200',
};

export function StatusBadge({ value }: { value: string }) {
  const classes = TONE_MAP[value] ?? 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${classes}`}>
      {value.replace(/_/g, ' ')}
    </span>
  );
}
