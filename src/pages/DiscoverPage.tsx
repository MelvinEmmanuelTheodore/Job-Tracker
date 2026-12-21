import { useEffect, useMemo, useState } from 'react';
import { Filter, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import type { ApplicationRecord, Job, JobFilters } from '../types/index.ts';
import { TRACK_META } from '../config/defaultProfile.ts';
import { DEFAULT_FILTERS } from '../services/storage.ts';
import { daysAgo } from '../utils/format.ts';
import { JobCard } from '../components/JobCard.tsx';
import { EmptyState } from '../components/ui.tsx';

interface DiscoverPageProps {
  jobs: Job[];
  applications: Record<string, ApplicationRecord>;
  filters: JobFilters;
  onChangeFilters: (filters: JobFilters) => void;
  onSelectJob: (job: Job) => void;
  onToggleSave: (jobId: string) => void;
  onOpenManualJob: () => void;
}

const PAGE_SIZE = 20;

export function DiscoverPage({
  jobs,
  applications,
  filters,
  onChangeFilters,
  onSelectJob,
  onToggleSave,
  onOpenManualJob,
}: DiscoverPageProps) {
  const [showFilters, setShowFilters] = useState(true);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [filters]);

  const countryOptions = useMemo(
    () => Array.from(new Set(jobs.map((j) => j.country))).filter(Boolean).sort(),
    [jobs]
  );

  const regionOptions = useMemo(
    () => Array.from(new Set(jobs.map((j) => j.region))).filter(Boolean).sort(),
    [jobs]
  );

  const filtered = useMemo(() => {
    const q = filters.search.trim().toLowerCase();

    const list = jobs.filter((job) => {
      if (q) {
        const hay = `${job.title} ${job.company} ${job.country} ${job.city} ${job.description} ${job.requiredSkills.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (filters.country !== 'ALL' && job.country !== filters.country) return false;
      if (filters.region !== 'ALL' && job.region !== filters.region) return false;
      if (filters.track !== 'ALL' && job.careerTrack !== filters.track) return false;
      if (filters.matchCategory !== 'ALL' && job.match.category !== filters.matchCategory) return false;
      if (filters.workPermit !== 'ALL' && job.workPermitStatus !== filters.workPermit) return false;

      if (filters.experience !== 'ALL') {
        const y = job.requiredExperienceYears;
        if (filters.experience === '0-2' && (y === null || y > 2)) return false;
        if (filters.experience === '3-6' && (y === null || y < 3 || y > 6)) return false;
        if (filters.experience === '7+' && (y === null || y < 7)) return false;
        if (filters.experience === 'unspecified' && y !== null) return false;
      }

      if (filters.language !== 'ALL') {
        const local = job.localLanguageRequirement.toLowerCase();
        if (filters.language === 'english_friendly') {
          if (local.includes('likely required')) return false;
        } else if (filters.language === 'local_required') {
          if (!local.includes('likely required')) return false;
        }
      }

      if (filters.postingDate !== 'ALL') {
        const d = daysAgo(job.postingDate);
        const maxDays = Number.parseInt(filters.postingDate, 10);
        if (d === null || d > maxDays) return false;
      }

      if (filters.applicationStatus !== 'ALL') {
        const app = applications[job.id];
        if (filters.applicationStatus === 'UNTRACKED') {
          if (app && app.status !== 'New') return false;
        } else if (filters.applicationStatus === 'SAVED') {
          if (!app?.saved) return false;
        } else if (app?.status !== filters.applicationStatus) {
          return false;
        }
      }

      return true;
    });

    list.sort((a, b) => {
      if (filters.sortBy === 'newest') {
        const da = a.postingDate ? new Date(a.postingDate).getTime() : 0;
        const db = b.postingDate ? new Date(b.postingDate).getTime() : 0;
        return db - da;
      }
      if (filters.sortBy === 'company_asc') {
        return a.company.localeCompare(b.company);
      }
      // default match_desc
      if (a.status === 'active' && b.status !== 'active') return -1;
      if (b.status === 'active' && a.status !== 'active') return 1;
      return b.match.score - a.match.score;
    });

    return list;
  }, [jobs, applications, filters]);

  const activeFilterCount = useMemo(() => {
    let n = 0;
    if (filters.country !== 'ALL') n++;
    if (filters.region !== 'ALL') n++;
    if (filters.track !== 'ALL') n++;
    if (filters.matchCategory !== 'ALL') n++;
    if (filters.experience !== 'ALL') n++;
    if (filters.language !== 'ALL') n++;
    if (filters.workPermit !== 'ALL') n++;
    if (filters.postingDate !== 'ALL') n++;
    if (filters.applicationStatus !== 'ALL') n++;
    return n;
  }, [filters]);

  const update = <K extends keyof JobFilters>(key: K, value: JobFilters[K]) => {
    onChangeFilters({ ...filters, [key]: value });
  };

  const visibleJobs = filtered.slice(0, visibleCount);

  return (
    <div className="space-y-4">
      {/* Search + controls bar */}
      <div className="card-base p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => update('search', e.target.value)}
              placeholder="Search title, company, SolidWorks, CATIA, automotive, project..."
              className="input-base pl-9"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={filters.sortBy}
              onChange={(e) => update('sortBy', e.target.value as JobFilters['sortBy'])}
              className="select-base w-auto"
              aria-label="Sort jobs"
            >
              <option value="match_desc">Sort: Best Match</option>
              <option value="newest">Sort: Newest</option>
              <option value="company_asc">Sort: Company (A–Z)</option>
            </select>

            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              className="btn-secondary text-xs sm:text-sm"
            >
              <SlidersHorizontal className="h-4 w-4" />
              Filters
              {activeFilterCount > 0 && (
                <span className="rounded bg-sky-500/20 px-1.5 py-0.5 font-mono text-[11px] text-sky-300">
                  {activeFilterCount}
                </span>
              )}
            </button>

            {(activeFilterCount > 0 || filters.search) && (
              <button
                type="button"
                onClick={() => onChangeFilters(DEFAULT_FILTERS)}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-xs text-slate-400 hover:bg-surface-800 hover:text-slate-200"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Filter grid */}
        {showFilters && (
          <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-800/80 pt-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            <div>
              <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Career Track
              </label>
              <select value={filters.track} onChange={(e) => update('track', e.target.value)} className="select-base">
                <option value="ALL">All Tracks</option>
                {Object.values(TRACK_META).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.shortLabel}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Match Category
              </label>
              <select
                value={filters.matchCategory}
                onChange={(e) => update('matchCategory', e.target.value)}
                className="select-base"
              >
                <option value="ALL">All Matches</option>
                <option value="Strong Match">Strong Match (70+)</option>
                <option value="Possible Match">Possible Match (50–69)</option>
                <option value="Low Match">Low Match (&lt;50)</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Region
              </label>
              <select value={filters.region} onChange={(e) => update('region', e.target.value)} className="select-base">
                <option value="ALL">All Regions</option>
                {regionOptions.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Country
              </label>
              <select value={filters.country} onChange={(e) => update('country', e.target.value)} className="select-base">
                <option value="ALL">All Countries</option>
                {countryOptions.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Experience Required
              </label>
              <select
                value={filters.experience}
                onChange={(e) => update('experience', e.target.value)}
                className="select-base"
              >
                <option value="ALL">Any</option>
                <option value="0-2">0–2 years</option>
                <option value="3-6">3–6 years (Sweet spot)</option>
                <option value="7+">7+ years</option>
                <option value="unspecified">Not specified</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Language
              </label>
              <select
                value={filters.language}
                onChange={(e) => update('language', e.target.value)}
                className="select-base"
              >
                <option value="ALL">Any</option>
                <option value="english_friendly">No mandatory local language flagged</option>
                <option value="local_required">Local language likely required</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Work Permit
              </label>
              <select
                value={filters.workPermit}
                onChange={(e) => update('workPermit', e.target.value)}
                className="select-base"
              >
                <option value="ALL">Any</option>
                <option value="Sponsorship explicitly offered">Sponsorship explicitly offered</option>
                <option value="Sponsorship potentially available">Sponsorship potentially available</option>
                <option value="Existing work authorisation required">Existing auth required</option>
                <option value="Not specified">Not specified</option>
                <option value="Not verified">Not verified</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Posted Within
              </label>
              <select
                value={filters.postingDate}
                onChange={(e) => update('postingDate', e.target.value)}
                className="select-base"
              >
                <option value="ALL">Any time</option>
                <option value="7">Last 7 days</option>
                <option value="14">Last 14 days</option>
                <option value="30">Last 30 days</option>
                <option value="90">Last 90 days</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Application Status
              </label>
              <select
                value={filters.applicationStatus}
                onChange={(e) => update('applicationStatus', e.target.value)}
                className="select-base"
              >
                <option value="ALL">All</option>
                <option value="UNTRACKED">Not tracked yet</option>
                <option value="SAVED">Bookmarked / Saved</option>
                <option value="Interested">Interested</option>
                <option value="Applied">Applied</option>
                <option value="Interview">Interview</option>
                <option value="Rejected">Rejected</option>
                <option value="Closed">Closed</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Results summary */}
      <div className="flex items-center justify-between px-1 text-xs text-slate-400">
        <span>
          Showing <strong className="font-mono text-slate-200">{visibleJobs.length}</strong> of{' '}
          <strong className="font-mono text-slate-200">{filtered.length}</strong> matching jobs
          {filtered.length !== jobs.length && ` (${jobs.length} total)`}
        </span>
      </div>

      {/* Job list */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<Filter className="h-6 w-6" />}
          title={jobs.length === 0 ? 'No jobs collected yet' : 'No matching jobs for current filters'}
          description={
            jobs.length === 0
              ? 'Run the daily collector or add a job manually to start discovering and scoring roles.'
              : 'Try broadening your search keywords, resetting filters, or adding a role manually.'
          }
          action={
            jobs.length === 0 ? (
              <button type="button" onClick={onOpenManualJob} className="btn-primary">
                Add Manual Job
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onChangeFilters(DEFAULT_FILTERS)}
                className="btn-secondary"
              >
                Reset All Filters
              </button>
            )
          }
        />
      ) : (
        <div className="space-y-3">
          {visibleJobs.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              application={applications[job.id]}
              onSelect={onSelectJob}
              onToggleSave={onToggleSave}
            />
          ))}

          {visibleCount < filtered.length && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                className="btn-secondary"
              >
                Load More ({filtered.length - visibleCount} remaining)
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
