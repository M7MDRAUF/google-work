import { useCallback, useEffect, useState } from 'react';
import { Play, RefreshCw } from 'lucide-react';
import { CorridorView } from './components/CorridorView';
import { CoverageView } from './components/CoverageView';
import { JobDetailDrawer } from './components/JobDetailDrawer';
import { JobsView } from './components/JobsView';
import { RunsView } from './components/RunsView';
import { SidebarNav } from './components/SidebarNav';
import { SourcesView } from './components/SourcesView';
import type { ActiveTab, OverviewResponse } from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('jobs');
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [selectedJobId, setSelectedJobId] = useState<number | null>(null);
  const [refreshToken, setRefreshToken] = useState<number>(0);
  const [runningAction, setRunningAction] = useState<string | null>(null);
  const [actionBanner, setActionBanner] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  const loadOverview = useCallback(() => {
    fetch('/api/overview')
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json() as Promise<OverviewResponse>;
      })
      .then((data) => setOverview(data))
      .catch((err) => {
        setActionBanner({
          kind: 'error',
          text: `Failed to load workspace overview: ${err instanceof Error ? err.message : String(err)}`,
        });
      });
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview, refreshToken]);

  const handleTriggerRun = async (mode: 'live' | 'dry_run') => {
    setRunningAction(mode);
    setActionBanner(null);
    try {
      const res = await fetch('/api/runs/trigger', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode }),
      });
      const payload = (await res.json()) as {
        summary?: {
          runId: string;
          sourcesSucceeded: number;
          jobsDiscovered: number;
          jobsNew: number;
          jobsUpdated: number;
        };
        error?: string;
      };
      if (!res.ok) {
        throw new Error(payload.error || `HTTP ${res.status}`);
      }
      const s = payload.summary!;
      setActionBanner({
        kind: 'ok',
        text: `${mode === 'dry_run' ? 'Dry run' : 'Discovery run'} ${s.runId} finished: ${s.sourcesSucceeded} sources succeeded, ${s.jobsDiscovered} matched postings (${s.jobsNew} new, ${s.jobsUpdated} updated).`,
      });
      setRefreshToken((n) => n + 1);
    } catch (err) {
      setActionBanner({
        kind: 'error',
        text: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setRunningAction(null);
    }
  };

  const handleValidateBatch = async () => {
    setRunningAction('validate');
    setActionBanner(null);
    try {
      const res = await fetch('/api/sources/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ limit: 15, onlyPending: true }),
      });
      const payload = (await res.json()) as { validatedCount?: number; error?: string };
      if (!res.ok) throw new Error(payload.error || `HTTP ${res.status}`);
      setActionBanner({
        kind: 'ok',
        text: `Validated ${payload.validatedCount ?? 0} pending source entries against live HTTP endpoints.`,
      });
      setRefreshToken((n) => n + 1);
    } catch (err) {
      setActionBanner({
        kind: 'error',
        text: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setRunningAction(null);
    }
  };

  const handleSyncGtfs = async () => {
    setRunningAction('gtfs');
    setActionBanner(null);
    try {
      const res = await fetch('/api/corridor/sync-gtfs', { method: 'POST' });
      const payload = (await res.json()) as {
        report?: { feedVersion: string; stationsUpserted: number; changesDetected: number };
        error?: string;
      };
      if (!res.ok) throw new Error(payload.error || `HTTP ${res.status}`);
      const r = payload.report!;
      setActionBanner({
        kind: 'ok',
        text: `Synced official Sound Transit GTFS (${r.feedVersion}): ${r.stationsUpserted} Link stations verified, ${r.changesDetected} changes detected.`,
      });
      setRefreshToken((n) => n + 1);
    } catch (err) {
      setActionBanner({
        kind: 'error',
        text: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setRunningAction(null);
    }
  };

  const tabTitles: Record<ActiveTab, string> = {
    jobs: 'Discovered Jobs',
    sources: 'Source Registry',
    corridor: 'Sound Transit Corridor',
    coverage: 'Titles & Coverage Matrix',
    runs: 'Runs & 4h Schedule',
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      <SidebarNav activeTab={activeTab} onSelectTab={setActiveTab} overview={overview} />

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-white border-b border-slate-200 px-6 py-3 flex items-center justify-between gap-4">
          <div className="text-xs text-slate-500 truncate">
            <span>Puget Corridor</span>
            <span className="mx-1.5 text-slate-300">/</span>
            <span className="font-medium text-slate-900">{tabTitles[activeTab]}</span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setRefreshToken((n) => n + 1)}
              disabled={runningAction !== null}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-slate-200 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => handleTriggerRun('live')}
              disabled={runningAction !== null}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{runningAction === 'live' ? 'Running...' : 'Run Discovery'}</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 max-w-7xl w-full mx-auto space-y-5">
          {actionBanner && (
            <div
              role="status"
              className={`px-4 py-2.5 rounded border text-xs flex items-center justify-between gap-3 ${
                actionBanner.kind === 'ok'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-red-200 bg-red-50 text-red-900'
              }`}
            >
              <span>{actionBanner.text}</span>
              <button
                type="button"
                onClick={() => setActionBanner(null)}
                className="text-xs underline cursor-pointer shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {activeTab === 'jobs' && (
            <JobsView
              overview={overview}
              refreshToken={refreshToken}
              onSelectJob={(id) => setSelectedJobId(id)}
              onTriggerRun={handleTriggerRun}
              runningAction={runningAction}
            />
          )}

          {activeTab === 'sources' && (
            <SourcesView
              refreshToken={refreshToken}
              onValidateBatch={handleValidateBatch}
              runningAction={runningAction}
            />
          )}

          {activeTab === 'corridor' && (
            <CorridorView
              refreshToken={refreshToken}
              onSyncGtfs={handleSyncGtfs}
              runningAction={runningAction}
            />
          )}

          {activeTab === 'coverage' && <CoverageView refreshToken={refreshToken} />}

          {activeTab === 'runs' && (
            <RunsView
              overview={overview}
              refreshToken={refreshToken}
              onTriggerRun={handleTriggerRun}
              runningAction={runningAction}
            />
          )}
        </main>
      </div>

      <JobDetailDrawer jobId={selectedJobId} onClose={() => setSelectedJobId(null)} />
    </div>
  );
}
