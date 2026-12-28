import { ShieldAlert, Terminal } from 'lucide-react';

export function App() {
  return (
    <div className="min-h-screen flex flex-col">
      <div className="bg-amber-950 text-amber-100 text-xs font-medium px-4 py-2 text-center tracking-wide">
        SYNTHETIC ON-PREM REFERENCE POC — Zero Live Bank, NCS, NIBSS, UPSL, PTSP, or Cardholder Data
      </div>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10">
        <header className="flex items-center gap-3 border-b border-slate-200 pb-6">
          <div className="rounded-lg bg-slate-900 p-2.5 text-white">
            <Terminal className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              POS Estate Monitor
            </h1>
            <p className="text-sm text-slate-600">
              M1 Foundation Ready · React 19 + Vite 6 + TypeScript · Java 25 + Spring Boot 4.1.4
            </p>
          </div>
        </header>

        <section className="mt-8 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-semibold text-slate-900">M1 Complete (Backend Foundation)</h2>
            <ul className="mt-3 space-y-1.5 text-sm text-slate-600">
              <li>• Isolated schemas (auth, estate, telemetry, journal, remote, audit)</li>
              <li>• Least-privilege app_runtime_role + append-only triggers</li>
              <li>• RS256 JWT + refresh rotation + branch-scope BOLA guard</li>
              <li>• Pre-persistence PAN/Track2/NIN PiiRedactor + dual HikariCP pools</li>
            </ul>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <ShieldAlert className="h-4 w-4 text-amber-600" />
              Next Milestones (M2–M4)
            </div>
            <ul className="mt-3 space-y-1.5 text-sm text-slate-600">
              <li>• M2: Live telemetry ingest, 70 m geofence hysteresis, FSM &amp; SSE</li>
              <li>• M3: Journals hot→archive, SHA-256 verify, mocked RemoteAgentPort (501)</li>
              <li>• M4: 4 responsive views (Overview, Detail, Journals, Compliance Export)</li>
            </ul>
          </div>
        </section>
      </main>
    </div>
  );
}
