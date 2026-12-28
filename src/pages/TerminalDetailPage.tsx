import { useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, ArrowLeft, BookOpen, History, ShieldAlert, Wrench } from 'lucide-react';
import { api, ApiError } from '../api/client';
import type { AuthSession } from '../api/types';
import { GeofenceRadarSvg } from '../components/GeofenceRadarSvg';
import { StatusBadge } from '../components/StatusBadge';
import { formatMeters, formatTimestamp } from '../lib/format';

interface TerminalDetailPageProps {
  session: AuthSession;
  assignmentId: string;
  onBack: () => void;
  onOpenJournals: (assignmentId: string, defaultDate: string) => void;
}

const REMOTE_ACTIONS = ['PING', 'PULL_DIAGNOSTICS', 'REBOOT', 'KEY_ROTATE_REQUEST'];

export function TerminalDetailPage({
  session,
  assignmentId,
  onBack,
  onOpenJournals,
}: TerminalDetailPageProps) {
  const [action, setAction] = useState('PING');
  const [reason, setReason] = useState('Scheduled diagnostic check (synthetic PoC)');
  const [remoteBusy, setRemoteBusy] = useState(false);
  const [remoteResponse, setRemoteResponse] = useState<{ status: number; message: string } | null>(null);

  const detailQuery = useQuery({
    queryKey: ['estate', 'detail', session.userId, assignmentId],
    queryFn: () => api.getTerminalDetail(session.accessToken, assignmentId),
    refetchInterval: 30_000,
  });

  async function handleRemoteAction(event: FormEvent) {
    event.preventDefault();
    setRemoteBusy(true);
    setRemoteResponse(null);
    try {
      await api.requestRemoteAction(session.accessToken, assignmentId, action, reason.trim());
      setRemoteResponse({ status: 200, message: 'Action accepted.' });
    } catch (err) {
      if (err instanceof ApiError) {
        setRemoteResponse({ status: err.status, message: `${err.title}: ${err.message}` });
      } else {
        setRemoteResponse({ status: 0, message: 'Network error calling remote command endpoint.' });
      }
    } finally {
      setRemoteBusy(false);
    }
  }

  if (detailQuery.isLoading) {
    return <div className="py-12 text-center text-sm text-slate-500">Loading terminal detail…</div>;
  }

  if (detailQuery.isError || !detailQuery.data) {
    const msg =
      detailQuery.error instanceof ApiError
        ? `${detailQuery.error.title}: ${detailQuery.error.message}`
        : 'Unable to load terminal detail.';
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Overview
        </button>
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {msg}
        </div>
      </div>
    );
  }

  const d = detailQuery.data;
  const journalDefaultDate = '2026-12-27';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Overview
          </button>
          <h1 className="mt-2 text-xl font-semibold tracking-tight text-slate-900">
            {d.serialNumber}{' '}
            <span className="font-mono text-base font-normal text-slate-500">· TID {d.tid}</span>
          </h1>
          <p className="mt-0.5 text-sm text-slate-600">
            {d.merchantName} · {d.addressLine} ({d.branchCode}, {d.regionCode})
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenJournals(d.assignmentId, journalDefaultDate)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800"
        >
          <BookOpen className="h-4 w-4" />
          Open Journals
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        <StatusBadge value={d.connectivityState} />
        <StatusBadge value={d.geoComplianceState} />
        <StatusBadge value={d.ptsaHealth} />
        <span className="inline-flex items-center rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700">
          {d.oem} {d.model} · {d.ptspCode}
        </span>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Offline SVG Geofence Radar + Hysteresis */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-slate-900">70 m Geofence Radar (Offline SVG)</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Visualizes CBN circular <code className="text-slate-700">PSS/DIR/PUB/CIR/001/003</code> 70 m limit
            and 55 m hysteresis clear band — zero external map tiles.
          </p>
          <div className="mt-4">
            <GeofenceRadarSvg
              registeredLat={d.registeredLat}
              registeredLon={d.registeredLon}
              lastLat={d.lastLat}
              lastLon={d.lastLon}
              distanceMeters={d.lastDistanceMeters}
              geoState={d.geoComplianceState}
            />
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-xs">
            <div>
              <dt className="text-slate-500">Merchant Anchor</dt>
              <dd className="mt-0.5 font-mono text-slate-900">
                {d.registeredLat.toFixed(6)}, {d.registeredLon.toFixed(6)}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Latest Ping</dt>
              <dd className="mt-0.5 font-mono text-slate-900">
                {d.lastLat !== null && d.lastLon !== null
                  ? `${d.lastLat.toFixed(6)}, ${d.lastLon.toFixed(6)}`
                  : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">GPS Accuracy</dt>
              <dd className="mt-0.5 font-mono text-slate-900">{formatMeters(d.lastGpsAccuracyMeters)}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Last Event Time</dt>
              <dd className="mt-0.5 text-slate-900">{formatTimestamp(d.lastEventTime)}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Consecutive Outside</dt>
              <dd className="mt-0.5 font-semibold text-rose-700">{d.consecutiveOutsideCount}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Consecutive Inside</dt>
              <dd className="mt-0.5 font-semibold text-emerald-700">{d.consecutiveInsideCount}</dd>
            </div>
          </dl>
        </section>

        {/* Orthogonal PTSA cards + Remote Action (501) */}
        <div className="space-y-5">
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-semibold text-slate-900">Dual PTSA Health (Orthogonal)</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Decoupled from connectivity: a terminal can be <code className="text-slate-700">ACTIVE</code> while
              one switch degrades. Under the Dec 11, 2025 directive, dual-PTSA outages require 24 h PSSD escalation.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <PtsaCard name="NIBSS NCS" up={d.nibssUp} />
              <PtsaCard name="UPSL" up={d.upslUp} />
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2">
              <Wrench className="h-4 w-4 text-amber-600" />
              <h2 className="text-sm font-semibold text-slate-900">Remote Action (Mocked Port)</h2>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Logs an immutable <code className="text-slate-700">PENDING_OEM_SDK</code> audit row and intentionally
              returns <span className="font-semibold text-slate-700">HTTP 501</span> until OEM/PTSP signed SDKs,
              RKI keys, and maker-checker approval are integrated.
            </p>
            <form onSubmit={handleRemoteAction} className="mt-3 space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-xs font-medium text-slate-700">
                  Requested Action
                  <select
                    value={action}
                    onChange={(e) => setAction(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  >
                    {REMOTE_ACTIONS.map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Audit Reason
                  <input
                    type="text"
                    maxLength={255}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
                  />
                </label>
              </div>
              <button
                type="submit"
                disabled={remoteBusy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-900 hover:bg-amber-100 disabled:opacity-60"
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                {remoteBusy ? 'Auditing…' : 'Dispatch Mocked Command (Expect 501)'}
              </button>
            </form>

            {remoteResponse && (
              <div
                role="status"
                className={`mt-3 flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${
                  remoteResponse.status === 501
                    ? 'border-amber-200 bg-amber-50 text-amber-900'
                    : 'border-rose-200 bg-rose-50 text-rose-800'
                }`}
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  <strong>HTTP {remoteResponse.status || 'ERR'}:</strong> {remoteResponse.message}
                </span>
              </div>
            )}
          </section>
        </div>
      </div>

      {/* TID Assignment & Swap History */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-slate-700" />
          <h2 className="text-sm font-semibold text-slate-900">TID Assignment &amp; Hardware Swap History</h2>
        </div>
        <p className="mt-0.5 text-xs text-slate-500">
          Enforced by PostgreSQL <code className="text-slate-700">btree_gist</code> exclusion constraints — swapped
          hardware inherits <code className="text-slate-700">TID {d.tid}</code> without merging historical telemetry
          or journals.
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-y border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-3 py-2 font-medium">Serial Number</th>
                <th className="px-3 py-2 font-medium">OEM / Model</th>
                <th className="px-3 py-2 font-medium">TID</th>
                <th className="px-3 py-2 font-medium">Valid From</th>
                <th className="px-3 py-2 font-medium">Valid To</th>
                <th className="px-3 py-2 font-medium">Window</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {d.tidHistory.map((h) => (
                <tr key={h.assignmentId} className={h.assignmentId === d.assignmentId ? 'bg-slate-50/70' : ''}>
                  <td className="px-3 py-2 font-medium text-slate-900">{h.serialNumber}</td>
                  <td className="px-3 py-2 text-slate-600">
                    {h.oem} {h.model}
                  </td>
                  <td className="px-3 py-2 font-mono text-slate-700">{h.tid}</td>
                  <td className="px-3 py-2 text-slate-600">{formatTimestamp(h.validFrom)}</td>
                  <td className="px-3 py-2 text-slate-600">{h.validTo ? formatTimestamp(h.validTo) : 'Open (Active)'}</td>
                  <td className="px-3 py-2">
                    <StatusBadge value={h.validTo ? 'DECOMMISSIONED' : 'ACTIVE'} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function PtsaCard({ name, up }: { name: string; up: boolean }) {
  return (
    <div
      className={`rounded-lg border p-3 ${
        up ? 'border-emerald-200 bg-emerald-50/50' : 'border-rose-200 bg-rose-50/50'
      }`}
    >
      <div className="text-xs font-medium text-slate-700">{name}</div>
      <div className={`mt-1 text-sm font-semibold ${up ? 'text-emerald-800' : 'text-rose-800'}`}>
        {up ? 'UP (Reachable)' : 'DEGRADED / DOWN'}
      </div>
    </div>
  );
}
