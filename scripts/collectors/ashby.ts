import type { JobSourceConfig } from '../../src/types/index.ts';
import { fetchJsonWithRetry, type RawCollectedJob } from './http.ts';

interface AshbyResponse {
  jobs?: Array<{
    id: string;
    title: string;
    location?: string;
    employmentType?: string;
    isRemote?: boolean;
    publishedAt?: string;
    jobUrl: string;
    descriptionPlain?: string;
    descriptionHtml?: string;
  }>;
}

export async function collectAshby(source: JobSourceConfig): Promise<RawCollectedJob[]> {
  const data = await fetchJsonWithRetry<AshbyResponse>(source.endpoint);
  const jobs = data.jobs ?? [];
  return jobs
    .filter((j) => j.title && j.jobUrl)
    .map((j) => ({
      externalId: `ash_${source.token ?? source.id}_${j.id}`,
      title: j.title.trim(),
      company: source.company ?? source.name,
      companyWebsite: source.website,
      url: j.jobUrl,
      locationRaw: j.location ?? 'Not specified',
      workArrangementHint: j.isRemote ? 'Remote' : undefined,
      employmentType: j.employmentType,
      description: j.descriptionPlain || j.descriptionHtml || '',
      postingDate: j.publishedAt ?? null,
      sourceName: source.name,
      sourceType: 'ashby',
    }));
}

