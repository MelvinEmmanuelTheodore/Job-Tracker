import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  BookmarkCheck,
  Building2,
  CheckCircle2,
  ExternalLink,
  Globe2,
  Info,
  Languages,
  MapPin,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import type { ApplicationRecord, ApplicationStatus, Job } from '../types/index.ts';
import { formatDate } from '../utils/format.ts';
import {
  ConfidenceBadge,
  LocationPriorityBadge,
  MatchBadge,
  ScoreRing,
  TrackBadge,
  WorkPermitBadge,
} from './ui.tsx';

const ALL_STATUSES: ApplicationStatus[] = [
  'New',
  'Interested',
  'Saved',
  'Applied',
  'Interview',
  'Rejected',
  'Closed',
];

interface JobDetailDrawerProps {
  job: Job | null;
  application?: ApplicationRecord;
  onClose: () => void;
  onToggleSave: (jobId: string) => void;
  onSaveApplication: (record: ApplicationRecord) => void;
  onDeleteManualJob?: (jobId: string) => void;
  onDeleteApplication?: (jobId: string) => void;
}

export function JobDetailDrawer({
  job,
  application,
  onClose,
  onToggleSave,
  onSaveApplication,
  onDeleteManualJob,
  onDeleteApplication,
}: JobDetailDrawerProps) {
  const [status, setStatus] = useState<ApplicationStatus>('New');
  const [applicationDate, setApplicationDate] = useState('');
  const [recruiterName, setRecruiterName] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [interviewDate, setInterviewDate] = useState('');
  const [cvVersion, setCvVersion] = useState('');
  const [resumeFileName, setResumeFileName] = useState('');
  const [coverLetterNotes, setCoverLetterNotes] = useState('');
  const [notes, setNotes] = useState('');
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    if (!job) return;
    setStatus(application?.status ?? 'New');
    setApplicationDate(application?.applicationDate ?? '');
    setRecruiterName(application?.recruiterName ?? '');
    setFollowUpDate(application?.followUpDate ?? '');
    setInterviewDate(application?.interviewDate ?? '');
    setCvVersion(application?.cvVersion ?? '');
    setResumeFileName(application?.resumeFileName ?? '');
    setCoverLetterNotes(application?.coverLetterNotes ?? '');
    setNotes(application?.notes ?? '');
    setSavedToast(false);
  }, [job, application]);

  if (!job) return null;

  const isSaved = Boolean(application?.saved);

  const handleSaveTracker = (e: React.FormEvent) => {
    e.preventDefault();
    const record: ApplicationRecord = {
      jobId: job.id,
      status,
      saved: status === 'Saved' ? true : isSaved || status !== 'New',
      applicationDate: applicationDate || undefined,
      recruiterName: recruiterName.trim() || undefined,
      followUpDate: followUpDate || undefined,
      interviewDate: interviewDate || undefined,
      cvVersion: cvVersion.trim() || undefined,
      resumeFileName: resumeFileName.trim() || undefined,
      driveResumeUrl: application?.driveResumeUrl,
      externalSheetRowId: application?.externalSheetRowId,
      coverLetterNotes: coverLetterNotes.trim() || undefined,
      notes: notes.trim() || undefined,
      updatedAt: new Date().toISOString(),
    };
    onSaveApplication(record);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2200);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm" onClick={onClose} />
      <div
        className="relative z-10 flex h-full w-full max-w-3xl flex-col border-l border-slate-800 bg-surface-950 shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-label={job.title}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 bg-surface-900 px-5 py-4">
          <div className="flex min-w-0 items-start gap-3.5">
            <ScoreRing score={job.match.score} category={job.match.category} />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold leading-snug text-slate-50">{job.title}</h2>
                {job.isManual && (
                  <span className="rounded border border-purple-500/30 bg-purple-500/15 px-1.5 py-0.5 text-[10px] font-medium uppercase text-purple-300">
                    Manual Entry
                  </span>
                )}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1 font-medium text-slate-200">
                  <Building2 className="h-3.5 w-3.5" />
                  {job.company}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {job.city !== 'Not specified' ? `${job.city}, ` : ''}
                  {job.country} ({job.region})
                </span>
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <TrackBadge track={job.careerTrack} />
                <MatchBadge category={job.match.category} score={job.match.score} />
                {job.locationPriority !== undefined && job.locationAdjustment !== undefined && (
                  <LocationPriorityBadge
                    priority={job.locationPriority}
                    adjustment={job.locationAdjustment}
                  />
                )}
                <ConfidenceBadge
                  confidence={job.match.confidence}
                  reason={job.match.confidenceReason}
                />
                <WorkPermitBadge status={job.workPermitStatus} />
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-800 p-1.5 text-slate-400 hover:bg-surface-800 hover:text-slate-100"
            aria-label="Close detail view"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Action bar */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 bg-surface-900/60 px-5 py-3">
          <a
            href={job.url}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary text-xs sm:text-sm"
          >
            <ExternalLink className="h-4 w-4" />
            Open Original Posting
          </a>
          <button
            type="button"
            onClick={() => onToggleSave(job.id)}
            className="btn-secondary text-xs sm:text-sm"
          >
            {isSaved ? (
              <>
                <BookmarkCheck className="h-4 w-4 text-sky-400" />
                Saved
              </>
            ) : (
              <>
                <Bookmark className="h-4 w-4" />
                Save Job
              </>
            )}
          </button>
          {job.isManual && onDeleteManualJob && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Delete this manual job entry?')) {
                  onDeleteManualJob(job.id);
                  onClose();
                }
              }}
              className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete Manual Job
            </button>
          )}
        </div>

        {/* Scrollable body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
          {/* Quick metadata grid */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: 'Arrangement', value: job.workArrangement },
              { label: 'Experience', value: job.requiredExperience },
              { label: 'Employment', value: job.employmentType },
              { label: 'Salary', value: job.salaryRange },
              { label: 'Posting Date', value: formatDate(job.postingDate) },
              { label: 'First Seen', value: formatDate(job.firstSeenAt ?? job.dateCollected) },
              { label: 'Last Seen', value: formatDate(job.lastSeenAt ?? job.lastVerifiedDate) },
              { label: 'Status', value: job.status.toUpperCase() },
              { label: 'Source', value: job.sourceName },
            ].map((item) => (
              <div key={item.label} className="rounded-lg border border-slate-800/80 bg-surface-900 p-2.5">
                <div className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
                  {item.label}
                </div>
                <div className="mt-0.5 truncate text-xs font-medium text-slate-200" title={item.value}>
                  {item.value}
                </div>
              </div>
            ))}
          </div>

          {/* Language & Work Permit */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-800 bg-surface-900 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
                <Languages className="h-4 w-4 text-sky-400" />
                Language Requirements
              </div>
              <dl className="mt-2.5 space-y-1.5 text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-400">English:</dt>
                  <dd className="text-right font-medium text-slate-200">{job.englishRequirement}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-400">Local language:</dt>
                  <dd className="text-right font-medium text-slate-200">{job.localLanguageRequirement}</dd>
                </div>
              </dl>
            </div>
            <div className="rounded-xl border border-slate-800 bg-surface-900 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
                <Globe2 className="h-4 w-4 text-emerald-400" />
                Work Permit & Sponsorship
              </div>
              <div className="mt-2.5">
                <WorkPermitBadge status={job.workPermitStatus} />
                <p className="mt-2 text-xs leading-relaxed text-slate-400">{job.workPermitNotes}</p>
              </div>
            </div>
          </div>

          {/* Match Breakdown & Honest Explanation */}
          <section className="rounded-xl border border-slate-800 bg-surface-900 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-100">Career Fit Evaluation</h3>
              <span className="font-mono text-xs text-slate-400">
                Career Fit: <strong className="text-slate-100">{job.match.score}/100</strong> ({job.match.category})
                {job.discoveryScore !== undefined && (
                  <>
                    {' · '}Discovery Rank: <strong className="text-sky-300">{job.discoveryScore}</strong>
                  </>
                )}
              </span>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
              <ConfidenceBadge confidence={job.match.confidence} reason={job.match.confidenceReason} />
              <span>{job.match.confidenceReason}</span>
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Matching Strengths
                </div>
                <ul className="mt-2 space-y-1.5 text-xs text-slate-200">
                  {job.match.strengths.map((s, i) => (
                    <li key={i} className="leading-relaxed">• {s}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Gaps & Considerations
                </div>
                <ul className="mt-2 space-y-1.5 text-xs text-slate-200">
                  {job.match.gaps.length > 0 ? (
                    job.match.gaps.map((g, i) => (
                      <li key={i} className="leading-relaxed">• {g}</li>
                    ))
                  ) : (
                    <li className="text-slate-400">No major gaps flagged by automated screening — verify full posting manually.</li>
                  )}
                </ul>
              </div>
            </div>

            {/* Score bars */}
            <div className="mt-4 space-y-2.5">
              {job.match.breakdown.map((b) => (
                <div key={b.key}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-300">
                      {b.label} <span className="text-slate-500">({b.weight}%)</span>
                    </span>
                    <span className="font-mono text-slate-300">{b.rawScore}/100</span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-sky-400/90"
                      style={{ width: `${Math.min(100, Math.max(0, b.rawScore))}%` }}
                    />
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500">{b.detail}</div>
                </div>
              ))}
            </div>

            <p className="mt-3 flex items-start gap-1.5 text-[11px] text-slate-500">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {job.match.disclaimer}
            </p>
          </section>

          {/* Skills Tags */}
          {(job.match.matchedSkills.length > 0 || job.match.missingSkills.length > 0) && (
            <section className="rounded-xl border border-slate-800 bg-surface-900 p-4">
              <h3 className="text-sm font-semibold text-slate-100">Detected Skills Alignment</h3>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {job.match.matchedSkills.map((sk) => {
                  const style =
                    sk.level === 'professional'
                      ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                      : sk.level === 'academic_project'
                      ? 'border-sky-500/35 bg-sky-500/10 text-sky-300'
                      : 'border-amber-500/35 bg-amber-500/10 text-amber-300';
                  const tag =
                    sk.level === 'professional'
                      ? 'Prof'
                      : sk.level === 'academic_project'
                      ? 'Acad/Proj'
                      : 'Basic';
                  return (
                    <span
                      key={sk.name}
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs ${style}`}
                    >
                      {sk.name}
                      <span className="opacity-65">({tag})</span>
                    </span>
                  );
                })}
                {job.match.missingSkills.map((sk) => (
                  <span
                    key={sk.name}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-surface-950 px-2 py-0.5 text-xs text-slate-400"
                  >
                    {sk.name}
                    <span className="text-[10px] opacity-60">
                      {sk.mandatory ? 'Not listed' : 'Preferred'}
                    </span>
                  </span>
                ))}
              </div>
            </section>
          )}

          {/* Application Tracker Form */}
          <section className="rounded-xl border border-sky-500/25 bg-surface-900 p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-100">Application Tracking (Local Browser)</h3>
              {savedToast && (
                <span className="text-xs font-medium text-emerald-400">Saved to localStorage</span>
              )}
            </div>
            <form onSubmit={handleSaveTracker} className="mt-3 space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-400">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ApplicationStatus)}
                    className="select-base"
                  >
                    {ALL_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-400">Application Date</label>
                  <input
                    type="date"
                    value={applicationDate}
                    onChange={(e) => setApplicationDate(e.target.value)}
                    className="input-base"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-400">Follow-up Date</label>
                  <input
                    type="date"
                    value={followUpDate}
                    onChange={(e) => setFollowUpDate(e.target.value)}
                    className="input-base"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-400">Interview Date</label>
                  <input
                    type="date"
                    value={interviewDate}
                    onChange={(e) => setInterviewDate(e.target.value)}
                    className="input-base"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-400">Recruiter / Contact</label>
                  <input
                    type="text"
                    value={recruiterName}
                    onChange={(e) => setRecruiterName(e.target.value)}
                    placeholder="e.g. Jane Doe"
                    className="input-base"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-400">CV Version Label</label>
                  <input
                    type="text"
                    value={cvVersion}
                    onChange={(e) => setCvVersion(e.target.value)}
                    placeholder="e.g. Track A — Automotive PM v3"
                    className="input-base"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-slate-400">
                    Resume Filename (local reference only — do not paste full file paths)
                  </label>
                  <input
                    type="text"
                    value={resumeFileName}
                    onChange={(e) => setResumeFileName(e.target.value)}
                    placeholder="e.g. Automotive_Engineer_Bosch_Dec2026.pdf"
                    className="input-base font-mono text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-400">
                  Cover Letter Notes / Reference
                </label>
                <input
                  type="text"
                  value={coverLetterNotes}
                  onChange={(e) => setCoverLetterNotes(e.target.value)}
                  placeholder="Tailoring highlights or reference link"
                  className="input-base"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-400">Personal Notes</label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Visa check, referral contact, salary expectations, interview prep..."
                  className="input-base resize-y"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button type="submit" className="btn-primary text-xs sm:text-sm">
                  <Save className="h-4 w-4" />
                  Save Tracking Details
                </button>
                {application && onDeleteApplication && (
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm('Clear tracking record for this job?')) {
                        onDeleteApplication(job.id);
                      }
                    }}
                    className="text-xs text-rose-400 hover:text-rose-300"
                  >
                    Clear tracking entry
                  </button>
                )}
              </div>
            </form>
          </section>

          {/* Qualifications */}
          {(job.requiredQualifications.length > 0 || job.preferredQualifications.length > 0) && (
            <section className="grid gap-4 sm:grid-cols-2">
              {job.requiredQualifications.length > 0 && (
                <div className="rounded-xl border border-slate-800 bg-surface-900 p-4">
                  <h3 className="text-sm font-semibold text-slate-100">Extracted Requirements</h3>
                  <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-300">
                    {job.requiredQualifications.map((q, i) => (
                      <li key={i}>• {q}</li>
                    ))}
                  </ul>
                </div>
              )}
              {job.preferredQualifications.length > 0 && (
                <div className="rounded-xl border border-slate-800 bg-surface-900 p-4">
                  <h3 className="text-sm font-semibold text-slate-100">Extracted Preferred / Plus</h3>
                  <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-300">
                    {job.preferredQualifications.map((q, i) => (
                      <li key={i}>• {q}</li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}

          {/* Full Description */}
          <section className="rounded-xl border border-slate-800 bg-surface-900 p-4">
            <h3 className="text-sm font-semibold text-slate-100">Job Description</h3>
            <div className="mt-3 whitespace-pre-wrap text-xs leading-relaxed text-slate-300 sm:text-sm">
              {job.description}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

