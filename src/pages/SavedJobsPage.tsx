import { useMemo } from 'react';
import { Bookmark } from 'lucide-react';
import type { ApplicationRecord, Job, PageId } from '../types/index.ts';
import { JobCard } from '../components/JobCard.tsx';
import { EmptyState } from '../components/ui.tsx';

interface SavedJobsPageProps {
  jobs: Job[];
  applications: Record<string, ApplicationRecord>;
  onSelectJob: (job: Job) => void;
  onToggleSave: (jobId: string) => void;
  onNavigate: (page: PageId) => void;
}

export function SavedJobsPage({
  jobs,
  applications,
  onSelectJob,
  onToggleSave,
  onNavigate,
}: SavedJobsPageProps) {
  const savedJobs = useMemo(
    () =>
      jobs
        .filter((j) => applications[j.id]?.saved)
        .sort((a, b) => {
          const da = new Date(applications[a.id]?.updatedAt ?? 0).getTime();
          const db = new Date(applications[b.id]?.updatedAt ?? 0).getTime();
          return db - da;
        }),
    [jobs, applications]
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between px-1">
        <p className="text-sm text-slate-400">
          <strong className="font-mono text-slate-100">{savedJobs.length}</strong> saved job
          {savedJobs.length === 1 ? '' : 's'} stored in this browser.
        </p>
      </div>

      {savedJobs.length === 0 ? (
        <EmptyState
          icon={<Bookmark className="h-6 w-6" />}
          title="No saved jobs yet"
          description="Click the bookmark icon on any role in Discover Jobs to shortlist opportunities for closer review and application tracking."
          action={
            <button type="button" onClick={() => onNavigate('discover')} className="btn-primary">
              Browse Discover Jobs
            </button>
          }
        />
      ) : (
        <div className="space-y-3">
          {savedJobs.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              application={applications[job.id]}
              onSelect={onSelectJob}
              onToggleSave={onToggleSave}
            />
          ))}
        </div>
      )}
    </div>
  );
}
