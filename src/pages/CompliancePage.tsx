import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, FileJson, FileSpreadsheet, ShieldAlert } from 'lucide-react';
import { api, ApiError } from '../api/client';
import type { AuthSession } from '../api/types';

interface CompliancePageProps {
  session: AuthSession;
}

const EXPORTS = [
  {
    type: 'GEO_BREACH',
    title: '70 m Geofence Breaches',
    desc: 'Terminals currently in GEO_BREACH beyond the CBN circular PSS/DIR/PUB/CIR/001/003 limit.',
  },
  {
    type: 'PTSA_DEGRADED',
    title: 'PTSA Switch Degradations',
    desc: 'Terminals reporting NIBSS_DEGRADED, UPSL_DEGRADED, or BOTH_DOWN for PSSD 24 h escalation review.',
  },
  {
    type: 'MISSING_JOURNALS',
    title: 'Missing / Incomplete Journal Days',
    desc: 'Expected terminal days stuck in MISSING, PARTIAL, or PENDING past cutoff.',
  },
  {
    type: 'ARCHIVE_MANIFESTS',
    title: 'Archive Manifest Chain',
    desc: 'SHA-256 chain headers (version, prevDigest, counts, totals) across archived days.',
  },
];

export function CompliancePage({ session }: CompliancePageProps) {
  const [fromDate, setFromDate] = useState('2026-12-01');
  const [toDate, setToDate] = useState('2026-12-31');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const allowed = session.role !== 'BRANCH_OPS';

  async function handleExport(type: string, format: 'csv' | 'json') {
    const key = `${type}-${format}`;
    setBusyKey(key);
    setError(null);
    setSuccess(null);
    try {
      const needsDates = type === 'MISSING_JOURNALS' || type === 'ARCHIVE_MANIFESTS';
      const { filename, blob } = await api.downloadComplianceExport(
        session.accessToken,
        type,
        format,
        needsDates && fromDate ? fromDate : undefined,
        needsDates && toDate ? toDate : undefined,
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setSuccess(`Downloaded ${filename} via Bearer-authenticated fetch (X-Content-Type-Options: nosniff).`);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(`${err.title} (HTTP ${err.status}): ${err.message}`);
      } else {
        setError('Export download failed.');
      }
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">Compliance Exports</h1>
        <p className="mt-0.5 text-sm text-slate-600">
          Downloads use header-authenticated <code className="text-slate-800">fetch</code> blobs — zero JWTs in URLs.
          CSV cells are formula-neutralized server-side against spreadsheet injection.
        </p>
      </div>

      {!allowed && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Your current role is <strong>BRANCH_OPS</strong>. The backend intentionally returns{' '}
            <strong>HTTP 403</strong> for bulk exports; you can still click a button below to verify the RBAC
            enforcement directly, or promote your synthetic account to <code className="font-mono">COMPLIANCE_AUDITOR</code>{' '}
            / <code className="font-mono">REGIONAL_OPS</code> / <code className="font-mono">ADMIN</code>.
          </span>
        </div>
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-end gap-4">
          <label className="text-xs font-medium text-slate-600">
            From Date (Journal / Manifest exports)
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="mt-1 block rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
            />
          </label>
          <label className="text-xs font-medium text-slate-600">
            To Date
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="mt-1 block rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
            />
          </label>
        </div>
      </section>

      {success && (
        <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {EXPORTS.map((exp) => (
          <article
            key={exp.type}
            className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-900">{exp.title}</h2>
                <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-600">
                  {exp.type}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{exp.desc}</p>
            </div>
            <div className="mt-4 flex items-center gap-2">
              <button
                type="button"
                disabled={busyKey !== null}
                onClick={() => handleExport(exp.type, 'csv')}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60"
              >
                {busyKey === `${exp.type}-csv` ? (
                  <Download className="h-3.5 w-3.5 animate-pulse" />
                ) : (
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                )}
                Export CSV
              </button>
              <button
                type="button"
                disabled={busyKey !== null}
                onClick={() => handleExport(exp.type, 'json')}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
              >
                <FileJson className="h-3.5 w-3.5" />
                Export JSON
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
