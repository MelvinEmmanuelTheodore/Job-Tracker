import type { JobSourceConfig } from '../../src/types/index.ts';
import { fetchJsonWithRetry, type RawCollectedJob } from './http.ts';

interface GreenhouseResponse {
  jobs?: Array<{
    id: number;
    title: string;
    absolute_url: string;
    location?: { name?: string };
    updated_at?: string;
    content?: string;
  }>;
}

export async function collectGreenhouse(source: JobSourceConfig): Promise<RawCollectedJob[]> {
  const data = await fetchJsonWithRetry<GreenhouseResponse>(source.endpoint);
  const jobs = data.jobs ?? [];
  return jobs
    .filter((j) => j.title && j.absolute_url)
    .map((j) => ({
      externalId: `gh_${source.token ?? source.id}_${j.id}`,
      title: j.title.trim(),
      company: source.company ?? source.name,
      companyWebsite: source.website,
      url: j.absolute_url,
      locationRaw: j.location?.name ?? 'Not specified',
      description: j.content ?? '',
      postingDate: j.updated_at ?? null,
      sourceName: source.name,
      sourceType: 'greenhouse',
    }));
}

