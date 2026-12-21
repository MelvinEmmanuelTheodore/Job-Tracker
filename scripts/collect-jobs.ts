import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type {
  CollectionMetadata,
  CollectionRunRecord,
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
import { reconcileJobsWithPrevious } from './deduplication/diff.ts';

const ROOT = process.cwd();
const SOURCES_PATH = path.join(ROOT, 'src', 'config', 'sources.json');
const DATA_DIR = path.join(ROOT, 'public', 'data');
const JOBS_PATH = path.join(DATA_DIR, 'jobs.json');
const META_PATH = path.join(DATA_DIR, 'metadata.json');
const COUNTRIES_PATH = path.join(DATA_DIR, 'countries.json');

const SCHEDULE_UTC = '0 5 * * *';
const SCHEDULE_LOCAL_NOTE = 'Daily at 05:00 UTC (~10:30 AM IST)';
const DEFAULT_WORKFLOW_URL =
  'https://github.com/MelvinEmmanuelTheodore/Job-Tracker/actions/workflows/collect-jobs.yml';
const MAX_HISTORY_ENTRIES = 30;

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
  const isGitHubActions = process.env.GITHUB_ACTIONS === 'true';
  const executionSource: 'github_actions' | 'local' = isGitHubActions ? 'github_actions' : 'local';
  const triggerEvent = process.env.GITHUB_EVENT_NAME || (isGitHubActions ? 'schedule' : 'local');
  const githubRunId = process.env.GITHUB_RUN_ID || undefined;
  const githubRunUrl =
    isGitHubActions && process.env.GITHUB_SERVER_URL && process.env.GITHUB_REPOSITORY && githubRunId
      ? `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${githubRunId}`
      : undefined;

  console.log(`[collect] Starting Global Engineering Job Radar collection (${executionSource}/${triggerEvent}) at ${startedAt}`);

  await mkdir(DATA_DIR, { recursive: true });

  const sources = await loadExistingJson<JobSourceConfig[]>(SOURCES_PATH, []);
  const previousJobs = await loadExistingJson<Job[]>(JOBS_PATH, []);
  const previousMeta = await loadExistingJson<CollectionMetadata | null>(META_PATH, null);

  const prevSourceSuccess = new Map<string, string | null>();
  for (const sr of previousMeta?.sources ?? []) {
    prevSourceSuccess.set(sr.id, sr.lastSuccessfulCollection);
  }

  const activeSourceNames = new Set(sources.filter((s) => s.automated && s.active).map((s) => s.name));
  const sourceResults: SourceRunResult[] = [];
  const freshlyNormalized: Job[] = [];
  const succeededSourceNames = new Set<string>();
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
        freshlyNormalized.push(normalized);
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

  const finishedAt = new Date().toISOString();
  const sourcesSucceededCount = sourceResults.filter((s) => s.status === 'success').length;
  const failedSourcesCount = sourceResults.filter((s) => s.status === 'failed').length;
  const prevHistory = Array.isArray(previousMeta?.history) ? previousMeta!.history : [];

  if (!anySourceSucceeded) {
    // TOTAL FAILURE: preserve previous successful metadata & jobs.json intact!
    const failedRecord: CollectionRunRecord = {
      runId: githubRunId || `local_${Date.now()}`,
      startedAt,
      finishedAt,
      executionSource,
      triggerEvent,
      githubRunId,
      githubRunUrl,
      status: 'failed',
      totalActiveJobs: previousMeta?.totalActiveJobs ?? previousJobs.filter((j) => j.status === 'active').length,
      newJobs: 0,
      updatedJobs: 0,
      unchangedJobs: 0,
      closedOrExpiredJobs: previousMeta?.expiredOrClosedCount ?? 0,
      duplicatesSkipped: 0,
      sourcesSucceeded: 0,
      sourcesFailed: failedSourcesCount,
      note: 'All active sources failed. Previous successful dataset preserved.',
    };

    const failMeta: CollectionMetadata = {
      ...(previousMeta ?? {
        scheduleUtc: SCHEDULE_UTC,
        scheduleLocalNote: SCHEDULE_LOCAL_NOTE,
        totalJobsCollected: previousJobs.length,
        totalActiveJobs: previousJobs.filter((j) => j.status === 'active').length,
        newJobsAdded: 0,
        duplicatesSkipped: 0,
        expiredOrClosedCount: 0,
        containsSampleData: false,
        collectorVersion: '2.1.0',
      }),
      lastAttemptedAt: startedAt,
      // Explicitly DO NOT overwrite lastSuccessfulAt or lastVerifiedGithubActionRunAt!
      lastSuccessfulAt: previousMeta?.lastSuccessfulAt ?? null,
      lastVerifiedGithubActionRunAt: previousMeta?.lastVerifiedGithubActionRunAt ?? null,
      lastRunExecutionSource: executionSource,
      lastRunStatus: 'failed',
      githubWorkflowUrl: DEFAULT_WORKFLOW_URL,
      sourcesSucceededCount: 0,
      failedSourcesCount,
      sources: sourceResults,
      history: [failedRecord, ...prevHistory].slice(0, MAX_HISTORY_ENTRIES),
      collectorVersion: '2.1.0',
    };

    await writeFile(META_PATH, JSON.stringify(failMeta, null, 2), 'utf-8');
    console.error('[collect] All active sources failed — preserved previous successful data.');
    process.exitCode = 1;
    return;
  }

  // Deduplicate freshly fetched jobs FIRST, then reconcile with previous jobs by ID OR canonical URL
  const validatedFresh = validateJobs(freshlyNormalized);
  const { unique: freshUnique, duplicatesSkipped } = deduplicateJobs(validatedFresh);
  const { merged, diff } = reconcileJobsWithPrevious(
    freshUnique,
    previousJobs,
    succeededSourceNames,
    activeSourceNames,
    finishedAt
  );

  // Final safety pass on merged array
  const finalJobs = validateJobs(merged);

  finalJobs.sort((a, b) => {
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

  const totalActiveJobs = finalJobs.filter((j) => j.status === 'active').length;
  const expiredOrClosedCount = finalJobs.filter((j) => j.status === 'closed' || j.status === 'expired').length;

  const runRecord: CollectionRunRecord = {
    runId: githubRunId || `local_${Date.now()}`,
    startedAt,
    finishedAt,
    executionSource,
    triggerEvent,
    githubRunId,
    githubRunUrl,
    status: 'successful',
    totalActiveJobs,
    newJobs: diff.newJobs,
    updatedJobs: diff.updatedJobs,
    unchangedJobs: diff.unchangedJobs,
    closedOrExpiredJobs: expiredOrClosedCount,
    duplicatesSkipped,
    sourcesSucceeded: sourcesSucceededCount,
    sourcesFailed: failedSourcesCount,
    note:
      diff.newJobs === 0
        ? 'Completed successfully with 0 new jobs discovered.'
        : failedSourcesCount > 0
        ? `Completed with ${failedSourcesCount} failing source(s); preserved their prior records.`
        : undefined,
  };

  const metadata: CollectionMetadata = {
    lastAttemptedAt: startedAt,
    lastSuccessfulAt: finishedAt,
    lastVerifiedGithubActionRunAt: isGitHubActions
      ? finishedAt
      : previousMeta?.lastVerifiedGithubActionRunAt ?? null,
    lastRunExecutionSource: executionSource,
    lastRunStatus: 'successful',
    githubWorkflowUrl: DEFAULT_WORKFLOW_URL,
    scheduleUtc: SCHEDULE_UTC,
    scheduleLocalNote: SCHEDULE_LOCAL_NOTE,
    totalJobsCollected: finalJobs.length,
    totalActiveJobs,
    newJobsAdded: diff.newJobs,
    updatedJobsCount: diff.updatedJobs,
    unchangedJobsCount: diff.unchangedJobs,
    duplicatesSkipped,
    expiredOrClosedCount,
    sourcesSucceededCount,
    failedSourcesCount,
    sources: sourceResults,
    history: [runRecord, ...prevHistory].slice(0, MAX_HISTORY_ENTRIES),
    containsSampleData: false,
    collectorVersion: '2.1.0',
  };

  await writeFile(JOBS_PATH, JSON.stringify(finalJobs, null, 2), 'utf-8');
  await writeFile(META_PATH, JSON.stringify(metadata, null, 2), 'utf-8');
  await writeFile(COUNTRIES_PATH, JSON.stringify(COUNTRY_INTELLIGENCE, null, 2), 'utf-8');

  console.log('\n[collect] Summary:');
  console.log(`  Execution source: ${executionSource} (${triggerEvent})`);
  console.log(`  Total unique jobs: ${finalJobs.length} (${totalActiveJobs} active, ${expiredOrClosedCount} closed/expired)`);
  console.log(`  New: ${diff.newJobs} | Updated: ${diff.updatedJobs} | Unchanged: ${diff.unchangedJobs}`);
  console.log(`  Duplicates skipped: ${duplicatesSkipped}`);
  console.log(`  Sources succeeded: ${sourcesSucceededCount} | Failed: ${failedSourcesCount}`);
}

main().catch((err) => {
  console.error('[collect] Fatal collector error:', err);
  process.exit(1);
});
