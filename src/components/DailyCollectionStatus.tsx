import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  History,
  Loader2,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import type { CollectionMetadata, CollectionRunStatus } from '../types/index.ts';
import { formatIST, getNextScheduledRunIST, hoursSince, isCollectionOverdue } from '../utils/format.ts';

const WORKFLOW_FALLBACK_URL =
  'https://github.com/MelvinEmmanuelTheodore/Job-Tracker/actions/workflows/collect-jobs.yml';

function deriveStatus(metadata: CollectionMetadata | null): {
  status: CollectionRunStatus;
  label: string;
  badgeClass: string;
  overdue: boolean;
  automationVerified: boolean;
} {
  if (!metadata || !metadata.lastSuccessfulAt) {
    return {
      status: 'not_verified',
      label: 'Not verified',
      badgeClass: 'border-slate-600 bg-slate-800 text-slate-300',
      overdue: false,
      automationVerified: false,
    };
  }

  const overdue = isCollectionOverdue(metadata.lastSuccessfulAt, 36);
  const automationVerified = Boolean(metadata.lastVerifiedGithubActionRunAt);

  if (metadata.lastRunStatus === 'running') {
    return {
      status: 'running',
      label: 'Running',
      badgeClass: 'border-sky-500/40 bg-sky-500/15 text-sky-300',
      overdue,
      automationVerified,
    };
  }

  if (metadata.lastRunStatus === 'failed') {
    return {
      status: 'failed',
      label: 'Failed',
      badgeClass: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
      overdue,
      automationVerified,
    };
  }

  if (overdue) {
    return {
      status: 'overdue',
      label: 'Overdue (>36h)',
      badgeClass: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
      overdue: true,
      automationVerified,
    };
  }

  // Distinguish unverified GitHub Actions automation from verified daily automation
  if (!automationVerified) {
    return {
      status: 'not_verified',
      label: 'Not verified (GH Actions pending)',
      badgeClass: 'border-amber-500/35 bg-amber-500/10 text-amber-300',
      overdue: false,
      automationVerified: false,
    };
  }

  return {
    status: 'successful',
    label: 'Successful',
    badgeClass: 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300',
    overdue: false,
    automationVerified: true,
  };
}

