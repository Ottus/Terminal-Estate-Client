import { useState, type FormEvent } from 'react';
import { Lock, ShieldCheck, Terminal, UserPlus } from 'lucide-react';
import { api, ApiError } from '../api/client';
import type { AuthSession } from '../api/types';

interface LoginPageProps {
  onAuthenticated: (session: AuthSession) => void;
}

const BRANCH_OPTIONS = [
  { code: 'LAG-IKEJA-01', region: 'SW', label: 'LAG-IKEJA-01 — Ikeja, Lagos (SW)' },
  { code: 'LAG-VI-02', region: 'SW', label: 'LAG-VI-02 — Victoria Island, Lagos (SW)' },
  { code: 'ABJ-WUSE-01', region: 'NC', label: 'ABJ-WUSE-01 — Wuse II, Abuja (NC)' },
  { code: 'PHC-GRA-01', region: 'SS', label: 'PHC-GRA-01 — GRA Phase 2, PH (SS)' },
];

export function LoginPage({ onAuthenticated }: LoginPageProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [branchCode, setBranchCode] = useState('LAG-IKEJA-01');
  const [regionCode, setRegionCode] = useState('SW');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      if (mode === 'register') {
        await api.register(email.trim(), password, branchCode, regionCode);
        setNotice(
          `Registered ${email.trim()} as BRANCH_OPS (${branchCode}). Sign in below to inspect your branch scope.`,
        );
        setMode('login');
      } else {
        const session = await api.login(email.trim(), password);
        onAuthenticated(session);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        const corr = err.correlationId ? ` (ref: ${err.correlationId})` : '';
        setError(`${err.title}: ${err.message}${corr}`);
      } else {
        setError('Unable to reach backend API. Verify the Spring Boot server is running on port 8080.');
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center px-4 py-10">
      <div className="grid gap-6 lg:grid-cols-5">
        <section className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-900 p-6 text-slate-100 lg:col-span-2">
          <div>
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
              <Terminal className="h-5 w-5 text-emerald-300" />
            </div>
            <h1 className="mt-4 text-xl font-semibold tracking-tight text-white">POS Estate Monitor</h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Air-gap-ready on-premises console for real-time terminal health, 70 m geofence compliance,
              and tamper-evident electronic journal archives.
            </p>
          </div>
          <div className="mt-6 space-y-2.5 border-t border-white/10 pt-5 text-xs text-slate-300">
            <div className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <span>
                In-memory <code className="text-emerald-200">RS256</code> access token only — never written
                to <code className="text-emerald-200">localStorage</code> or URL query strings.
              </span>
            </div>
            <div className="flex items-start gap-2">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
              <span>
                Self-registration is strictly pinned to <code className="text-amber-200">BRANCH_OPS</code>.
                Promote test users to <code className="text-amber-200">ADMIN</code> or{' '}
                <code className="text-amber-200">COMPLIANCE_AUDITOR</code> via SQL to demo Archive &amp; Export.
              </span>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-3">
          <div className="flex gap-2 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition ${
                mode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
                setNotice(null);
              }}
              className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition ${
                mode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Register (BRANCH_OPS)
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label htmlFor="auth-email" className="block text-xs font-medium text-slate-700">
                Operator Email
              </label>
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ops@synthetic-bank.local"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-xs font-medium text-slate-700">
                Password {mode === 'register' ? '(min 10 characters)' : ''}
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={mode === 'register' ? 10 : 1}
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"
              />
            </div>

            {mode === 'register' && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="auth-branch" className="block text-xs font-medium text-slate-700">
                    Assigned Branch
                  </label>
                  <select
                    id="auth-branch"
                    value={branchCode}
                    onChange={(e) => {
                      const next = e.target.value;
                      setBranchCode(next);
                      const matched = BRANCH_OPTIONS.find((b) => b.code === next);
                      if (matched) setRegionCode(matched.region);
                    }}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
                  >
                    {BRANCH_OPTIONS.map((b) => (
                      <option key={b.code} value={b.code}>
                        {b.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="auth-region" className="block text-xs font-medium text-slate-700">
                    Region Code
                  </label>
                  <input
                    id="auth-region"
                    type="text"
                    value={regionCode}
                    onChange={(e) => setRegionCode(e.target.value.toUpperCase())}
                    maxLength={32}
                    placeholder="SW"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
                  />
                </div>
              </div>
            )}

            {notice && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                {notice}
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {mode === 'register' ? <UserPlus className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
              {busy ? 'Working…' : mode === 'register' ? 'Create Synthetic Operator' : 'Sign In to Ops Console'}
            </button>
          </form>

          <p className="mt-4 text-[11px] leading-relaxed text-slate-500">
            Seeded demo branch <code className="text-slate-700">LAG-IKEJA-01</code> contains{' '}
            <code className="text-slate-700">SN-VER-0002</code> (<code>GEO_BREACH</code>) and{' '}
            <code className="text-slate-700">SN-PAX-0003-NEW</code> (<code>TID 20330003</code> swap history +
            <span className="font-medium text-slate-700"> ₦75k vs ₦72k</span> journal day on{' '}
            <code className="text-slate-700">2026-12-27</code>).
          </p>
        </section>
      </div>
    </div>
  );
}
