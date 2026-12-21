import type { JobSourceConfig } from '../../src/types/index.ts';
import { fetchJsonWithRetry, sleep, type RawCollectedJob } from './http.ts';

interface MCFResponse {
  results?: Array<{
    uuid: string;
    title: string;
    description?: string;
    minimumYearsExperience?: number | null;
    postedCompany?: { name?: string };
    address?: {
      districts?: Array<{ location?: string; region?: string }>;
    };
    employmentTypes?: Array<{ employmentType?: string }>;
    metadata?: {
      newPostingDate?: string;
      originalPostingDate?: string;
      expiryDate?: string;
      jobDetailsUrl?: string;
      isHideSalary?: boolean;
    };
    salary?: {
      minimum?: number;
      maximum?: number;
      type?: { salaryType?: string };
    };
    otherRequirements?: string | null;
  }>;
}

const QUERIES = [
  'automotive engineer',
  'mechanical engineer',
  'mechanical design engineer',
  'cad engineer',
  'manufacturing engineer',
  'technical project manager',
];

export async function collectMyCareersFuture(
  source: JobSourceConfig
): Promise<RawCollectedJob[]> {
  const results: RawCollectedJob[] = [];
  const seenIds = new Set<string>();

  for (const q of QUERIES) {
    const url = `${source.endpoint}?search=${encodeURIComponent(q)}&limit=25&page=0`;
    try {
      const res = await fetchJsonWithRetry<MCFResponse>(url, { timeoutMs: 12_000, retries: 1 });
      for (const item of res.results ?? []) {
        if (!item.uuid || !item.title || seenIds.has(item.uuid)) continue;
        seenIds.add(item.uuid);

        const jobUrl =
          item.metadata?.jobDetailsUrl ||
          `https://www.mycareersfuture.gov.sg/job/${item.uuid}`;
        const district = item.address?.districts?.[0]?.location || 'Singapore';
        const hasSalary =
          !item.metadata?.isHideSalary &&
          item.salary?.minimum &&
          item.salary?.maximum;
        const salaryRange = hasSalary
          ? `SGD ${item.salary!.minimum!.toLocaleString()}–${item.salary!.maximum!.toLocaleString()} / ${item.salary?.type?.salaryType || 'Monthly'}`
          : undefined;

        const desc = [item.description || '', item.otherRequirements || '']
          .filter(Boolean)
          .join('\n\n');

        results.push({
          externalId: `mcf_${item.uuid}`,
          title: item.title.trim(),
          company: item.postedCompany?.name?.trim() || 'Not specified',
          companyWebsite: source.website,
          url: jobUrl,
          locationRaw: `${district}, Singapore`,
          cityHint: 'Singapore',
          countryHint: 'Singapore',
          employmentType: item.employmentTypes?.map((e) => e.employmentType).filter(Boolean).join(', ') || 'Not specified',
          description: desc,
          salaryRange,
          currency: hasSalary ? 'SGD' : undefined,
          experienceYearsHint:
            typeof item.minimumYearsExperience === 'number'
              ? item.minimumYearsExperience
              : undefined,
          postingDate: item.metadata?.newPostingDate || item.metadata?.originalPostingDate || null,
          closingDate: item.metadata?.expiryDate || null,
          sourceName: source.name,
          sourceType: 'mycareersfuture',
        });
      }
    } catch {
      // Continue with remaining queries
    }
    await sleep(250);
  }

  return results;
}

