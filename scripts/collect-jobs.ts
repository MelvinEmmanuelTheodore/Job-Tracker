import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type {
  CollectionMetadata,
  Job,
  JobSourceConfig,
  SourceRunResult,
} from '../src/types/index.ts';
import { DEFAULT_PROFILE } from '../src/config/defaultProfile.ts';
import { COUNTRY_INTELLIGENCE } from '../src/config/countries.ts';
import { classifyTrackWithGate } from '../src/utils/matching.ts';
import { collectGreenhouse } from './collectors/greenhouse.ts';
import { collectLever } from './collectors/lever.ts';
import { collectAshby } from './collectors/ashby.ts';
import { collectSmartRecruiters } from './collectors/smartrecruiters.ts';
import { collectArbeitnow } from './collectors/arbeitnow.ts';
import { collectJobTechSweden } from './collectors/jobtech.ts';
import { collectMyCareersFuture } from './collectors/mycareersfuture.ts';
import { sleep, type RawCollectedJob } from './collectors/http.ts';
import { normalizeRawJob } from './normalizers/normalize.ts';
import { deduplicateJobs } from './deduplication/dedup.ts';

const ROOT = process.cwd();
const SOURCES_PATH = path.join(ROOT, 'src', 'config', 'sources.json');
const DATA_DIR = path.join(ROOT, 'public', 'data');
const JOBS_PATH = path.join(DATA_DIR, 'jobs.json');
const META_PATH = path.join(DATA_DIR, 'metadata.json');
const COUNTRIES_PATH = path.join(DATA_DIR, 'countries.json');

const SCHEDULE_UTC = '0 5 * * *';
const SCHEDULE_LOCAL_NOTE = 'Daily at 05:00 UTC (~10:30 IST / ~06:00–07:00 CET / ~05:00–06:00 UK)';

