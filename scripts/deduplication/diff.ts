import type { Job } from '../../src/types/index.ts';
import { canonicalUrl } from './dedup.ts';

function contentFingerprint(j: Job): string {
  return JSON.stringify([
    j.title,
    j.company,
    j.country,
    j.city,
    j.workArrangement,
    j.salaryRange,
    j.workPermitStatus,
    j.postingDate ?? '',
    j.status,
    // Normalize whitespace so cosmetic HTML formatting diffs don't trigger false updates
    j.description.replace(/\s+/g, ' ').trim().slice(0, 1500),
  ]);
}

export interface RunDiffSummary {
  newJobs: number;
  updatedJobs: number;
  unchangedJobs: number;
  closedOrExpiredJobs: number;
}

/**
 * Matches each incoming unique job against previous jobs by STABLE ID OR canonical URL.
 * Preserves firstSeenAt / dateCollected and stamps lastSeenAt cleanly.
 * Never counts an existing job as new simply because its description or metadata changed.
 */
export function reconcileJobsWithPrevious(
  freshUnique: Job[],
  previousJobs: Job[],
  succeededSourceNames: Set<string>,
  activeSourceNames: Set<string>,
  runTimestamp: string
): { merged: Job[]; diff: RunDiffSummary } {
  const prevById = new Map<string, Job>();
  const prevByCanonicalUrl = new Map<string, Job>();

  for (const p of previousJobs) {
    if (p.isSample) continue;
    prevById.set(p.id, p);
    prevByCanonicalUrl.set(canonicalUrl(p.url), p);
  }

  const matchedPrevIds = new Set<string>();
  const merged: Job[] = [];
  let newJobs = 0;
  let updatedJobs = 0;
  let unchangedJobs = 0;

  for (const incoming of freshUnique) {
    const prev = prevById.get(incoming.id) ?? prevByCanonicalUrl.get(canonicalUrl(incoming.url));

    if (!prev) {
      newJobs++;
      merged.push({
        ...incoming,
        firstSeenAt: incoming.firstSeenAt ?? incoming.dateCollected ?? runTimestamp,
        lastSeenAt: runTimestamp,
      });
    } else {
      matchedPrevIds.add(prev.id);
      const firstSeen = prev.firstSeenAt ?? prev.dateCollected ?? incoming.dateCollected;
      const candidate: Job = {
        ...incoming,
        id: prev.id, // keep stable ID so localStorage application links never break!
        dateCollected: prev.dateCollected ?? firstSeen,
        firstSeenAt: firstSeen,
        lastSeenAt: runTimestamp,
      };
      if (contentFingerprint(prev) !== contentFingerprint(candidate)) {
        updatedJobs++;
      } else {
        unchangedJobs++;
      }
      merged.push(candidate);
    }
  }

  let closedOrExpiredJobs = 0;
  for (const prev of previousJobs) {
    if (prev.isSample) continue;
    if (matchedPrevIds.has(prev.id)) continue;

    if (succeededSourceNames.has(prev.sourceName)) {
      const nextStatus = prev.status === 'active' ? 'closed' : prev.status;
      if (nextStatus === 'closed' || nextStatus === 'expired') closedOrExpiredJobs++;
      merged.push({
        ...prev,
        firstSeenAt: prev.firstSeenAt ?? prev.dateCollected,
        lastSeenAt: prev.lastSeenAt ?? prev.lastVerifiedDate,
        status: nextStatus,
      });
    } else if (activeSourceNames.has(prev.sourceName)) {
      // Source failed or timed out — preserve previous record without closing it falsely
      if (prev.status === 'closed' || prev.status === 'expired') closedOrExpiredJobs++;
      merged.push({
        ...prev,
        firstSeenAt: prev.firstSeenAt ?? prev.dateCollected,
        lastSeenAt: prev.lastSeenAt ?? prev.lastVerifiedDate,
        status: prev.status === 'active' ? 'unknown' : prev.status,
      });
    }
  }

  return {
    merged,
    diff: { newJobs, updatedJobs, unchangedJobs, closedOrExpiredJobs },
  };
}

