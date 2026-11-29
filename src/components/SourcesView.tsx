import { useEffect, useState } from 'react';
import { RefreshCw, Search } from 'lucide-react';
import { formatLaDateTime, type SourceRecord } from '../types';

interface SourcesViewProps {
  refreshToken: number;
  onValidateBatch: () => void;
  runningAction: string | null;
}

export function SourcesView({ refreshToken, onValidateBatch, runningAction }: SourcesViewProps) {
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [familyFilter, setFamilyFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sources, setSources] = useState<SourceRecord[]>([]);
  const [counts, setCounts] = useState<Array<{ status: string; count: number }>>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({
      status: statusFilter,
      family: familyFilter,
      q: searchQuery,
    });
    fetch(`/api/sources?${params.toString()}`)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json() as Promise<{ sources: SourceRecord[]; counts: Array<{ status: string; count: number }> }>;
      })
      .then((data) => {
        if (!cancelled) {
          setSources(data.sources);
          setCounts(data.counts);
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
  }, [statusFilter, familyFilter, searchQuery, refreshToken]);

  const statusColor = (status: string): string => {
    switch (status) {
      case 'valid':
        return 'text-emerald-700';
      case 'rate_limited':
      case 'requires_rendering':
      case 'ambiguous':
        return 'text-amber-700';
      case 'invalid':
      case 'blocked':
        return 'text-red-600';
      default:
        return 'text-slate-600';
    }
  };

  return (
    <div className="space-y-5">
      <div className="border border-slate-200 rounded-md bg-white p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Attachment & Concrete ATS Source Registry</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            366 deduplicated entries from attachment_0a099647.txt plus 16 concrete public ATS boards. Wildcard entries stay pattern-only.
          </p>
        </div>
        <button
          type="button"
          onClick={onValidateBatch}
          disabled={runningAction !== null}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-slate-300 bg-white text-slate-800 text-xs font-medium hover:bg-slate-50 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${runningAction === 'validate' ? 'animate-spin' : ''}`} />
          <span>{runningAction === 'validate' ? 'Validating Batch...' : 'Validate Pending Batch (15)'}</span>
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setStatusFilter('all')}
          className={`px-2.5 py-1 rounded border text-xs font-medium cursor-pointer ${
            statusFilter === 'all'
              ? 'border-slate-900 bg-slate-900 text-white'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          All <span className="font-mono tabular-nums">{counts.reduce((acc, c) => acc + c.count, 0)}</span>
        </button>
        {counts.map((c) => (
          <button
            key={c.status}
            type="button"
            onClick={() => setStatusFilter(c.status)}
            className={`px-2.5 py-1 rounded border text-xs font-medium cursor-pointer ${
              statusFilter === c.status
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {c.status} <span className="font-mono tabular-nums">{c.count}</span>
          </button>
        ))}
      </div>

      <div className="border border-slate-200 rounded-md bg-white overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <label htmlFor="source-search-input" className="sr-only">
              Search source registry
            </label>
            <input
              id="source-search-input"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ID, domain, company..."
              className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded bg-white text-slate-900 placeholder:text-slate-400 w-64 focus:outline-none focus:border-slate-400"
            />
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="family-select" className="text-xs text-slate-500">
              Family:
            </label>
            <select
              id="family-select"
              value={familyFilter}
              onChange={(e) => setFamilyFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs border border-slate-200 rounded bg-white text-slate-700"
            >
              <option value="all">All families</option>
              <option value="greenhouse">greenhouse</option>
              <option value="ashby">ashby</option>
              <option value="lever">lever</option>
              <option value="smartrecruiters">smartrecruiters</option>
              <option value="employer_career_host">employer_career_host</option>
              <option value="ats_tenant_host">ats_tenant_host</option>
              <option value="ats_platform_root_or_api">ats_platform_root_or_api</option>
              <option value="wildcard_ats_pattern">wildcard_ats_pattern</option>
            </select>
          </div>
        </div>

        {loading && <div className="p-6 text-xs text-slate-500">Loading source registry...</div>}
        {error && <div className="p-6 text-xs text-red-600">Error: {error}</div>}
        {!loading && !error && sources.length === 0 && (
          <div className="p-8 text-center text-xs text-slate-500">
            No sources match the active filters.
          </div>
        )}
        {!loading && !error && sources.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="py-2.5 px-4 font-medium">ID</th>
                  <th className="py-2.5 px-3 font-medium">Company / Host</th>
                  <th className="py-2.5 px-3 font-medium">Family & Mode</th>
                  <th className="py-2.5 px-3 font-medium">Status</th>
                  <th className="py-2.5 px-3 font-medium text-right">HTTP</th>
                  <th className="py-2.5 px-3 font-medium">Validation Detail & Remediation</th>
                  <th className="py-2.5 px-4 font-medium">Last Validated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {sources.map((src) => (
                  <tr key={src.id} className="hover:bg-slate-50/70">
                    <td className="py-2 px-4 font-mono text-slate-700 whitespace-nowrap">{src.id}</td>
                    <td className="py-2 px-3 max-w-xs">
                      <div className="font-medium text-slate-900 truncate">{src.company_name}</div>
                      <div className="font-mono text-slate-500 truncate">{src.raw_entry}</div>
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      <div className="text-slate-700 font-mono">{src.source_family}</div>
                      <div className="text-slate-400 font-mono">{src.request_mode}</div>
                    </td>
                    <td className={`py-2 px-3 font-mono font-medium whitespace-nowrap ${statusColor(src.status)}`}>
                      {src.status}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {src.last_http_status ?? '—'}
                    </td>
                    <td className="py-2 px-3 max-w-sm">
                      <div className="text-slate-700 truncate" title={src.validation_reason}>
                        {src.validation_reason}
                      </div>
                      {src.remediation_path && (
                        <div className="text-slate-400 truncate" title={src.remediation_path}>
                          {src.remediation_path}
                        </div>
                      )}
                    </td>
                    <td className="py-2 px-4 font-mono tabular-nums text-slate-500 whitespace-nowrap">
                      {src.last_validated_at_utc ? formatLaDateTime(src.last_validated_at_utc) : 'Pending'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