export function DailyCollectionStatus({
  metadata,
  totalActiveJobs,
}: {
  metadata: CollectionMetadata | null;
  totalActiveJobs: number;
}) {
  const { status, label, badgeClass, overdue, automationVerified } = deriveStatus(metadata);
  const workflowUrl = metadata?.githubWorkflowUrl || WORKFLOW_FALLBACK_URL;
  const ageHrs = hoursSince(metadata?.lastSuccessfulAt);
  const history = metadata?.history ?? [];

  const sourcesOk =
    metadata?.sourcesSucceededCount ??
    (metadata?.sources ?? []).filter((s) => s.status === 'success').length;
  const sourcesFailed = metadata?.failedSourcesCount ?? 0;

  const updatedCount = metadata?.updatedJobsCount ?? 0;
  const unchangedCount = metadata?.unchangedJobsCount ?? 0;
  const closedCount = metadata?.expiredOrClosedCount ?? 0;
  const newCount = metadata?.newJobsAdded ?? 0;

  const StatusIcon =
    status === 'successful'
      ? CheckCircle2
      : status === 'failed'
      ? XCircle
      : status === 'running'
      ? Loader2
      : status === 'overdue'
      ? AlertTriangle
      : ShieldAlert;

  return (
    <section className="card-base p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-sm font-semibold text-slate-100 sm:text-base">
              Daily Collection Status
            </h2>
            <span
              className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium ${badgeClass}`}
            >
              <StatusIcon className={`h-3.5 w-3.5 ${status === 'running' ? 'animate-spin' : ''}`} />
              {label}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Last successful collection:{' '}
            <strong className="text-slate-200">{formatIST(metadata?.lastSuccessfulAt)}</strong>
            {ageHrs !== null && (
              <span className="ml-1 text-slate-500">({ageHrs.toFixed(1)}h ago)</span>
            )}
            {' · '}
            Next scheduled: <strong className="text-slate-200">{getNextScheduledRunIST()}</strong>{' '}
            <span className="text-slate-500">(~10:30 AM IST / 05:00 UTC)</span>
          </p>
        </div>

        <a
          href={workflowUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-secondary shrink-0 text-xs"
        >
          <span>GitHub Actions History</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      {/* Overdue >36h warning */}
      {overdue && (
        <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <p>
            <strong>Collection overdue:</strong> The last successful collection is more than 36 hours old. Check the GitHub Actions workflow history to diagnose failures or trigger a manual refresh.
          </p>
        </div>
      )}

      {/* Honest automation verification banner */}
      {!automationVerified && (
        <div className="mt-3 flex items-start gap-2 rounded-lg border border-slate-700 bg-surface-950/80 px-3.5 py-2.5 text-xs text-slate-300">
          <Clock className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
          <p>
            <strong>GitHub Actions automation: Not verified yet.</strong> Current data came from a{' '}
            {metadata?.lastRunExecutionSource === 'local' ? 'local' : 'prior'} collection run. Run{' '}
            <strong>Collect Jobs (Daily)</strong> once in GitHub Actions to verify end-to-end automated execution, commit, and deployment.
          </p>
        </div>
      )}

      {/* Failed latest run warning */}
      {status === 'failed' && (
        <div className="mt-3 flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
          <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <p>
            <strong>Latest collection failed.</strong> Previous successful data and timestamp ({formatIST(metadata?.lastSuccessfulAt)}) were preserved untouched.
          </p>
        </div>
      )}

      {/* Successful 0-new-jobs reassurance */}
      {metadata?.lastRunStatus === 'successful' && newCount === 0 && (
        <div className="mt-3 rounded-lg border border-emerald-500/25 bg-emerald-500/5 px-3.5 py-2 text-xs text-emerald-200">
          Latest run succeeded cleanly with <strong>0 new jobs discovered</strong> — existing job timestamps were refreshed (this is not a failure).
        </div>
      )}

      {/* 10 transparent metrics grid */}
      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: 'Active Jobs', value: totalActiveJobs, tone: 'text-slate-100' },
          { label: 'New (Latest Run)', value: newCount, tone: 'text-emerald-300' },
          { label: 'Updated', value: updatedCount, tone: 'text-sky-300' },
          { label: 'Unchanged', value: unchangedCount, tone: 'text-slate-300' },
          { label: 'Closed / Expired', value: closedCount, tone: 'text-amber-300' },
          {
            label: 'Sources OK / Err',
            value: `${sourcesOk} / ${sourcesFailed}`,
            tone: sourcesFailed > 0 ? 'text-amber-300' : 'text-emerald-300',
          },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-lg border border-slate-800/90 bg-surface-950/70 px-3 py-2.5"
          >
            <div className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
              {item.label}
            </div>
            <div className={`mt-1 font-mono text-base font-semibold tabular-nums ${item.tone}`}>
              {item.value}
            </div>
          </div>
        ))}
      </div>

      {/* Collection History */}
      {history.length > 0 && (
        <div className="mt-4 border-t border-slate-800/80 pt-3.5">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-300">
            <History className="h-3.5 w-3.5 text-sky-400" />
            Recent Collection History (Last {Math.min(history.length, 7)} runs)
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-[11px]">
              <thead className="border-b border-slate-800/80 text-slate-500">
                <tr>
                  <th className="py-1.5 pr-3 font-medium">Finished (IST)</th>
                  <th className="py-1.5 pr-3 font-medium">Origin</th>
                  <th className="py-1.5 pr-3 font-medium">Status</th>
                  <th className="py-1.5 pr-3 font-medium">Active</th>
                  <th className="py-1.5 pr-3 font-medium">New</th>
                  <th className="py-1.5 pr-3 font-medium">Updated</th>
                  <th className="py-1.5 pr-3 font-medium">Unchanged</th>
                  <th className="py-1.5 pr-3 font-medium">Closed</th>
                  <th className="py-1.5 font-medium">Sources</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50 text-slate-300">
                {history.slice(0, 7).map((r) => (
                  <tr key={r.runId + r.finishedAt}>
                    <td className="py-1.5 pr-3 font-mono text-slate-200">{formatIST(r.finishedAt)}</td>
                    <td className="py-1.5 pr-3">
                      {r.githubRunUrl ? (
                        <a
                          href={r.githubRunUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sky-400 hover:underline"
                        >
                          GH Actions ({r.triggerEvent})
                        </a>
                      ) : (
                        <span className="text-slate-400">
                          {r.executionSource === 'github_actions'
                            ? `GH Actions (${r.triggerEvent})`
                            : 'Local run'}
                        </span>
                      )}
                    </td>
                    <td className="py-1.5 pr-3">
                      <span
                        className={
                          r.status === 'successful' ? 'text-emerald-300' : 'text-rose-300'
                        }
                      >
                        {r.status === 'successful' ? 'Successful' : 'Failed'}
                      </span>
                    </td>
                    <td className="py-1.5 pr-3 font-mono">{r.totalActiveJobs}</td>
                    <td className="py-1.5 pr-3 font-mono text-emerald-300">+{r.newJobs}</td>
                    <td className="py-1.5 pr-3 font-mono text-sky-300">{r.updatedJobs}</td>
                    <td className="py-1.5 pr-3 font-mono text-slate-400">{r.unchangedJobs}</td>
                    <td className="py-1.5 pr-3 font-mono text-amber-300">{r.closedOrExpiredJobs}</td>
                    <td className="py-1.5 font-mono">
                      {r.sourcesSucceeded} ok / {r.sourcesFailed} err
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}

