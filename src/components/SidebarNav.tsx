import { Briefcase, Clock, Database, MapPin, ShieldCheck } from 'lucide-react';
import type { ActiveTab, OverviewResponse } from '../types';

interface SidebarNavProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  overview: OverviewResponse | null;
}

export function SidebarNav({ activeTab, onSelectTab, overview }: SidebarNavProps) {
  const inScopeCount = overview
    ? overview.jobs.tier1 + overview.jobs.tier2 + overview.jobs.tier3 + overview.jobs.remoteEligible
    : 0;

  const navItems: {
    id: ActiveTab;
    label: string;
    count: string;
    icon: typeof Briefcase;
  }[] = [
    {
      id: 'jobs',
      label: 'Discovered Jobs',
      count: String(inScopeCount),
      icon: Briefcase,
    },
    {
      id: 'sources',
      label: 'Source Registry',
      count: overview ? String(overview.sources.total) : '0',
      icon: Database,
    },
    {
      id: 'corridor',
      label: 'Transit Corridor',
      count: overview ? `${overview.corridor.openStations} stn` : '39 stn',
      icon: MapPin,
    },
    {
      id: 'coverage',
      label: 'Titles & Matrix',
      count: overview ? String(overview.coverage.titleCount) : '82',
      icon: ShieldCheck,
    },
    {
      id: 'runs',
      label: 'Runs & Schedule',
      count: '4h PT',
      icon: Clock,
    },
  ];

  return (
    <aside className="w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-slate-200 bg-white flex flex-col justify-between">
      <div>
        <div className="px-5 py-4 border-b border-slate-200">
          <div className="text-xs font-semibold tracking-wide uppercase text-slate-500">
            Local Discovery Engine
          </div>
          <h1 className="mt-1 text-base font-semibold text-slate-900 tracking-tight">
            Puget Corridor
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 truncate">
            {overview?.candidate ?? "Mohammad Ra'uf Naser Al Batayneh"}
          </p>
        </div>

        <nav aria-label="Primary workspace navigation" className="p-2.5 flex lg:flex-col gap-1 overflow-x-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex items-center justify-between gap-2.5 px-3 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-slate-200' : 'text-slate-500'}`} />
                  <span>{item.label}</span>
                </span>
                <span
                  className={`text-xs font-mono tabular-nums ${
                    isActive ? 'text-slate-300' : 'text-slate-400'
                  }`}
                >
                  {item.count}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="hidden lg:block px-5 py-4 border-t border-slate-200 bg-slate-50/70 text-xs text-slate-600 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-slate-500">GTFS Feed</span>
          <span className="font-mono text-slate-800">{overview?.corridor.feedVersion ?? 'SC-Fall-2026.6'}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-500">Valid Sources</span>
          <span className="font-mono tabular-nums text-emerald-700 font-medium">
            {overview?.sources.valid ?? 0} / {overview?.sources.total ?? 0}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-500">Next Slot (PT)</span>
          <span className="font-mono tabular-nums text-slate-800">
            {overview?.nextScheduledSlotKey ? overview.nextScheduledSlotKey.slice(11, 16) : '--:--'}
          </span>
        </div>
      </div>
    </aside>
  );
}
