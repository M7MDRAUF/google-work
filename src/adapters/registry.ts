import { ashbyAdapter } from './ashbyAdapter';
import { genericHtmlJsonLdAdapter } from './genericHtmlJsonLdAdapter';
import { greenhouseAdapter } from './greenhouseAdapter';
import { leverAdapter } from './leverAdapter';
import { smartRecruitersAdapter } from './smartRecruitersAdapter';
import type { SourceAdapter, SourceRecord } from './types';
import { workdayAdapter } from './workdayAdapter';

export function resolveAdapterForSource(source: SourceRecord): SourceAdapter {
  const host = source.normalized_host.toLowerCase();
  const family = source.source_family.toLowerCase();

  if (family === 'greenhouse_api' || host.includes('boards-api.greenhouse.io')) {
    return greenhouseAdapter;
  }
  if (family === 'lever_api' || host.includes('api.lever.co')) {
    return leverAdapter;
  }
  if (family === 'ashby_api' || host.includes('api.ashbyhq.com')) {
    return ashbyAdapter;
  }
  if (family === 'smartrecruiters_api' || host.includes('api.smartrecruiters.com')) {
    return smartRecruitersAdapter;
  }
  if (family === 'workday_tenant' || host.includes('myworkdayjobs.com') || host.includes('myworkdaysite.com')) {
    return workdayAdapter;
  }
  return genericHtmlJsonLdAdapter;
}
