import type { JobSourceConfig } from '../../src/types/index.ts';
import { fetchJsonWithRetry, sleep, type RawCollectedJob } from './http.ts';

interface ArbeitnowResponse {
  data?: Array<{
    slug: string;
    company_name: string;
    title: string;
    description: string;
    remote?: boolean;
    url: string;
    tags?: string[];
    job_types?: string[];
    location?: string;
    created_at?: number;
    visa_sponsorship?: boolean;
  }>;
  links?: { next?: string | null };
}

const MAX_PAGES = 8; // Polite expansion from 3 -> 8 pages for broader EU coverage

export async function collectArbeitnow(source: JobSourceConfig): Promise<RawCollectedJob[]> {
  const results: RawCollectedJob[] = [];
  for (let pageNum = 1; pageNum <= MAX_PAGES; pageNum++) {
    const url = `${source.endpoint}?page=${pageNum}`;
    const res = await fetchJsonWithRetry<ArbeitnowResponse>(url, { timeoutMs: 15_000, retries: 2 });
    const items = res.data ?? [];
    if (items.length === 0) break;

    for (const item of items) {
      results.push({
        externalId: `an_${item.slug}`,
        title: item.title.trim(),
        company: item.company_name.trim(),
        companyWebsite: source.website,
        url: item.url,
        locationRaw: item.location ? item.location.trim() : 'Not specified',
        workArrangementHint: item.remote ? 'Remote' : 'On-site',
        employmentType: item.job_types?.join(', ') || 'Not specified',
        description: item.description ?? '',
        postingDate: item.created_at ? new Date(item.created_at * 1000).toISOString() : null,
        visaSponsorshipFlag: item.visa_sponsorship === true ? true : undefined,
        sourceName: source.name,
        sourceType: 'arbeitnow',
      });
    }
    if (!res.links?.next) break;
    await sleep(350);
  }
  return results;
}
