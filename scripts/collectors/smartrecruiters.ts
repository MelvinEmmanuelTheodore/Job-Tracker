import type { JobSourceConfig } from '../../src/types/index.ts';
import { isRelevantEngineeringOrPmJob } from '../../src/utils/matching.ts';
import { fetchJsonWithRetry, sleep, type RawCollectedJob } from './http.ts';

interface SRListResponse {
  content?: Array<{
    id: string;
    uuid?: string;
    name: string;
    releasedDate?: string;
    location?: {
      city?: string;
      region?: string;
      country?: string;
      remote?: boolean;
      hybrid?: boolean;
    };
    typeOfEmployment?: { label?: string };
    company?: { name?: string };
    ref?: string;
  }>;
  totalFound?: number;
}

interface SRDetailResponse {
  jobAd?: {
    sections?: {
      companyDescription?: { text?: string };
      jobDescription?: { text?: string };
      qualifications?: { text?: string };
      additionalInformation?: { text?: string };
    };
  };
  applyUrl?: string;
  postingUrl?: string;
}

const MAX_PAGES = 3;                // Up to 300 postings scanned per company
const MAX_DETAIL_FETCHES = 60;      // Polite cap on RELEVANT detail fetches per company

export async function collectSmartRecruiters(
  source: JobSourceConfig
): Promise<RawCollectedJob[]> {
  const companySlug = source.token ?? '';
  const relevantItems: NonNullable<SRListResponse['content']> = [];
  const seenIds = new Set<string>();

  // Step 1: Collect listing headers first (fast, lightweight)
  for (let page = 0; page < MAX_PAGES; page++) {
    const offset = page * 100;
    const url = `${source.endpoint}?limit=100&offset=${offset}`;
    const res = await fetchJsonWithRetry<SRListResponse>(url, { timeoutMs: 15_000, retries: 1 });
    const items = res.content ?? [];
    if (items.length === 0) break;

    for (const item of items) {
      if (!item.id || !item.name || seenIds.has(item.id)) continue;
      seenIds.add(item.id);
      // Filter relevant titles BEFORE spending detail-fetch calls!
      if (isRelevantEngineeringOrPmJob(item.name, '')) {
        relevantItems.push(item);
      }
    }

    if (items.length < 100) break;
    await sleep(300);
  }

  // Step 2: Fetch full descriptions ONLY for relevant engineering / PM / CAD postings
  const results: RawCollectedJob[] = [];
  let detailsFetched = 0;

  for (const item of relevantItems) {
    const locParts = [item.location?.city, item.location?.country?.toUpperCase()].filter(Boolean);
    const locationRaw = locParts.length > 0 ? locParts.join(', ') : 'Not specified';
    const postingUrl = `https://jobs.smartrecruiters.com/${companySlug}/${item.id}`;

    let description = '';
    if (detailsFetched < MAX_DETAIL_FETCHES) {
      try {
        await sleep(110);
        const detail = await fetchJsonWithRetry<SRDetailResponse>(
          `https://api.smartrecruiters.com/v1/companies/${companySlug}/postings/${item.id}`,
          { timeoutMs: 12_000, retries: 1 }
        );
        const s = detail.jobAd?.sections;
        description = [
          s?.jobDescription?.text ?? '',
          s?.qualifications?.text ?? '',
          s?.additionalInformation?.text ?? '',
        ]
          .filter(Boolean)
          .join('\n\n');
        detailsFetched++;
      } catch {
        // Keep posting with empty description (matching engine flags low confidence honestly)
      }
    }

    results.push({
      externalId: `sr_${companySlug}_${item.id}`,
      title: item.name.trim(),
      company: item.company?.name ?? source.company ?? source.name,
      companyWebsite: source.website,
      url: postingUrl,
      locationRaw,
      cityHint: item.location?.city,
      countryHint: item.location?.country,
      workArrangementHint: item.location?.remote
        ? 'Remote'
        : item.location?.hybrid
        ? 'Hybrid'
        : 'On-site',
      employmentType: item.typeOfEmployment?.label,
      description,
      postingDate: item.releasedDate ?? null,
      sourceName: source.name,
      sourceType: 'smartrecruiters',
    });
  }

  return results;
}
