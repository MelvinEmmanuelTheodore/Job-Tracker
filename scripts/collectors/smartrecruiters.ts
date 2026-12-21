import type { JobSourceConfig } from '../../src/types/index.ts';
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

export async function collectSmartRecruiters(
  source: JobSourceConfig
): Promise<RawCollectedJob[]> {
  // Fetch up to 2 pages (200 postings) to keep collection polite and fast
  const results: RawCollectedJob[] = [];
  const companySlug = source.token ?? '';

  for (let offset = 0; offset < 200; offset += 100) {
    const url = `${source.endpoint}?limit=100&offset=${offset}`;
    const page = await fetchJsonWithRetry<SRListResponse>(url, { timeoutMs: 15_000, retries: 1 });
    const items = page.content ?? [];
    if (items.length === 0) break;

    for (const item of items) {
      const locParts = [item.location?.city, item.location?.country?.toUpperCase()].filter(Boolean);
      const locationRaw = locParts.length > 0 ? locParts.join(', ') : 'Not specified';
      const postingUrl = `https://jobs.smartrecruiters.com/${companySlug}/${item.id}`;

      let description = '';
      // Only fetch detail for likely engineering/PM/CAD titles to stay well within rate limits
      if (
        /\b(project|program|coordinator|delivery|operations|automotive|mechanical|vehicle|cad|catia|solidworks|nx|design engineer|product engineer|r&d|validation|test|manufacturing|component|systems|quality|service|reliability|industrial|mechatronic|powertrain|chassis|thermal|tooling|aftersales|workshop|fleet|diagnostics|projekt|konstrukt|fahrzeug)\b/i.test(
          item.name
        ) &&
        results.length < 40
      ) {
        try {
          await sleep(120);
          const detail = await fetchJsonWithRetry<SRDetailResponse>(
            `https://api.smartrecruiters.com/v1/companies/${companySlug}/postings/${item.id}`,
            { timeoutMs: 10_000, retries: 0 }
          );
          const s = detail.jobAd?.sections;
          description = [
            s?.jobDescription?.text ?? '',
            s?.qualifications?.text ?? '',
            s?.additionalInformation?.text ?? '',
          ]
            .filter(Boolean)
            .join('\n\n');
        } catch {
          // Keep posting even if detail fetch fails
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

    if (items.length < 100) break;
    await sleep(400);
  }

  return results;
}

