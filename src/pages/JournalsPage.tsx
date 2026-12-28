import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, Archive, CheckCircle2, ShieldAlert, ShieldCheck } from 'lucide-react';
import { api, ApiError } from '../api/client';
import type { AuthSession, JournalVerifyResponse } from '../api/types';
import { DiscrepancyCard } from '../components/DiscrepancyCard';
import { StatusBadge } from '../components/StatusBadge';
import { formatNaira, formatTimestamp, shortDigest } from '../lib/format';

interface JournalsPageProps {
  session: AuthSession;
  initialAssignmentId: string;
  initialDate: string;
}

export function JournalsPage({ session, initialAssignmentId, initialDate }: JournalsPageProps) {
  const [assignmentId, setAssignmentId] = useState(initialAssignmentId);
  const [journalDate, setJournalDate] = useState(initialDate);
  const [archiveBusy, setArchiveBusy] = useState(false);
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [verifyResult, setVerifyResult] = useState<JournalVerifyResponse | null>(null);

  const canArchive = session.role === 'ADMIN' || session.role === 'COMPLIANCE_AUDITOR';

  const terminalsQuery = useQuery({
    queryKey: ['estate', 'terminals-for-journals', session.userId],
    queryFn: () =>
      api.listTerminals(session.accessToken, {
        includeHistorical: true,
        page: 0,
        size: 100,
      }),
  });

  const journalQuery = useQuery({
    queryKey: ['journals', 'view', session.userId, assignmentId, journalDate],
    queryFn: () => api.getTerminalJournals(session.accessToken, assignmentId, journalDate),
    enabled: Boolean(assignmentId && journalDate),
  });

  const missingQuery = useQuery({
    queryKey: ['journals', 'missing', session.userId],
    queryFn: () => api.listMissingJournals(session.accessToken),
  });

  async function handleArchive() {
    setActionError(null);
    setActionNotice(null);
    setArchiveBusy(true);
    try {
      const res = await api.archiveTerminalDay(session.accessToken, assignmentId, journalDate);
      setActionNotice(
        res.archived
          ? `Archived ${res.archivedEntries} entries into immutable archive manifest v${res.manifestVersion}.`
          : 'No unarchived hot entries remained for this date.',
      );
      setVerifyResult(null);
      await journalQuery.refetch();
    } catch (err) {
      setActionError(err instanceof ApiError ? `${err.title}: ${err.message}` : 'Archive request failed.');
    } finally {
      setArchiveBusy(false);
    }
  }

  async function handleVerify() {
    setActionError(null);
    setVerifyBusy(true);
    try {
      const res = await api.verifyArchivedDay(session.accessToken, assignmentId, journalDate);
      setVerifyResult(res);
    } catch (err) {
      setActionError(err instanceof ApiError ? `${err.title}: ${err.message}` : 'Integrity verify failed.');
    } finally {
      setVerifyBusy(false);
    }
  }

  const view = journalQuery.data;
  const terminalOptions = terminalsQuery.data?.items ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">Electronic Journals &amp; Archive</h1>
        <p className="mt-0.5 text-sm text-slate-600">
          Hot + archived entries reconciled per terminal day. Zero raw PAN/Track 2/PINs enter PostgreSQL (keyed{' '}
          <code className="text-slate-800">txHmacToken</code> correlation only).
        </p>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-end gap-3">
          <label className="min-w-[240px] flex-1 text-xs font-medium text-slate-600">
            Terminal Assignment
            <select
              value={assignmentId}
              onChange={(e) => {
                setAssignmentId(e.target.value);
                setVerifyResult(null);
                setActionNotice(null);
                setActionError(null);
              }}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900"
            >
              {terminalOptions.length === 0 && (
                <option value={assignmentId}>{assignmentId}</option>
              )}
              {terminalOptions.map((t) => (
                <option key={t.assignmentId} value={t.assignmentId}>
                  {t.serialNumber} (TID {t.tid} · {t.branchCode})
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-medium text-slate-600">
            Journal Date (UTC)
            <input
              type="date"
              value={journalDate}
              onChange={(e) => {
                setJournalDate(e.target.value);
                setVerifyResult(null);
                setActionNotice(null);
                setActionError(null);
              }}
              className="mt-1 block rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
            />
          </label>
          <div className="flex flex-wrap items-center gap-2">
            {canArchive && (
              <button
                type="button"
                disabled={archiveBusy}
                onClick={handleArchive}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60"
              >
                <Archive className="h-3.5 w-3.5" />
                {archiveBusy ? 'Archiving…' : 'Archive Day'}
              </button>
            )}
            <button
              type="button"
              disabled={verifyBusy}
              onClick={handleVerify}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              {verifyBusy ? 'Verifying…' : 'Verify SHA-256 Integrity'}
            </button>
          </div>
        </div>

        {!canArchive && (
          <p className="mt-2.5 text-[11px] text-slate-500">
            Read-only archive role ({session.role}): <strong>Archive Day</strong> requires{' '}
            <code className="text-slate-700">ADMIN</code> or <code className="text-slate-700">COMPLIANCE_AUDITOR</code>.
          </p>
        )}

        {actionNotice && (
          <div className="mt-3 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{actionNotice}</span>
          </div>
        )}

        {actionError && (
          <div role="alert" className="mt-3 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{actionError}</span>
          </div>
        )}

        {verifyResult && (
          <div
            role="status"
            className={`mt-3 rounded-lg border p-3 text-xs ${
              verifyResult.tampered
                ? 'border-rose-300 bg-rose-50 text-rose-900'
                : verifyResult.verified
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-amber-200 bg-amber-50 text-amber-900'
            }`}
          >
            <div className="flex items-center gap-2 font-semibold">
              {verifyResult.tampered ? (
                <ShieldAlert className="h-4 w-4 text-rose-700" />
              ) : (
                <ShieldCheck className="h-4 w-4 text-emerald-700" />
              )}
              <span>
                {verifyResult.tampered
                  ? 'TAMPER / MISMATCH DETECTED'
                  : verifyResult.verified
                    ? 'SHA-256 Chain Verified'
                    : 'Not Yet Archived'}
                {' · '}
                {verifyResult.manifestCount} manifest(s)
              </span>
            </div>
            <p className="mt-1">{verifyResult.detail}</p>
            <p className="mt-2 border-t border-current/15 pt-2 text-[11px] opacity-90">
              <strong>Trust Boundary:</strong> {verifyResult.trustBoundaryNote}
            </p>
          </div>
        )}
      </section>

      {journalQuery.isError && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800">
          {journalQuery.error instanceof ApiError
            ? `${journalQuery.error.title}: ${journalQuery.error.message}`
            : 'Unable to load journal view for selected terminal/date.'}
        </div>
      )}

      {journalQuery.isLoading ? (
        <div className="py-10 text-center text-sm text-slate-500">Loading electronic journal…</div>
      ) : view ? (
        <>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <span className="font-semibold text-slate-900">{view.serialNumber}</span>
            <span className="font-mono">TID {view.tid}</span>
            <span>· {view.branchCode}</span>
            <span>· {view.journalDate}</span>
            <StatusBadge value={view.dayStatus} />
          </div>

          <DiscrepancyCard
            attempted={view.attemptedTotal}
            approved={view.approvedTotal}
            unsuccessful={view.unsuccessfulTotal}
            discrepancy={view.discrepancyAmount}
          />

          <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="text-sm font-semibold text-slate-900">Journal Entries ({view.entries.length})</h2>
            {view.entries.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">No entries recorded for this terminal on {view.journalDate}.</p>
            ) : (
              <>
                <div className="mt-3 hidden overflow-x-auto md:block">
                  <table className="w-full text-left text-xs">
                    <thead className="border-y border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wide text-slate-600">
                      <tr>
                        <th className="px-3 py-2 font-medium">Event Time</th>
                        <th className="px-3 py-2 font-medium">Source ID / RRN</th>
                        <th className="px-3 py-2 font-medium">Amount</th>
                        <th className="px-3 py-2 font-medium">Status</th>
                        <th className="px-3 py-2 font-medium">Masked Card / Token</th>
                        <th className="px-3 py-2 font-medium">Redacted Summary</th>
                        <th className="px-3 py-2 font-medium">Tier</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {view.entries.map((entry) => (
                        <tr key={entry.id}>
                          <td className="px-3 py-2 whitespace-nowrap text-slate-600">
                            {formatTimestamp(entry.eventTime)}
                          </td>
                          <td className="px-3 py-2">
                            <div className="font-mono text-slate-900">{entry.sourceEntryId}</div>
                            <div className="font-mono text-[11px] text-slate-500">RRN {entry.rrn ?? '—'}</div>
                          </td>
                          <td className="px-3 py-2 font-mono font-medium tabular-nums text-slate-900">
                            {formatNaira(entry.amount)}
                          </td>
                          <td className="px-3 py-2">
                            <StatusBadge value={entry.status} />
                          </td>
                          <td className="px-3 py-2 font-mono text-[11px] text-slate-700">
                            <div>{entry.maskedCard ?? '—'}</div>
                            <div className="text-slate-400">{shortDigest(entry.txHmacToken)}</div>
                          </td>
                          <td className="max-w-xs px-3 py-2 text-slate-700">{entry.redactedSummary}</td>
                          <td className="px-3 py-2">
                            <div className="flex flex-wrap gap-1">
                              <StatusBadge value={entry.storageTier} />
                              {entry.lateArrival && (
                                <span className="inline-flex items-center rounded-md border border-purple-200 bg-purple-50 px-1.5 py-0.5 text-[10px] font-semibold text-purple-800">
                                  LATE
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="mt-3 space-y-2.5 md:hidden">
                  {view.entries.map((entry) => (
                    <div key={entry.id} className="rounded-lg border border-slate-200 p-3 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-mono font-semibold text-slate-900">{formatNaira(entry.amount)}</span>
                        <div className="flex gap-1">
                          <StatusBadge value={entry.status} />
                          <StatusBadge value={entry.storageTier} />
                        </div>
                      </div>
                      <div className="mt-1 font-mono text-[11px] text-slate-500">
                        {entry.sourceEntryId} · {entry.maskedCard ?? '—'} · {shortDigest(entry.txHmacToken)}
                      </div>
                      <div className="mt-1 text-slate-700">{entry.redactedSummary}</div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="text-sm font-semibold text-slate-900">
              Archive Manifests ({view.archiveManifests.length})
            </h2>
            {view.archiveManifests.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500">
                No immutable archive manifest exists yet for this date. Run <strong>Archive Day</strong> as{' '}
                <code className="text-slate-700">ADMIN</code> or <code className="text-slate-700">COMPLIANCE_AUDITOR</code>{' '}
                to seal entries into <code className="text-slate-700">journals_archive</code>.
              </p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-y border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wide text-slate-600">
                    <tr>
                      <th className="px-3 py-2 font-medium">Version</th>
                      <th className="px-3 py-2 font-medium">Entries</th>
                      <th className="px-3 py-2 font-medium">Approved</th>
                      <th className="px-3 py-2 font-medium">Unsuccessful</th>
                      <th className="px-3 py-2 font-medium">Prev Digest</th>
                      <th className="px-3 py-2 font-medium">SHA-256 Digest</th>
                      <th className="px-3 py-2 font-medium">Archived At</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {view.archiveManifests.map((m) => (
                      <tr key={m.id}>
                        <td className="px-3 py-2 font-semibold text-slate-900">v{m.manifestVersion}</td>
                        <td className="px-3 py-2 tabular-nums text-slate-700">{m.entryCount}</td>
                        <td className="px-3 py-2 font-mono tabular-nums text-emerald-700">
                          {formatNaira(m.approvedTotal)}
                        </td>
                        <td className="px-3 py-2 font-mono tabular-nums text-amber-700">
                          {formatNaira(m.unsuccessfulTotal)}
                        </td>
                        <td className="px-3 py-2 font-mono text-[11px] text-slate-500">
                          {shortDigest(m.prevDigest)}
                        </td>
                        <td className="px-3 py-2 font-mono text-[11px] text-slate-900">
                          {shortDigest(m.sha256Digest)}
                        </td>
                        <td className="px-3 py-2 whitespace-nowrap text-slate-500">
                          {formatTimestamp(m.archivedAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      ) : null}

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="text-sm font-semibold text-slate-900">Missing / Incomplete Journal Days</h2>
        {missingQuery.isLoading ? (
          <p className="mt-2 text-xs text-slate-500">Checking expected terminal days…</p>
        ) : (missingQuery.data?.length ?? 0) === 0 ? (
          <p className="mt-2 text-xs text-slate-500">No missing journal days in your scope.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-y border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wide text-slate-600">
                <tr>
                  <th className="px-3 py-2 font-medium">Date</th>
                  <th className="px-3 py-2 font-medium">Assignment</th>
                  <th className="px-3 py-2 font-medium">Branch / PTSP</th>
                  <th className="px-3 py-2 font-medium">Status</th>
                  <th className="px-3 py-2 font-medium">Declared / Ingested</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {missingQuery.data?.map((r) => (
                  <tr
                    key={`${r.assignmentId}-${r.journalDate}`}
                    onClick={() => {
                      setAssignmentId(r.assignmentId);
                      setJournalDate(r.journalDate);
                      setVerifyResult(null);
                    }}
                    className="cursor-pointer hover:bg-slate-50"
                  >
                    <td className="px-3 py-2 font-mono text-slate-900">{r.journalDate}</td>
                    <td className="px-3 py-2 font-mono text-[11px] text-slate-600">{r.assignmentId}</td>
                    <td className="px-3 py-2 text-slate-700">
                      {r.branchCode} ({r.regionCode}) · {r.ptspCode}
                    </td>
                    <td className="px-3 py-2">
                      <StatusBadge value={r.status} />
                    </td>
                    <td className="px-3 py-2 tabular-nums text-slate-700">
                      {r.declaredCount ?? '—'} / {r.ingestedCount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
