import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Briefcase,
  CalendarClock,
  ExternalLink,
  HardDrive,
  Search,
  Trash2,
} from 'lucide-react';
import type { ApplicationRecord, ApplicationStatus, Job } from '../types/index.ts';
import { formatDate } from '../utils/format.ts';
import { EmptyState, MatchBadge, StatusBadge, TrackBadge } from '../components/ui.tsx';

const STATUS_LIST: Array<'ALL' | ApplicationStatus> = [
  'ALL',
  'Interested',
  'Saved',
  'Applied',
  'Interview',
  'Rejected',
  'Closed',
];

interface ApplicationsPageProps {
  jobs: Job[];
  applications: Record<string, ApplicationRecord>;
  onSelectJob: (job: Job) => void;
  onUpdateStatus: (jobId: string, status: ApplicationStatus) => void;
  onDeleteApplication: (jobId: string) => void;
}

export function ApplicationsPage({
  jobs,
  applications,
  onSelectJob,
  onUpdateStatus,
  onDeleteApplication,
}: ApplicationsPageProps) {
  const [statusFilter, setStatusFilter] = useState<'ALL' | ApplicationStatus>('ALL');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'app_date' | 'updated' | 'follow_up'>('updated');

  const todayStr = new Date().toISOString().slice(0, 10);

  const trackedRows = useMemo(() => {
    const jobMap = new Map<string, Job>(jobs.map((j) => [j.id, j]));
    return Object.values(applications)
      .map((app) => ({ app, job: jobMap.get(app.jobId) }))
      .filter((item): item is { app: ApplicationRecord; job: Job } => Boolean(item.job))
      .filter(({ app, job }) => {
        if (statusFilter !== 'ALL' && app.status !== statusFilter) return false;
        if (search.trim()) {
          const q = search.trim().toLowerCase();
          const hay = `${job.title} ${job.company} ${job.country} ${app.recruiterName ?? ''} ${app.notes ?? ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'app_date') {
          return (b.app.applicationDate ?? '').localeCompare(a.app.applicationDate ?? '');
        }
        if (sortBy === 'follow_up') {
          const fa = a.app.followUpDate || '9999-99-99';
          const fb = b.app.followUpDate || '9999-99-99';
          return fa.localeCompare(fb);
        }
        return new Date(b.app.updatedAt).getTime() - new Date(a.app.updatedAt).getTime();
      });
  }, [jobs, applications, statusFilter, search, sortBy]);

  const counts = useMemo(() => {
    const res: Record<string, number> = { ALL: 0 };
    Object.values(applications).forEach((a) => {
      if (!jobs.some((j) => j.id === a.jobId)) return;
      res.ALL = (res.ALL ?? 0) + 1;
      res[a.status] = (res[a.status] ?? 0) + 1;
    });
    return res;
  }, [applications, jobs]);

  const dueFollowUps = trackedRows.filter(
    ({ app }) => app.followUpDate && app.followUpDate <= todayStr && app.status !== 'Rejected' && app.status !== 'Closed'
  );

  return (
    <div className="space-y-4">
      {/* Local storage honesty notice */}
      <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/5 px-4 py-3 text-xs text-amber-200/90">
        <HardDrive className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
        <p>
          Application records are stored locally in <strong>this browser’s localStorage</strong> and do not sync automatically across devices. Use <strong>Settings → Export Backup</strong> regularly to keep a JSON copy. All applications must be reviewed and submitted manually on the employer’s website.
        </p>
      </div>

      {/* Follow-up alert */}
      {dueFollowUps.length > 0 && (
        <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-3 text-xs text-sky-200">
          <div className="flex items-center gap-2 font-semibold">
            <CalendarClock className="h-4 w-4 text-sky-400" />
            {dueFollowUps.length} follow-up{dueFollowUps.length > 1 ? 's' : ''} due or overdue
          </div>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {dueFollowUps.map(({ app, job }) => (
              <button
                key={app.jobId}
                type="button"
                onClick={() => onSelectJob(job)}
                className="inline-flex items-center gap-1 rounded-md border border-sky-500/30 bg-surface-900 px-2 py-1 text-[11px] text-slate-200 hover:border-sky-400"
              >
                <AlertTriangle className="h-3 w-3 text-amber-400" />
                {job.company} — {job.title} ({formatDate(app.followUpDate)})
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Status filter pills */}
      <div className="flex flex-wrap gap-2">
        {STATUS_LIST.map((st) => {
          const active = statusFilter === st;
          return (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                active
                  ? 'border-sky-500/40 bg-sky-500/15 text-sky-300'
                  : 'border-slate-800 bg-surface-900 text-slate-400 hover:border-slate-700 hover:text-slate-200'
              }`}
            >
              {st === 'ALL' ? 'All' : st}
              <span className="ml-1.5 font-mono opacity-75">{counts[st] ?? 0}</span>
            </button>
          );
        })}
      </div>

      {/* Search & sort */}
      <div className="card-base flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search company, role, recruiter or notes..."
            className="input-base pl-9"
          />
        </div>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'app_date' | 'updated' | 'follow_up')}
          className="select-base sm:w-52"
        >
          <option value="updated">Sort: Last Updated</option>
          <option value="app_date">Sort: Application Date</option>
          <option value="follow_up">Sort: Follow-up Date</option>
        </select>
      </div>

      {/* Table / Cards */}
      {trackedRows.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="h-6 w-6" />}
          title="No tracked applications match this view"
          description="Open any job in Discover Jobs to set its status (Interested, Saved, Applied, Interview), record dates, recruiter contact, CV version and notes."
        />
      ) : (
        <div className="card-base overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead className="border-b border-slate-800 bg-surface-950/60 text-[11px] uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-medium">Role & Company</th>
                  <th className="px-4 py-3 font-medium">Track / Match</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Applied</th>
                  <th className="px-4 py-3 font-medium">Follow-up</th>
                  <th className="px-4 py-3 font-medium">Resume / Contact</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {trackedRows.map(({ app, job }) => {
                  const isDue =
                    app.followUpDate &&
                    app.followUpDate <= todayStr &&
                    app.status !== 'Rejected' &&
                    app.status !== 'Closed';
                  return (
                    <tr
                      key={app.jobId}
                      className="transition hover:bg-surface-850/60"
                    >
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => onSelectJob(job)}
                          className="text-left"
                        >
                          <div className="font-semibold text-slate-100 hover:text-sky-300">
                            {job.title}
                          </div>
                          <div className="mt-0.5 text-slate-400">
                            {job.company} · {job.country}
                          </div>
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col items-start gap-1">
                          <TrackBadge track={job.careerTrack} />
                          <MatchBadge category={job.match.category} score={job.match.score} />
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col items-start gap-1.5">
                          <StatusBadge status={app.status} />
                          <select
                            value={app.status}
                            onChange={(e) => onUpdateStatus(job.id, e.target.value as ApplicationStatus)}
                            className="rounded border border-slate-700 bg-surface-950 px-1.5 py-0.5 text-[11px] text-slate-300 focus:border-sky-500 focus:outline-none"
                            aria-label={`Update status for ${job.title}`}
                          >
                            {['New', 'Interested', 'Saved', 'Applied', 'Interview', 'Rejected', 'Closed'].map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-300">
                        {app.applicationDate ? formatDate(app.applicationDate) : '—'}
                      </td>
                      <td className="px-4 py-3 font-mono">
                        {app.followUpDate ? (
                          <span className={isDue ? 'font-semibold text-amber-300' : 'text-slate-300'}>
                            {formatDate(app.followUpDate)}
                          </span>
                        ) : (
                          <span className="text-slate-500">—</span>
                        )}
                      </td>
                      <td className="max-w-[210px] px-4 py-3 text-slate-400">
                        {app.resumeFileName && (
                          <div className="truncate font-mono text-[11px] text-sky-300" title={app.resumeFileName}>
                            {app.resumeFileName}
                          </div>
                        )}
                        {app.cvVersion && <div className="truncate text-slate-200">{app.cvVersion}</div>}
                        {app.recruiterName && <div className="truncate">{app.recruiterName}</div>}
                        {!app.resumeFileName && !app.cvVersion && !app.recruiterName && '—'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <a
                            href={job.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded border border-slate-700 p-1.5 text-slate-300 hover:border-sky-500 hover:text-sky-300"
                            title="Open original posting"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`Remove tracking entry for "${job.title}"?`)) {
                                onDeleteApplication(job.id);
                              }
                            }}
                            className="rounded border border-slate-700 p-1.5 text-slate-400 hover:border-rose-500/50 hover:text-rose-300"
                            title="Delete tracking entry"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
