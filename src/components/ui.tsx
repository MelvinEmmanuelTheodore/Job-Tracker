import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  HelpCircle,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
} from 'lucide-react';
import type {
  ApplicationStatus,
  CareerTrackId,
  LocationPriorityLevel,
  MatchCategory,
  ScoreConfidence,
  WorkPermitCategory,
} from '../types/index.ts';
import { TRACK_META } from '../config/defaultProfile.ts';

export function TrackBadge({ track }: { track: CareerTrackId }) {
  const meta = TRACK_META[track];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${meta.badgeClass}`}
      title={meta.label}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
      {meta.shortLabel}
    </span>
  );
}

export function MatchBadge({
  category,
  score,
}: {
  category: MatchCategory;
  score: number;
}) {
  const styles: Record<MatchCategory, string> = {
    'Strong Match': 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
    'Possible Match': 'bg-amber-500/15 text-amber-300 border-amber-500/35',
    'Low Match': 'bg-rose-500/15 text-rose-300 border-rose-500/35',
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-semibold tabular-nums whitespace-nowrap ${styles[category]}`}
    >
      <span className="font-mono">{score}</span>
      <span className="opacity-40">·</span>
      <span>{category}</span>
    </span>
  );
}

export function ScoreRing({ score, category }: { score: number; category: MatchCategory }) {
  const color =
    category === 'Strong Match'
      ? '#34d399'
      : category === 'Possible Match'
      ? '#fbbf24'
      : '#fb7185';
  const r = 20;
  const c = 2 * Math.PI * r;
  const offset = c - (Math.max(0, Math.min(100, score)) / 100) * c;

  return (
    <div className="relative flex h-12 w-12 shrink-0 items-center justify-center" aria-label={`Match score ${score} out of 100`}>
      <svg className="h-12 w-12 -rotate-90" viewBox="0 0 48 48">
        <circle cx="24" cy="24" r={r} fill="none" stroke="#1e293b" strokeWidth="4" />
        <circle
          cx="24"
          cy="24"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="4"
          strokeDasharray={c}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <span className="absolute font-mono text-xs font-semibold text-slate-100">{score}</span>
    </div>
  );
}

export function LocationPriorityBadge({
  priority,
  adjustment,
}: {
  priority: LocationPriorityLevel;
  adjustment: number;
}) {
  const styles: Record<LocationPriorityLevel, string> = {
    high: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
    standard: 'border-slate-700 bg-slate-800/70 text-slate-300',
    low: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  };
  const label =
    priority === 'high'
      ? 'High priority'
      : priority === 'low'
      ? 'Lower priority'
      : 'Standard priority';
  const sign = adjustment > 0 ? `+${adjustment}` : `${adjustment}`;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${styles[priority]}`}
      title="Location preference affects Discovery Ranking only — Career Fit Score is unchanged."
    >
      {label}
      <span className="font-mono opacity-80">({sign})</span>
    </span>
  );
}

export function ConfidenceBadge({
  confidence,
  reason,
}: {
  confidence: ScoreConfidence;
  reason?: string;
}) {
  const styles: Record<ScoreConfidence, string> = {
    high: 'border-slate-700 bg-slate-800/60 text-slate-300',
    medium: 'border-sky-500/25 bg-sky-500/10 text-sky-300',
    low: 'border-amber-500/35 bg-amber-500/15 text-amber-300',
  };
  const labels: Record<ScoreConfidence, string> = {
    high: 'High conf.',
    medium: 'Med conf.',
    low: 'Low conf. (incomplete JD)',
  };
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] whitespace-nowrap ${styles[confidence]}`}
      title={reason || labels[confidence]}
    >
      {labels[confidence]}
    </span>
  );
}

export function WorkPermitBadge({ status }: { status: WorkPermitCategory }) {
  switch (status) {
    case 'Work permit confirmed':
      return (
        <span className="inline-flex items-center gap-1 rounded-md border border-emerald-400/50 bg-emerald-500/20 px-2 py-0.5 text-xs font-medium text-emerald-200">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
          Permit confirmed
        </span>
      );
    case 'Sponsorship explicitly offered':
      return (
        <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-xs text-emerald-300">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
          Sponsorship offered
        </span>
      );
    case 'Sponsorship potentially available':
      return (
        <span className="inline-flex items-center gap-1 rounded-md border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-xs text-sky-300">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          Potentially available
        </span>
      );
    case 'Existing work authorisation required':
      return (
        <span className="inline-flex items-center gap-1 rounded-md border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-xs text-rose-300">
          <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
          Existing auth required
        </span>
      );
    case 'Not verified':
      return (
        <span className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800/70 px-2 py-0.5 text-xs text-slate-300">
          <HelpCircle className="h-3.5 w-3.5 shrink-0" />
          Not verified
        </span>
      );
    case 'Not specified':
    default:
      return (
        <span className="inline-flex items-center gap-1 rounded-md border border-slate-700/80 bg-slate-800/50 px-2 py-0.5 text-xs text-slate-400">
          <ShieldQuestion className="h-3.5 w-3.5 shrink-0" />
          Permit not specified
        </span>
      );
  }
}

export function StatusBadge({ status }: { status: ApplicationStatus }) {
  const map: Record<ApplicationStatus, string> = {
    New: 'bg-slate-800 text-slate-300 border-slate-700',
    Interested: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
    Saved: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    Applied: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    Interview: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    Rejected: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    Closed: 'bg-slate-800/80 text-slate-400 border-slate-700/80',
  };
  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${map[status]}`}>
      {status}
    </span>
  );
}

export function StatCard({
  label,
  value,
  subtext,
  icon,
  accentClass = 'text-sky-400',
}: {
  label: string;
  value: string | number;
  subtext?: string;
  icon: React.ReactNode;
  accentClass?: string;
}) {
  return (
    <div className="card-base flex flex-col justify-between p-4 transition hover:border-slate-700">
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-wider text-slate-400">{label}</span>
        <span className={`rounded-lg bg-surface-850 p-1.5 ${accentClass}`}>{icon}</span>
      </div>
      <div className="mt-3">
        <div className="font-mono text-2xl font-semibold tabular-nums text-slate-50">{value}</div>
        {subtext && <p className="mt-0.5 text-xs text-slate-400">{subtext}</p>}
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="card-base flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-3 rounded-xl border border-slate-800 bg-surface-850 p-3 text-slate-400">
        {icon ?? <AlertCircle className="h-6 w-6" />}
      </div>
      <h3 className="text-base font-semibold text-slate-100">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-slate-400">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

