import { useEffect, useState } from 'react';
import { ExternalLink, Search } from 'lucide-react';
import {
  formatGeoTierLabel,
  formatLaDateTime,
  formatWorkplaceLabel,
  type JobRow,
  type OverviewResponse,
} from '../types';

interface JobsViewProps {
  overview: OverviewResponse | null;
  refreshToken: number;
  onSelectJob: (id: number) => void;
  onTriggerRun: (mode: 'live' | 'dry_run') => void;
  runningAction: string | null;
}

export function JobsView({
  overview,
  refreshToken,
  onSelectJob,
  onTriggerRun,
  runningAction,
}: JobsViewProps) {
  const [tierFilter, setTierFilter] = useState<string>('in_scope');
  const [workplaceFilter, setWorkplaceFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [newOnly, setNewOnly] = useState<boolean>(false);
  const [jobs, setJobs] = useState<JobRow[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({
      tier: tierFilter,
      workplace: workplaceFilter,
      q: searchQuery,
      newOnly: String(newOnly),
    });
    fetch(`/api/jobs?${params.toString()}`)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json() as Promise<{ jobs: JobRow[] }>;
      })
      .then((data) => {
        if (!cancelled) {
          setJobs(data.jobs);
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
  }, [tierFilter, workplaceFilter, searchQuery, newOnly, refreshToken]);

  const tierTabs = [
    {
      id: 'in_scope',
      label: 'All In-Scope',
      count: overview
        ? overview.jobs.tier1 + overview.jobs.tier2 + overview.jobs.tier3 + overview.jobs.remoteEligible
        : 0,
    },
    { id: 'tier_1', label: 'Tier 1 Corridor', count: overview?.jobs.tier1 ?? 0 },
    { id: 'tier_2', label: 'Tier 2 Adjacent', count: overview?.jobs.tier2 ?? 0 },
    { id: 'tier_3', label: 'Tier 3 Extended', count: overview?.jobs.tier3 ?? 0 },
    { id: 'remote_eligible', label: 'Remote Eligible', count: overview?.jobs.remoteEligible ?? 0 },
    { id: 'outside_scope', label: 'Outside Scope', count: overview?.jobs.outsideScope ?? 0 },
  ];

  const statSummary = [
    {
      label: 'In-Scope Jobs',
      value: overview
        ? overview.jobs.tier1 + overview.jobs.tier2 + overview.jobs.tier3 + overview.jobs.remoteEligible
        : 0,
      detail: `${overview?.jobs.tier1 ?? 0} Tier 1 · ${overview?.jobs.tier2 ?? 0} Tier 2 · ${overview?.jobs.remoteEligible ?? 0} Remote`,
    },
    {
      label: 'Active Valid Sources',
      value: overview?.sources.valid ?? 0,
      detail: `${overview?.sources.rateLimited ?? 0} rate-limited · ${overview?.sources.pendingValidation ?? 0} pending`,
    },
    {
      label: 'Link Stations (Open)',
      value: overview?.corridor.openStations ?? 39,
      detail: overview?.corridor.feedVersion ?? 'SC-Fall-2026.6',
    },
    {
      label: 'Last Run Status',
      value: overview?.lastRun ? overview.lastRun.status.toUpperCase() : 'NONE',
      detail: overview?.lastRun
        ? `${overview.lastRun.jobs_new} new · ${overview.lastRun.jobs_updated} updated`
        : 'No discovery runs recorded yet',
    },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 rounded-md bg-white divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        {statSummary.map((stat) => (
          <div key={stat.label} className="px-4 py-3.5">
            <div className="text-xs font-medium text-slate-500">{stat.label}</div>
            <div className="mt-1 text-xl font-semibold text-slate-900 font-mono tabular-nums">
              {stat.value}
            </div>
            <div className="mt-0.5 text-xs text-slate-500 tabular-nums">{stat.detail}</div>
          </div>
        ))}
      </div>

      <div className="border border-slate-200 rounded-md bg-white overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Geographic tier filter">
            {tierTabs.map((tab) => {
              const active = tierFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTierFilter(tab.id)}
                  className={`px-2.5 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {tab.label} <span className="font-mono tabular-nums opacity-75">{tab.count}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <label htmlFor="job-search-input" className="sr-only">
                Filter discovered jobs
              </label>
              <input
                id="job-search-input"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title, company, station..."
                className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded bg-white text-slate-900 placeholder:text-slate-400 w-56 focus:outline-none focus:border-slate-400"
              />
            </div>

            <label htmlFor="workplace-select" className="sr-only">
              Workplace filter
            </label>
            <select
              id="workplace-select"
              value={workplaceFilter}
              onChange={(e) => setWorkplaceFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs border border-slate-200 rounded bg-white text-slate-700 focus:outline-none focus:border-slate-400"
            >
              <option value="all">All workplaces</option>
              <option value="onsite">On-site</option>
              <option value="hybrid">Hybrid</option>
              <option value="remote_us">Remote (US)</option>
              <option value="remote_wa_only">Remote (WA)</option>
              <option value="unknown">Unspecified</option>
            </select>

            <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={newOnly}
                onChange={(e) => setNewOnly(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>New in latest run</span>
            </label>
          </div>
        </div>

        {loading && (
          <div className="p-6 text-xs text-slate-500">Loading verified job postings...</div>
        )}

        {error && (
          <div className="p-6 text-xs text-red-600">Failed to query jobs: {error}</div>
        )}

        {!loading && !error && jobs.length === 0 && (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm font-medium text-slate-900">
              No discovered jobs match the selected filters yet.
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Run a live discovery sweep or dry run against the configured Seattle/Eastside Link corridor ATS boards to populate verified postings.
            </p>
            <div>
              <button
                type="button"
                disabled={runningAction !== null}
                onClick={() => onTriggerRun('live')}
                className="px-3.5 py-2 rounded bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
              >
                {runningAction === 'live' ? 'Running Discovery...' : 'Run Discovery Now'}
              </button>
            </div>
          </div>
        )}

        {!loading && !error && jobs.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse table-fixed">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="py-2.5 px-4 font-medium w-[30%]">Role & Company</th>
                  <th className="py-2.5 px-3 font-medium w-[17%]">Scope Tier</th>
                  <th className="py-2.5 px-3 font-medium w-[23%]">Location & Nearest Station</th>
                  <th className="py-2.5 px-2 font-medium text-right w-[7%]">Miles</th>
                  <th className="py-2.5 px-3 font-medium w-[14%]">Posted / Seen (PT)</th>
                  <th className="py-2.5 px-3 font-medium text-right w-[9%]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {jobs.map((job) => {
                  const tierColor =
                    job.geo_tier === 'tier_1'
                      ? 'text-emerald-700'
                      : job.geo_tier === 'tier_2'
                        ? 'text-blue-700'
                        : job.geo_tier === 'remote_eligible'
                          ? 'text-slate-700'
                          : 'text-amber-700';

                  return (
                    <tr key={job.id} className="hover:bg-slate-50/80">
                      <td className="py-2.5 px-4">
                        <button
                          type="button"
                          onClick={() => onSelectJob(job.id)}
                          className="text-left font-medium text-slate-900 hover:text-blue-700 cursor-pointer block truncate w-full"
                        >
                          {job.title_raw}
                        </button>
                        <div className="mt-0.5 text-slate-500 truncate">
                          {job.company_name} · {formatWorkplaceLabel(job.workplace_type)} · {job.source_id}
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className={`font-medium truncate ${tierColor}`}>{formatGeoTierLabel(job.geo_tier)}</div>
                        <div className="text-slate-400 font-mono">{job.status}</div>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="text-slate-800 truncate" title={job.location_raw ?? undefined}>
                          {job.location_raw ?? 'Unspecified location'}
                        </div>
                        <div className="text-slate-500 truncate">
                          {job.nearest_station_name
                            ? `Near ${job.nearest_station_name}`
                            : job.geo_matched_rule}
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {job.straight_line_miles != null ? `${job.straight_line_miles.toFixed(1)}` : '—'}
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-slate-600">
                        <div className="truncate">{job.posted_at_utc ? formatLaDateTime(job.posted_at_utc) : 'Not published'}</div>
                        <div className="text-slate-400 truncate">Seen {formatLaDateTime(job.first_seen_at_utc)}</div>
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            aria-label={`Inspect ${job.title_raw} at ${job.company_name}`}
                            onClick={() => onSelectJob(job.id)}
                            className="px-2 py-1 border border-slate-200 rounded text-slate-700 hover:bg-slate-100 cursor-pointer"
                          >
                            Inspect
                          </button>
                          <a
                            href={job.application_url || job.canonical_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Apply for ${job.title_raw} at ${job.company_name}`}
                            className="p-1 text-slate-500 hover:text-slate-900"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
