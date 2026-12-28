import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { BookOpen, FileDown, LayoutDashboard, LogOut, Radio, Terminal } from 'lucide-react';
import { api } from './api/client';
import type { AuthSession } from './api/types';
import { useTelemetryStream } from './api/useTelemetryStream';
import { SyntheticBanner } from './components/SyntheticBanner';
import { CompliancePage } from './pages/CompliancePage';
import { JournalsPage } from './pages/JournalsPage';
import { LoginPage } from './pages/LoginPage';
import { OverviewPage } from './pages/OverviewPage';
import { TerminalDetailPage } from './pages/TerminalDetailPage';

type View =
  | { name: 'overview' }
  | { name: 'detail'; assignmentId: string }
  | { name: 'journals'; assignmentId: string; date: string }
  | { name: 'compliance' };

const DEFAULT_JOURNAL_ASSIGNMENT = '33333333-3333-4333-8333-333333333004';
const DEFAULT_JOURNAL_DATE = '2026-12-27';

export function App() {
  const queryClient = useQueryClient();
  // Kept strictly in React state (never localStorage or URL query parameters).
  const [session, setSession] = useState<AuthSession | null>(null);
  const [view, setView] = useState<View>({ name: 'overview' });
  const streamStatus = useTelemetryStream(session?.accessToken ?? null);

  async function handleSignOut() {
    const token = session?.accessToken;
    setSession(null);
    setView({ name: 'overview' });
    queryClient.clear();
    if (token) {
      try {
        await api.logoutAll(token);
      } catch {
        // Local session and query cache are already cleared.
      }
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <SyntheticBanner />

      {!session ? (
        <LoginPage
          onAuthenticated={(nextSession) => {
            queryClient.clear();
            setSession(nextSession);
            setView({ name: 'overview' });
          }}
        />
      ) : (
        <>
          <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
            <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white">
                  <Terminal className="h-4 w-4" />
                </div>
                <div className="leading-tight">
                  <div className="text-sm font-semibold text-slate-900">POS Estate Monitor</div>
                  <div className="text-[11px] text-slate-500">
                    {session.role}
                    {session.branchCode ? ` · ${session.branchCode}` : ''}
                    {session.regionCode ? ` (${session.regionCode})` : ''}
                  </div>
                </div>
              </div>

              <nav className="flex flex-wrap items-center gap-1" aria-label="Primary">
                <NavButton
                  active={view.name === 'overview' || view.name === 'detail'}
                  onClick={() => setView({ name: 'overview' })}
                  icon={<LayoutDashboard className="h-3.5 w-3.5" />}
                  label="Overview"
                />
                <NavButton
                  active={view.name === 'journals'}
                  onClick={() =>
                    setView({
                      name: 'journals',
                      assignmentId:
                        view.name === 'detail' ? view.assignmentId : DEFAULT_JOURNAL_ASSIGNMENT,
                      date: DEFAULT_JOURNAL_DATE,
                    })
                  }
                  icon={<BookOpen className="h-3.5 w-3.5" />}
                  label="Journals"
                />
                <NavButton
                  active={view.name === 'compliance'}
                  onClick={() => setView({ name: 'compliance' })}
                  icon={<FileDown className="h-3.5 w-3.5" />}
                  label="Compliance"
                />
              </nav>

              <div className="flex items-center gap-2">
                <span
                  className="hidden items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-600 sm:inline-flex"
                  title="Header-authenticated SSE telemetry stream"
                >
                  <Radio
                    className={`h-3 w-3 ${
                      streamStatus === 'connected'
                        ? 'text-emerald-600'
                        : streamStatus === 'reconnecting'
                          ? 'text-amber-500'
                          : 'text-slate-400'
                    }`}
                  />
                  {streamStatus}
                </span>
                <span className="hidden text-xs text-slate-500 lg:inline">{session.email}</span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </div>
            </div>
          </header>

          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">
            {view.name === 'overview' && (
              <OverviewPage
                session={session}
                streamStatus={streamStatus}
                onSelectTerminal={(assignmentId) => setView({ name: 'detail', assignmentId })}
              />
            )}
            {view.name === 'detail' && (
              <TerminalDetailPage
                session={session}
                assignmentId={view.assignmentId}
                onBack={() => setView({ name: 'overview' })}
                onOpenJournals={(assignmentId, date) =>
                  setView({ name: 'journals', assignmentId, date })
                }
              />
            )}
            {view.name === 'journals' && (
              <JournalsPage
                key={`${view.assignmentId}-${view.date}`}
                session={session}
                initialAssignmentId={view.assignmentId}
                initialDate={view.date}
              />
            )}
            {view.name === 'compliance' && <CompliancePage session={session} />}
          </main>

          <footer className="border-t border-slate-200 bg-white px-4 py-3 text-center text-[11px] text-slate-500">
            On-Premises Synthetic PoC · Zero External CDNs / Fonts / Map Tiles · Not Certified Legal CBN Compliance
          </footer>
        </>
      )}
    </div>
  );
}

function NavButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
        active
          ? 'bg-slate-900 text-white'
          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
      }`}
    >
      {icon}
      {label}
    </button>
  );
}
