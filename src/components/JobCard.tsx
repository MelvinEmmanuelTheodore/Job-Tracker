import {
  Bookmark,
  BookmarkCheck,
  Building2,
  Calendar,
  Clock,
  ExternalLink,
  MapPin,
} from 'lucide-react';
import type { ApplicationRecord, Job } from '../types/index.ts';
import { relativeDate } from '../utils/format.ts';
import {
  ConfidenceBadge,
  LocationPriorityBadge,
  MatchBadge,
  ScoreRing,
  StatusBadge,
  TrackBadge,
  WorkPermitBadge,
} from './ui.tsx';

interface JobCardProps {
  job: Job;
  application?: ApplicationRecord;
  onSelect: (job: Job) => void;
  onToggleSave: (jobId: string) => void;
}

export function JobCard({ job, application, onSelect, onToggleSave }: JobCardProps) {
  const isSaved = Boolean(application?.saved);

  return (
    <article
      className="card-base group cursor-pointer p-4 transition hover:border-slate-700 hover:bg-surface-850/80 sm:p-5"
      onClick={() => onSelect(job)}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 flex-1 items-start gap-3.5">
          <div className="hidden sm:block">
            <ScoreRing score={job.match.score} category={job.match.category} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-semibold text-slate-50 transition group-hover:text-sky-300">
                {job.title}
              </h3>
              {job.isManual && (
                <span className="rounded border border-purple-500/30 bg-purple-500/15 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-purple-300">
                  Manual
                </span>
              )}
              {job.isSample && (
                <span className="rounded border border-amber-500/40 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-amber-300">
                  Sample
                </span>
              )}
              {job.status === 'closed' && (
                <span className="rounded border border-slate-700 bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium uppercase text-slate-400">
                  Closed
                </span>
              )}
            </div>

            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1 font-medium text-slate-200">
                <Building2 className="h-3.5 w-3.5 text-slate-400" />
                {job.company}
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-slate-500" />
                {job.city !== 'Not specified' ? `${job.city}, ` : ''}
                {job.country}
                {job.workArrangement !== 'Not specified' ? ` · ${job.workArrangement}` : ''}
              </span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-slate-500" />
                {relativeDate(job.postingDate)}
              </span>
              {job.requiredExperience !== 'Not specified' && (
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-slate-500" />
                  {job.requiredExperience}
                </span>
              )}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <TrackBadge track={job.careerTrack} />
              <MatchBadge category={job.match.category} score={job.match.score} />
              {job.locationPriority !== undefined && job.locationAdjustment !== undefined && (
                <LocationPriorityBadge
                  priority={job.locationPriority}
                  adjustment={job.locationAdjustment}
                />
              )}
              {job.match.confidence === 'low' && (
                <ConfidenceBadge confidence="low" reason={job.match.confidenceReason} />
              )}
              <WorkPermitBadge status={job.workPermitStatus} />
              {application && application.status !== 'New' && (
                <StatusBadge status={application.status} />
              )}
            </div>
            {job.discoveryScore !== undefined && (
              <div className="mt-1.5 text-[11px] text-slate-500">
                Career Fit: <span className="font-mono text-slate-300">{job.match.score}</span>
                {' · '}
                Discovery Rank: <span className="font-mono text-sky-300">{job.discoveryScore}</span>
                {job.salaryRange !== 'Not specified' && (
                  <>
                    {' · '}
                    <span className="text-emerald-300/90">{job.salaryRange}</span>
                  </>
                )}
              </div>
            )}

            {(job.match.strengths[0] || job.match.gaps[0]) && (
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                {job.match.strengths[0] && (
                  <span className="truncate max-w-full text-emerald-300/90 sm:max-w-lg">
                    + {job.match.strengths[0]}
                  </span>
                )}
                {job.match.gaps[0] && (
                  <span className="truncate max-w-full text-amber-300/85 sm:max-w-lg">
                    ! {job.match.gaps[0]}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Actions */}
        <div
          className="flex shrink-0 flex-col items-end gap-2 sm:flex-row sm:items-center"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => onToggleSave(job.id)}
            className={`rounded-lg border p-2 transition ${
              isSaved
                ? 'border-sky-500/40 bg-sky-500/15 text-sky-300 hover:bg-sky-500/25'
                : 'border-slate-700/80 bg-surface-900 text-slate-400 hover:border-slate-600 hover:text-slate-100'
            }`}
            title={isSaved ? 'Remove from saved jobs' : 'Save job'}
            aria-label={isSaved ? 'Unsave job' : 'Save job'}
          >
            {isSaved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
          </button>

          <a
            href={job.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-surface-900 px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-sky-500/50 hover:text-sky-300"
            title="Open original job posting"
          >
            <span>Open</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </article>
  );
}
