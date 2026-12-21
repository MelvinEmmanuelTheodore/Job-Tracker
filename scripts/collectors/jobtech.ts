import type { JobSourceConfig } from '../../src/types/index.ts';
import { fetchJsonWithRetry, sleep, type RawCollectedJob } from './http.ts';

interface JobTechResponse {
  hits?: Array<{
    id: string;
    headline: string;
    webpage_url: string;
    publication_date?: string;
    application_deadline?: string;
    employer?: { name?: string; url?: string | null };
    workplace_address?: {
      municipality?: string | null;
      city?: string | null;
      country?: string | null;
    };
    employment_type?: { label?: string | null };
    workplace_model?: string | null;
    description?: { text?: string | null };
    salary_description?: string | null;
  }>;
}

const QUERIES = [
  'automotive engineer',
  'mechanical engineer',
  'mechanical design engineer',
  'cad engineer',
  'manufacturing engineer',
  'project manager engineering',
];

export async function collectJobTechSweden(source: JobSourceConfig): Promise<RawCollectedJob[]> {
  const results: RawCollectedJob[] = [];
  const seenIds = new Set<string>();

  for (const q of QUERIES) {
    const url = `${source.endpoint}?q=${encodeURIComponent(q)}&limit=25`;
    try {
      const res = await fetchJsonWithRetry<JobTechResponse>(url, { timeoutMs: 12_000, retries: 1 });
      for (const h of res.hits ?? []) {
        if (!h.id || !h.headline || !h.webpage_url || seenIds.has(h.id)) continue;
        seenIds.add(h.id);
        const city = h.workplace_address?.city || h.workplace_address?.municipality || 'Not specified';
        results.push({
          externalId: `jtse_${h.id}`,
          title: h.headline.trim(),
          company: h.employer?.name?.trim() || 'Not specified',
          companyWebsite: h.employer?.url || source.website,
          url: h.webpage_url,
          locationRaw: `${city}, Sweden`,
          cityHint: city,
          countryHint: 'Sweden',
          workArrangementHint: h.workplace_model || undefined,
          employmentType: h.employment_type?.label || 'Not specified',
          description: h.description?.text || '',
          salaryRange: h.salary_description || undefined,
          postingDate: h.publication_date || null,
          closingDate: h.application_deadline || null,
          sourceName: source.name,
          sourceType: 'jobtech_se',
        });
      }
    } catch {
      // Keep results from other queries if one query times out
    }
    await sleep(250);
  }

  return results;
}

