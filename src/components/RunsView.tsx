import { useEffect, useState } from 'react';
import { Play, ShieldAlert } from 'lucide-react';
import { formatLaDateTime, safeJsonParse, type OverviewResponse, type RunRecord } from '../types';

interface RunsViewProps {
  overview: OverviewResponse | null;
  refreshToken: number;
  onTriggerRun: (mode: 'live' | 'dry_run') => void;
  runningAction: string | null;
}

interface RunsPayload {
  runs: RunRecord[];
  latestSourceResults: Array<{
    id: number;
    source_id: string;
    company_name: string | null;
    source_family: string | null;
    status: string;
    http_status: number | null;
    duration_ms: number;
    jobs_found: number;
    jobs_matched_title: number;
    jobs_matched_geo: number;
    error_detail: string | null;
  }>;
  notifications: Array<{
    id: number;
    job_id: number;
    run_id: string;
    channel: string;
    payload_json: string;
    created_at_utc: string;
  }>;
  quarantine: Array<{
    id: number;
    run_id: string;
    source_id: string;
    raw_url: string | null;
    reason_code: string;
    error_detail: string;
    created_at_utc: string;
  }>;
}

export function RunsView({ overview, refreshToken, onTriggerRun, runningAction }: RunsViewProps) {
  const [data, setData] = useState<RunsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch('/api/runs')
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json() as Promise<RunsPayload>;
      })
      .then((payload) => {
        if (!cancelled) {
          setData(payload);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : String(err));
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [refreshToken]);

  if (loading) return <div className="p-6 text-xs text-slate-500">Loading discovery runs and schedule...</div>;
  if (error || !data) return <div className="p-6 text-xs text-red-600">Error: {error}</div>;

  return (
    <div className="space-y-5">
      <div className="border border-slate-200 rounded-md bg-white p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-sm font-semibold text-slate-900">
            4-Hour Schedule (America/Los_Angeles) & Execution Audit
          </h2>
          <p className="text-xs text-slate-600 font-mono tabular-nums">
            Fixed wall-clock slots: 00:00 · 04:00 · 08:00 · 12:00 · 16:00 · 20:00 PT | Next slot:{' '}
            {overview ? formatLaDateTime(overview.nextScheduledSlotUtc) : '--'}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={runningAction !== null}
            onClick={() => onTriggerRun('dry_run')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-slate-300 bg-white text-slate-800 text-xs font-medium hover:bg-slate-50 disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <span>{runningAction === 'dry_run' ? 'Running Dry Run...' : 'Execute Dry Run'}</span>
          </button>
          <button
            type="button"
            disabled={runningAction !== null}
            onClick={() => onTriggerRun('live')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5" />
            <span>{runningAction === 'live' ? 'Running Discovery...' : 'Execute Live Run'}</span>
          </button>
        </div>
      </div>

      <div className="border border-slate-200 rounded-md bg-white overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
          Run History ({data.runs.length})
        </div>
        {data.runs.length === 0 ? (
          <div className="p-6 text-xs text-slate-500">No runs recorded yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2 px-4 font-medium">Run ID</th>
                  <th className="py-2 px-3 font-medium">Trigger</th>
                  <th className="py-2 px-3 font-medium">Status</th>
                  <th className="py-2 px-3 font-medium">Started (PT)</th>
                  <th className="py-2 px-3 font-medium text-right">Sources OK / Fail</th>
                  <th className="py-2 px-3 font-medium text-right">Discovered</th>
                  <th className="py-2 px-3 font-medium text-right">New / Updated</th>
                  <th className="py-2 px-4 font-medium text-right">Notifs</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                {data.runs.map((r) => (
                  <tr key={r.run_id} className="hover:bg-slate-50/70">
                    <td className="py-2 px-4 text-slate-800">{r.run_id}</td>
                    <td className="py-2 px-3 text-slate-600">{r.trigger_type}</td>
                    <td
                      className={`py-2 px-3 font-medium ${
                        r.status === 'completed'
                          ? 'text-emerald-700'
                          : r.status === 'partial'
                            ? 'text-amber-700'
                            : 'text-red-600'
                      }`}
                    >
                      {r.status}
                    </td>
                    <td className="py-2 px-3 text-slate-600">{formatLaDateTime(r.started_at_utc)}</td>
                    <td className="py-2 px-3 text-right text-slate-800">
                      {r.sources_succeeded} / {r.sources_failed + r.sources_rate_limited}
                    </td>
                    <td className="py-2 px-3 text-right text-slate-800">{r.jobs_discovered}</td>
                    <td className="py-2 px-3 text-right text-slate-800">
                      +{r.jobs_new} / {r.jobs_updated}
                    </td>
                    <td className="py-2 px-4 text-right text-slate-800">{r.notifications_emitted}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {data.latestSourceResults.length > 0 && (
        <div className="border border-slate-200 rounded-md bg-white overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Latest Run Source Breakdown ({data.latestSourceResults.length})
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2 px-4 font-medium">Source</th>
                  <th className="py-2 px-3 font-medium">Status</th>
                  <th className="py-2 px-3 font-medium text-right">HTTP</th>
                  <th className="py-2 px-3 font-medium text-right">Duration</th>
                  <th className="py-2 px-3 font-medium text-right">Total / Title / In-Scope</th>
                  <th className="py-2 px-4 font-medium">Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {data.latestSourceResults.map((s) => (
                  <tr key={s.id}>
                    <td className="py-2 px-4 font-mono text-slate-800">
                      {s.source_id} · {s.company_name ?? ''}
                    </td>
                    <td className="py-2 px-3 font-mono text-slate-700">{s.status}</td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums">{s.http_status ?? '—'}</td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums">{s.duration_ms} ms</td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums">
                      {s.jobs_found} / {s.jobs_matched_title} / {s.jobs_matched_geo}
                    </td>
                    <td className="py-2 px-4 text-slate-500 truncate max-w-xs">{s.error_detail ?? 'OK'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="border border-slate-200 rounded-md bg-white overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Seen-Before-Notify Digest ({data.notifications.length})
          </div>
          {data.notifications.length === 0 ? (
            <div className="p-5 text-xs text-slate-500">No notifications emitted yet.</div>
          ) : (
            <ul className="divide-y divide-slate-200 text-xs max-h-72 overflow-y-auto">
              {data.notifications.map((n) => {
                const payload = safeJsonParse<{ title?: string; company?: string; geoTier?: string }>(
                  n.payload_json,
                  {},
                );
                return (
                  <li key={n.id} className="px-4 py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-medium text-slate-900 truncate">
                        {payload.title ?? `Job #${n.job_id}`}
                      </div>
                      <div className="text-slate-500">
                        {payload.company} · {payload.geoTier} · {n.channel}
                      </div>
                    </div>
                    <span className="font-mono text-slate-400 tabular-nums whitespace-nowrap">
                      {formatLaDateTime(n.created_at_utc)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="border border-slate-200 rounded-md bg-white overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500 flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 text-slate-400" />
            <span>Quarantine Records ({data.quarantine.length})</span>
          </div>
          {data.quarantine.length === 0 ? (
            <div className="p-5 text-xs text-slate-500">Zero malformed records quarantined.</div>
          ) : (
            <ul className="divide-y divide-slate-200 text-xs max-h-72 overflow-y-auto">
              {data.quarantine.map((q) => (
                <li key={q.id} className="px-4 py-2.5 space-y-0.5">
                  <div className="font-mono text-red-700">
                    {q.source_id} · {q.reason_code}
                  </div>
                  <div className="text-slate-600 truncate">{q.error_detail}</div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
