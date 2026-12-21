import type { Job } from '../../src/types/index.ts';
import { normalizeText } from '../../src/utils/format.ts';

export function canonicalUrl(url: string): string {
  try {
    const u = new URL(url);
    // Strip tracking params while preserving job id params like gh_jid
    const keepParams = new URLSearchParams();
    u.searchParams.forEach((v, k) => {
      if (!/^utm_|^ref$|^source$|^gh_src$/i.test(k)) {
        keepParams.set(k, v);
      }
    });
    const qs = keepParams.toString();
    return `${u.origin}${u.pathname.replace(/\/+$/, '')}${qs ? `?${qs}` : ''}`.toLowerCase();
  } catch {
    return url.trim().toLowerCase();
  }
}

function signatureKey(job: Job): string {
  return [
    normalizeText(job.company),
    normalizeText(job.title),
    normalizeText(job.country),
    normalizeText(job.city),
  ].join('|');
}

export function deduplicateJobs(jobs: Job[]): { unique: Job[]; duplicatesSkipped: number } {
  const seenIds = new Set<string>();
  const seenUrls = new Set<string>();
  const seenSigs = new Set<string>();
  const unique: Job[] = [];
  let duplicatesSkipped = 0;

  for (const job of jobs) {
    const urlKey = canonicalUrl(job.url);
    const sigKey = signatureKey(job);

    if (seenIds.has(job.id) || seenUrls.has(urlKey) || seenSigs.has(sigKey)) {
      duplicatesSkipped++;
      continue;
    }
    seenIds.add(job.id);
    seenUrls.add(urlKey);
    seenSigs.add(sigKey);
    unique.push(job);
  }

  return { unique, duplicatesSkipped };
}