async function loadExistingJson<T>(filePath: string, fallback: T): Promise<T> {
  try {
    const raw = await readFile(filePath, 'utf-8');
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function runSource(source: JobSourceConfig): Promise<RawCollectedJob[]> {
  switch (source.type) {
    case 'greenhouse':
      return collectGreenhouse(source);
    case 'lever':
      return collectLever(source);
    case 'ashby':
      return collectAshby(source);
    case 'smartrecruiters':
      return collectSmartRecruiters(source);
    case 'arbeitnow':
      return collectArbeitnow(source);
    case 'jobtech_se':
      return collectJobTechSweden(source);
    case 'mycareersfuture':
      return collectMyCareersFuture(source);
    case 'manual_only':
    default:
      return [];
  }
}

function validateJobs(jobs: Job[]): Job[] {
  return jobs.filter(
    (j) =>
      Boolean(j.id) &&
      Boolean(j.title) &&
      Boolean(j.company) &&
      Boolean(j.url) &&
      /^https?:\/\//i.test(j.url) &&
      j.match &&
      typeof j.match.score === 'number' &&
      j.match.score >= 0 &&
      j.match.score <= 100
  );
}

async function main() {
  const startedAt = new Date().toISOString();
  console.log(`[collect] Starting Global Engineering Job Radar collection at ${startedAt}`);

  await mkdir(DATA_DIR, { recursive: true });

  const sources = await loadExistingJson<JobSourceConfig[]>(SOURCES_PATH, []);
  const previousJobs = await loadExistingJson<Job[]>(JOBS_PATH, []);
  const previousMeta = await loadExistingJson<CollectionMetadata | null>(META_PATH, null);

  const previousById = new Map<string, Job>();
  for (const pj of previousJobs) {
    if (!pj.isSample) previousById.set(pj.id, pj);
  }

  const prevSourceSuccess = new Map<string, string | null>();
  for (const sr of previousMeta?.sources ?? []) {
    prevSourceSuccess.set(sr.id, sr.lastSuccessfulCollection);
  }

  const sourceResults: SourceRunResult[] = [];
  const freshlyNormalized: Job[] = [];
  const succeededSourceNames = new Set<string>();
  const freshIds = new Set<string>();
  let anySourceSucceeded = false;

  for (const source of sources) {
    if (!source.automated || source.type === 'manual_only') {
      sourceResults.push({
        id: source.id,
        name: source.name,
        type: source.type,
        classification: source.classification,
        website: source.website,
        countryOrRegion: source.countryOrRegion,
        automated: false,
        active: false,
        status: 'manual_only',
        jobsFetched: 0,
        jobsKept: 0,
        descriptionsFetched: 0,
        lastSuccessfulCollection: null,
        lastError: null,
        durationMs: 0,
      });
      continue;
    }

    if (!source.active) {
      sourceResults.push({
        id: source.id,
        name: source.name,
        type: source.type,
        classification: source.classification,
        website: source.website,
        countryOrRegion: source.countryOrRegion,
        automated: true,
        active: false,
        status: 'skipped',
        jobsFetched: 0,
        jobsKept: 0,
        descriptionsFetched: 0,
        lastSuccessfulCollection: prevSourceSuccess.get(source.id) ?? null,
        lastError: null,
        durationMs: 0,
      });
      continue;
    }

    const t0 = Date.now();
    try {
      console.log(`[collect] Fetching ${source.name} (${source.type})...`);
      const rawJobs = await runSource(source);
      const nowIso = new Date().toISOString();
      let kept = 0;
      let descsFetched = 0;

      for (const rj of rawJobs) {
        if (rj.description && rj.description.trim().length >= 180) descsFetched++;
        const gated = classifyTrackWithGate(rj.title, rj.description);
        if (gated === 'irrelevant') continue;

        const normalized = normalizeRawJob(rj, DEFAULT_PROFILE, nowIso);
        const prev = previousById.get(normalized.id);
        if (prev) normalized.dateCollected = prev.dateCollected;
        freshlyNormalized.push(normalized);
        freshIds.add(normalized.id);
        kept++;
      }

      anySourceSucceeded = true;
      succeededSourceNames.add(source.name);

      const durationMs = Date.now() - t0;
      console.log(
        `[collect]   ✓ ${source.name}: fetched ${rawJobs.length}, kept ${kept} relevant, ${descsFetched} w/ desc (${durationMs}ms)`
      );

      sourceResults.push({
        id: source.id,
        name: source.name,
        type: source.type,
        classification: source.classification,
        website: source.website,
        countryOrRegion: source.countryOrRegion,
        automated: true,
        active: true,
        status: 'success',
        jobsFetched: rawJobs.length,
        jobsKept: kept,
        descriptionsFetched: descsFetched,
        lastSuccessfulCollection: nowIso,
        lastError: null,
        durationMs,
      });
    } catch (err) {
      const durationMs = Date.now() - t0;
      const errMsg = err instanceof Error ? err.message : String(err);
      console.warn(`[collect]   ✗ ${source.name} failed (${durationMs}ms): ${errMsg}`);

      sourceResults.push({
        id: source.id,
        name: source.name,
        type: source.type,
        classification: source.classification,
        website: source.website,
        countryOrRegion: source.countryOrRegion,
        automated: true,
        active: true,
        status: 'failed',
        jobsFetched: 0,
        jobsKept: 0,
        descriptionsFetched: 0,
        lastSuccessfulCollection: prevSourceSuccess.get(source.id) ?? null,
        lastError: errMsg,
        durationMs,
      });
    }

    await sleep(300);
  }

  // Merge: keep jobs from failed sources as unknown; mark vanished jobs from succeeded sources as closed
  // Do NOT resurrect old irrelevant postings that fail the tightened gate!
  const mergedCandidates: Job[] = [...freshlyNormalized];
  for (const prev of previousJobs) {
    if (prev.isSample) continue;
    if (freshIds.has(prev.id)) continue;
    if (classifyTrackWithGate(prev.title, prev.description) === 'irrelevant') continue;

    if (succeededSourceNames.has(prev.sourceName)) {
      mergedCandidates.push({
        ...prev,
        status: prev.status === 'active' ? 'closed' : prev.status,
      });
    } else if (sources.some((s) => s.active && s.name === prev.sourceName)) {
      mergedCandidates.push({
        ...prev,
        status: prev.status === 'active' ? 'unknown' : prev.status,
      });
    }
  }

  const validated = validateJobs(mergedCandidates);
  const { unique, duplicatesSkipped } = deduplicateJobs(validated);

  // Sort by Overall Discovery Ranking desc, then Career Fit desc, then posting date desc
  unique.sort((a, b) => {
    if (a.status === 'active' && b.status !== 'active') return -1;
    if (b.status === 'active' && a.status !== 'active') return 1;
    const daScore = a.discoveryScore ?? a.match.score;
    const dbScore = b.discoveryScore ?? b.match.score;
    if (dbScore !== daScore) return dbScore - daScore;
    if (b.match.score !== a.match.score) return b.match.score - a.match.score;
    const da = a.postingDate ? new Date(a.postingDate).getTime() : 0;
    const db = b.postingDate ? new Date(b.postingDate).getTime() : 0;
    return db - da;
  });

  const newJobsAdded = unique.filter((j) => !previousById.has(j.id)).length;
  const totalActiveJobs = unique.filter((j) => j.status === 'active').length;
  const expiredOrClosedCount = unique.filter((j) => j.status === 'closed' || j.status === 'expired').length;
  const failedSourcesCount = sourceResults.filter((s) => s.status === 'failed').length;

  const metadata: CollectionMetadata = {
    lastAttemptedAt: startedAt,
    lastSuccessfulAt: anySourceSucceeded ? new Date().toISOString() : previousMeta?.lastSuccessfulAt ?? null,
    scheduleUtc: SCHEDULE_UTC,
    scheduleLocalNote: SCHEDULE_LOCAL_NOTE,
    totalJobsCollected: unique.length,
    totalActiveJobs,
    newJobsAdded,
    duplicatesSkipped,
    expiredOrClosedCount,
    failedSourcesCount,
    sources: sourceResults,
    containsSampleData: false,
    collectorVersion: '2.0.0',
  };

  if (anySourceSucceeded || previousJobs.length === 0) {
    await writeFile(JOBS_PATH, JSON.stringify(unique, null, 2), 'utf-8');
  }
  await writeFile(META_PATH, JSON.stringify(metadata, null, 2), 'utf-8');
  await writeFile(COUNTRIES_PATH, JSON.stringify(COUNTRY_INTELLIGENCE, null, 2), 'utf-8');

  console.log('\n[collect] Summary:');
  console.log(`  Total unique jobs: ${unique.length} (${totalActiveJobs} active, ${expiredOrClosedCount} closed/expired)`);
  console.log(`  New jobs added: ${newJobsAdded}`);
  console.log(`  Duplicates skipped: ${duplicatesSkipped}`);
  console.log(`  Failed sources: ${failedSourcesCount}`);
}

main().catch((err) => {
  console.error('[collect] Fatal collector error:', err);
  process.exit(1);
});
