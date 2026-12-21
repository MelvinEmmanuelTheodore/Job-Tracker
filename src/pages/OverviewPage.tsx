import { useMemo } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bookmark,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Compass,
  Sparkles,
  Target,
} from 'lucide-react';
import type {
  ApplicationRecord,
  CareerTrackId,
  CollectionMetadata,
  Job,
  PageId,
} from '../types/index.ts';
import { TRACK_META } from '../config/defaultProfile.ts';
import { formatDate, formatDateTime, relativeDate } from '../utils/format.ts';
import { EmptyState, MatchBadge, StatCard, StatusBadge, TrackBadge } from '../components/ui.tsx';

interface OverviewPageProps {
  jobs: Job[];
  applications: Record<string, ApplicationRecord>;
  metadata: CollectionMetadata | null;
  onNavigate: (page: PageId) => void;
  onSelectJob: (job: Job) => void;
  onOpenManualJob: () => void;
}

export function OverviewPage({
  jobs,
  applications,
  metadata,
  onNavigate,
  onSelectJob,
  onOpenManualJob,
}: OverviewPageProps) {
  const stats = useMemo(() => {
    const activeJobs = jobs.filter((j) => j.status === 'active');
    const strong = activeJobs.filter((j) => j.match.category === 'Strong Match').length;
    const possible = activeJobs.filter((j) => j.match.category === 'Possible Match').length;
    const saved = Object.values(applications).filter((a) => a.saved).length;
    const applied = Object.values(applications).filter((a) => a.status === 'Applied').length;
    const interviews = Object.values(applications).filter((a) => a.status === 'Interview').length;

    const byTrack: Record<CareerTrackId, number> = {
      track_a_pm: 0,
      track_b_eng: 0,
      track_c_cad: 0,
    };
    const byCountry = new Map<string, number>();
    for (const j of activeJobs) {
      byTrack[j.careerTrack]++;
      byCountry.set(j.country, (byCountry.get(j.country) ?? 0) + 1);
    }

    const topCountries = Array.from(byCountry.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);

    const recentJobs = [...activeJobs]
      .sort((a, b) => {
        const da = a.postingDate ? new Date(a.postingDate).getTime() : new Date(a.dateCollected).getTime();
        const db = b.postingDate ? new Date(b.postingDate).getTime() : new Date(b.dateCollected).getTime();
        return db - da;
      })
      .slice(0, 6);

    const recentActivity = Object.values(applications)
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, 5)
      .map((app) => ({ app, job: jobs.find((j) => j.id === app.jobId) }))
      .filter((x): x is { app: ApplicationRecord; job: Job } => Boolean(x.job));

    const todayStr = new Date().toISOString().slice(0, 10);
    const followUps = Object.values(applications)
      .filter((a) => a.followUpDate && a.status !== 'Rejected' && a.status !== 'Closed')
      .sort((a, b) => (a.followUpDate ?? '').localeCompare(b.followUpDate ?? ''))
      .map((app) => ({
        app,
        job: jobs.find((j) => j.id === app.jobId),
        overdue: (app.followUpDate ?? '') <= todayStr,
      }))
      .filter((x): x is { app: ApplicationRecord; job: Job; overdue: boolean } => Boolean(x.job))
      .slice(0, 5);

    return {
      totalActive: activeJobs.length,
      strong,
      possible,
      saved,
      applied,
      interviews,
      byTrack,
      topCountries,
      recentJobs,
      recentActivity,
      followUps,
    };
  }, [jobs, applications]);

  const maxCountryCount = Math.max(1, ...stats.topCountries.map((c) => c[1]));

  return (
    <div className="space-y-6">
      {/* KPI Grid */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <StatCard
          label="Active Jobs"
          value={stats.totalActive}
          subtext={`${jobs.length} total tracked`}
          icon={<Compass className="h-4 w-4" />}
          accentClass="text-slate-300"
        />
        <StatCard
          label="Strong Matches"
          value={stats.strong}
          subtext="Score 70–100"
          icon={<Target className="h-4 w-4" />}
          accentClass="text-emerald-400"
        />
        <StatCard
          label="Possible Matches"
          value={stats.possible}
          subtext="Score 50–69"
          icon={<Sparkles className="h-4 w-4" />}
          accentClass="text-amber-400"
        />
        <StatCard
          label="Saved Jobs"
          value={stats.saved}
          subtext="Bookmarked"
          icon={<Bookmark className="h-4 w-4" />}
          accentClass="text-sky-400"
        />
        <StatCard
          label="Applied"
          value={stats.applied}
          subtext="Submitted"
          icon={<Briefcase className="h-4 w-4" />}
          accentClass="text-violet-400"
        />
        <StatCard
          label="Interviews"
          value={stats.interviews}
          subtext="Active stage"
          icon={<CheckCircle2 className="h-4 w-4" />}
          accentClass="text-emerald-300"
        />
      </section>

      {/* Collection Health Banner */}
      <section className="card-base flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="rounded-lg border border-slate-800 bg-surface-850 p-2 text-sky-400">
            <Activity className="h-4 w-4" />
          </div>
          <div className="text-xs sm:text-sm">
            <div className="font-semibold text-slate-100">Automated Collection Status</div>
            <p className="mt-0.5 text-slate-400">
              {metadata?.lastSuccessfulAt ? (
                <>
                  Last successful update:{' '}
                  <span className="font-medium text-slate-200">{formatDateTime(metadata.lastSuccessfulAt)}</span>
                  {' · '}
                  {metadata.totalJobsCollected} jobs, {metadata.newJobsAdded} new, {metadata.duplicatesSkipped} duplicates skipped
                  {metadata.failedSourcesCount > 0 && (
                    <span className="ml-1 text-amber-300">
                      ({metadata.failedSourcesCount} source{metadata.failedSourcesCount > 1 ? 's' : ''} failed — check Settings)
                    </span>
                  )}
                </>
              ) : (
                'No live automated collection has completed yet. Run the GitHub Actions workflow or `npm run collect` to populate live vacancies.'
              )}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('settings')}
          className="btn-secondary shrink-0 text-xs"
        >
          View Sources
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </section>

      {/* Empty State if no jobs at all */}
      {jobs.length === 0 ? (
        <EmptyState
          icon={<Compass className="h-7 w-7" />}
          title="No jobs loaded yet"
          description="This dashboard never fabricates fake vacancies. Run the daily collector (`npm run collect` or GitHub Actions) to fetch live openings from supported public APIs, or add a vacancy manually right now."
          action={
            <button type="button" onClick={onOpenManualJob} className="btn-primary">
              Add Your First Job Manually
            </button>
          }
        />
      ) : (
        <>
          {/* Breakdown charts */}
          <section className="grid gap-4 lg:grid-cols-2">
            {/* By Track */}
            <div className="card-base p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-100">Active Jobs by Career Track</h2>
                <button
                  type="button"
                  onClick={() => onNavigate('discover')}
                  className="text-xs text-sky-400 hover:text-sky-300"
                >
                  Explore all
                </button>
              </div>
              <div className="mt-4 space-y-4">
                {(Object.keys(TRACK_META) as CareerTrackId[]).map((trackId) => {
                  const meta = TRACK_META[trackId];
                  const count = stats.byTrack[trackId];
                  const pct = stats.totalActive > 0 ? Math.round((count / stats.totalActive) * 100) : 0;
                  return (
                    <div key={trackId}>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-200">{meta.label}</span>
                        <span className="font-mono text-slate-400">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-800/90">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{ width: `${pct}%`, backgroundColor: meta.colorHex }}
                        />
                      </div>
                      <p className="mt-1 text-[11px] text-slate-500">{meta.description}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* By Country */}
            <div className="card-base p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-100">Active Jobs by Country (Top 8)</h2>
                <button
                  type="button"
                  onClick={() => onNavigate('countries')}
                  className="text-xs text-sky-400 hover:text-sky-300"
                >
                  Country intel
                </button>
              </div>
              <div className="mt-4 space-y-2.5">
                {stats.topCountries.map(([country, count]) => (
                  <div key={country} className="flex items-center gap-3 text-xs">
                    <span className="w-32 shrink-0 truncate font-medium text-slate-300" title={country}>
                      {country}
                    </span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-800/90">
                      <div
                        className="h-full rounded-full bg-sky-400/80"
                        style={{ width: `${Math.round((count / maxCountryCount) * 100)}%` }}
                      />
                    </div>
                    <span className="w-8 shrink-0 text-right font-mono text-slate-400">{count}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Recently Added + Activity / Reminders */}
          <section className="grid gap-4 lg:grid-cols-3">
            <div className="card-base p-5 lg:col-span-2">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-100">Recently Added Jobs</h2>
                <button
                  type="button"
                  onClick={() => onNavigate('discover')}
                  className="inline-flex items-center gap-1 text-xs text-sky-400 hover:text-sky-300"
                >
                  Discover Jobs <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="mt-3 divide-y divide-slate-800/80">
                {stats.recentJobs.map((job) => (
                  <button
                    key={job.id}
                    type="button"
                    onClick={() => onSelectJob(job)}
                    className="flex w-full flex-col gap-2 py-3 text-left transition hover:bg-surface-850/40 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-slate-100">{job.title}</div>
                      <div className="mt-0.5 text-xs text-slate-400">
                        {job.company} · {job.country} · {relativeDate(job.postingDate)}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <TrackBadge track={job.careerTrack} />
                      <MatchBadge category={job.match.category} score={job.match.score} />
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              {/* Follow-up Reminders */}
              <div className="card-base p-5">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                  <CalendarClock className="h-4 w-4 text-amber-400" />
                  Follow-up Reminders
                </div>
                {stats.followUps.length === 0 ? (
                  <p className="mt-3 text-xs text-slate-400">
                    No follow-up dates scheduled. Add one inside any job’s tracking drawer.
                  </p>
                ) : (
                  <div className="mt-3 space-y-2.5">
                    {stats.followUps.map(({ app, job, overdue }) => (
                      <button
                        key={app.jobId}
                        type="button"
                        onClick={() => onSelectJob(job)}
                        className="flex w-full items-start justify-between gap-2 rounded-lg border border-slate-800 bg-surface-950/60 p-2.5 text-left hover:border-slate-700"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-xs font-medium text-slate-100">{job.title}</div>
                          <div className="truncate text-[11px] text-slate-400">{job.company}</div>
                        </div>
                        <span
                          className={`shrink-0 inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10px] ${
                            overdue
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-slate-800 text-slate-300'
                          }`}
                        >
                          {overdue && <AlertTriangle className="h-3 w-3" />}
                          {formatDate(app.followUpDate)}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Recent Application Activity */}
              <div className="card-base p-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-slate-100">Recent Activity</h2>
                  <button
                    type="button"
                    onClick={() => onNavigate('applications')}
                    className="text-xs text-sky-400 hover:text-sky-300"
                  >
                    Tracker
                  </button>
                </div>
                {stats.recentActivity.length === 0 ? (
                  <p className="mt-3 text-xs text-slate-400">
                    No tracked activity yet. Save a job or update its status to track progress here.
                  </p>
                ) : (
                  <div className="mt-3 space-y-2.5">
                    {stats.recentActivity.map(({ app, job }) => (
                      <button
                        key={app.jobId}
                        type="button"
                        onClick={() => onSelectJob(job)}
                        className="flex w-full items-center justify-between gap-2 text-left text-xs hover:text-sky-300"
                      >
                        <div className="min-w-0">
                          <div className="truncate font-medium text-slate-200">{job.title}</div>
                          <div className="truncate text-[11px] text-slate-500">{job.company}</div>
                        </div>
                        <StatusBadge status={app.status} />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
