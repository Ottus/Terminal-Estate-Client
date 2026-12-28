import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, ChevronLeft, ChevronRight, Radio, RefreshCw, ServerCrash } from 'lucide-react';
import { api, ApiError } from '../api/client';
import type { AuthSession } from '../api/types';
import type { StreamStatus } from '../api/useTelemetryStream';
import { StatusBadge } from '../components/StatusBadge';
import { formatMeters, formatTimestamp } from '../lib/format';

interface OverviewPageProps {
  session: AuthSession;
  streamStatus: StreamStatus;
  onSelectTerminal: (assignmentId: string) => void;
}

const PAGE_SIZE = 10;

export function OverviewPage({ session, streamStatus, onSelectTerminal }: OverviewPageProps) {
  const [connectivityState, setConnectivityState] = useState('');
  const [geoComplianceState, setGeoComplianceState] = useState('');
  const [ptsaHealth, setPtsaHealth] = useState('');
  const [ptspCode, setPtspCode] = useState('');
  const [includeHistorical, setIncludeHistorical] = useState(false);
  const [page, setPage] = useState(0);

  const overviewQuery = useQuery({
    queryKey: ['estate', 'overview', session.userId],
    queryFn: () => api.getOverview(session.accessToken),
    refetchInterval: 30_000,
  });

  const terminalsQuery = useQuery({
    queryKey: [
      'estate',
      'terminals',
      session.userId,
      connectivityState,
      geoComplianceState,
      ptsaHealth,
      ptspCode,
      includeHistorical,
      page,
    ],
    queryFn: () =>
      api.listTerminals(session.accessToken, {
        connectivityState: connectivityState || undefined,
        geoComplianceState: geoComplianceState || undefined,
        ptsaHealth: ptsaHealth || undefined,
        ptspCode: ptspCode || undefined,
        includeHistorical,
        page,
        size: PAGE_SIZE,
      }),
    refetchInterval: 30_000,
  });

  const ov = overviewQuery.data;
  const rows = terminalsQuery.data?.items ?? [];
  const totalItems = terminalsQuery.data?.totalItems ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));

  function resetPageAnd(setter: (v: string) => void) {
    return (value: string) => {
      setter(value);
      setPage(0);
    };
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Estate Overview</h1>
          <p className="mt-0.5 text-sm text-slate-600">
            Scoped to{' '}
            <span className="font-medium text-slate-900">
              {session.role === 'ADMIN' || session.role === 'COMPLIANCE_AUDITOR'
                ? 'All Branches (Enterprise Scope)'
                : session.role === 'REGIONAL_OPS'
                  ? `Region ${session.regionCode ?? '—'}`
                  : `Branch ${session.branchCode ?? '—'}`}
            </span>{' '}
            · Live health refreshes via header-auth SSE with 30 s polling fallback.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
              streamStatus === 'connected'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : streamStatus === 'reconnecting'
                  ? 'border-amber-200 bg-amber-50 text-amber-800'
                  : 'border-slate-200 bg-slate-100 text-slate-600'
            }`}
          >
            <Radio className="h-3.5 w-3.5" />
            SSE {streamStatus}
          </span>
          <button
            type="button"
            onClick={() => {
              void overviewQuery.refetch();
              void terminalsQuery.refetch();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${terminalsQuery.isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {overviewQuery.isError && (
        <ErrorBanner err={overviewQuery.error} fallback="Could not load estate KPI counts." />
      )}

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <KpiCard label="Active Assignments" value={ov?.totalActiveAssignments} sub="Current estate" />
        <KpiCard label="Online (Active)" value={ov?.activeCount} sub="Recent pings" tone="emerald" />
        <KpiCard
          label="70 m Geo Breach"
          value={ov?.geoBreachCount}
          sub={`${ov?.pendingBreachCount ?? 0} pending · ${ov?.lowAccuracyCount ?? 0} low acc`}
          tone={(ov?.geoBreachCount ?? 0) > 0 ? 'rose' : 'slate'}
        />
        <KpiCard
          label="PTSA Degraded"
          value={(ov?.nibssDegradedCount ?? 0) + (ov?.upslDegradedCount ?? 0) + (ov?.bothDownCount ?? 0)}
          sub={`NIBSS ${ov?.nibssDegradedCount ?? 0} · UPSL ${ov?.upslDegradedCount ?? 0}`}
          tone={
            (ov?.nibssDegradedCount ?? 0) + (ov?.upslDegradedCount ?? 0) + (ov?.bothDownCount ?? 0) > 0
              ? 'amber'
              : 'slate'
          }
        />
        <KpiCard
          label="Offline"
          value={ov?.offlineCount}
          sub="Missed heartbeat"
          tone={(ov?.offlineCount ?? 0) > 0 ? 'amber' : 'slate'}
        />
        <KpiCard
          label="Dormant / Ghost"
          value={(ov?.dormantCount ?? 0) + (ov?.ghostCount ?? 0)}
          sub={`${ov?.dormantCount ?? 0} dorm · ${ov?.ghostCount ?? 0} ghost`}
        />
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <FilterSelect
            label="Connectivity"
            value={connectivityState}
            onChange={resetPageAnd(setConnectivityState)}
            options={['ACTIVE', 'OFFLINE', 'DORMANT', 'GHOST', 'DECOMMISSIONED']}
          />
          <FilterSelect
            label="70 m Geofence"
            value={geoComplianceState}
            onChange={resetPageAnd(setGeoComplianceState)}
            options={['COMPLIANT', 'PENDING_BREACH', 'GEO_BREACH', 'LOW_ACCURACY']}
          />
          <FilterSelect
            label="PTSA Health"
            value={ptsaHealth}
            onChange={resetPageAnd(setPtsaHealth)}
            options={['DUAL_UP', 'NIBSS_DEGRADED', 'UPSL_DEGRADED', 'BOTH_DOWN']}
          />
          <FilterSelect
            label="PTSP"
            value={ptspCode}
            onChange={resetPageAnd(setPtspCode)}
            options={['PTSP-ALPHA', 'PTSP-BETA']}
          />
          <label className="flex cursor-pointer items-center gap-2 self-end rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={includeHistorical}
              onChange={(e) => {
                setIncludeHistorical(e.target.checked);
                setPage(0);
              }}
              className="h-3.5 w-3.5 rounded border-slate-300"
            />
            Include swapped / historical
          </label>
        </div>

        {terminalsQuery.isError && (
          <div className="mt-4">
            <ErrorBanner err={terminalsQuery.error} fallback="Could not load terminal list." />
          </div>
        )}

        {terminalsQuery.isLoading ? (
          <div className="py-12 text-center text-sm text-slate-500">Loading terminals…</div>
        ) : rows.length === 0 ? (
          <div className="py-12 text-center">
            <ServerCrash className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-2 text-sm text-slate-600">No terminals match the active filters in your scope.</p>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="mt-4 hidden overflow-x-auto md:block">
              <table className="w-full text-left text-xs">
                <thead className="border-y border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wide text-slate-600">
                  <tr>
                    <th className="px-3 py-2.5 font-medium">Serial / TID</th>
                    <th className="px-3 py-2.5 font-medium">Merchant / Branch</th>
                    <th className="px-3 py-2.5 font-medium">OEM / PTSP</th>
                    <th className="px-3 py-2.5 font-medium">Connectivity</th>
                    <th className="px-3 py-2.5 font-medium">70 m Geofence</th>
                    <th className="px-3 py-2.5 font-medium">PTSA</th>
                    <th className="px-3 py-2.5 font-medium">Offset</th>
                    <th className="px-3 py-2.5 font-medium">Last Ping</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((t) => (
                    <tr
                      key={t.assignmentId}
                      onClick={() => onSelectTerminal(t.assignmentId)}
                      className="cursor-pointer transition hover:bg-slate-50"
                    >
                      <td className="px-3 py-2.5">
                        <div className="font-semibold text-slate-900">{t.serialNumber}</div>
                        <div className="font-mono text-[11px] text-slate-500">TID {t.tid}</div>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="text-slate-900">{t.merchantName}</div>
                        <div className="text-[11px] text-slate-500">
                          {t.branchCode} ({t.regionCode})
                        </div>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="text-slate-800">
                          {t.oem} {t.model}
                        </div>
                        <div className="text-[11px] text-slate-500">{t.ptspCode}</div>
                      </td>
                      <td className="px-3 py-2.5">
                        <StatusBadge value={t.connectivityState} />
                      </td>
                      <td className="px-3 py-2.5">
                        <StatusBadge value={t.geoComplianceState} />
                      </td>
                      <td className="px-3 py-2.5">
                        <StatusBadge value={t.ptsaHealth} />
                      </td>
                      <td className="px-3 py-2.5 font-mono tabular-nums text-slate-700">
                        {formatMeters(t.lastDistanceMeters)}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap text-slate-500">
                        {formatTimestamp(t.lastEventTime)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="mt-4 space-y-3 md:hidden">
              {rows.map((t) => (
                <button
                  key={t.assignmentId}
                  type="button"
                  onClick={() => onSelectTerminal(t.assignmentId)}
                  className="w-full rounded-xl border border-slate-200 bg-white p-3.5 text-left transition hover:border-slate-300"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold text-slate-900">{t.serialNumber}</div>
                      <div className="font-mono text-[11px] text-slate-500">
                        TID {t.tid} · {t.branchCode}
                      </div>
                    </div>
                    <span className="font-mono text-xs font-medium text-slate-700">
                      {formatMeters(t.lastDistanceMeters)}
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-slate-600">{t.merchantName}</div>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    <StatusBadge value={t.connectivityState} />
                    <StatusBadge value={t.geoComplianceState} />
                    <StatusBadge value={t.ptsaHealth} />
                  </div>
                </button>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
              <span>
                Showing {rows.length} of {totalItems} assignments (page {page + 1} / {totalPages})
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Prev
                </button>
                <button
                  type="button"
                  disabled={page + 1 >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 hover:bg-slate-50 disabled:opacity-40"
                >
                  Next <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}

function KpiCard({
  label,
  value,
  sub,
  tone = 'slate',
}: {
  label: string;
  value: number | undefined;
  sub: string;
  tone?: 'slate' | 'emerald' | 'amber' | 'rose';
}) {
  const border =
    tone === 'rose'
      ? 'border-rose-200 bg-rose-50/40'
      : tone === 'amber'
        ? 'border-amber-200 bg-amber-50/40'
        : tone === 'emerald'
          ? 'border-emerald-200 bg-emerald-50/40'
          : 'border-slate-200 bg-white';
  return (
    <div className={`rounded-xl border p-3.5 ${border}`}>
      <div className="text-[11px] font-medium text-slate-600">{label}</div>
      <div className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">{value ?? '—'}</div>
      <div className="mt-0.5 text-[11px] text-slate-500">{sub}</div>
    </div>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
}) {
  return (
    <label className="block text-xs font-medium text-slate-600">
      {label}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 outline-none focus:border-slate-900"
      >
        <option value="">All</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o.replace(/_/g, ' ')}
          </option>
        ))}
      </select>
    </label>
  );
}

function ErrorBanner({ err, fallback }: { err: unknown; fallback: string }) {
  const msg = err instanceof ApiError ? `${err.title}: ${err.message}` : fallback;
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{msg}</span>
    </div>
  );
}
