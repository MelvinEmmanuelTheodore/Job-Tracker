import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';
import type { CareerTrackId, Job, UserProfile, WorkArrangement, WorkPermitCategory } from '../types/index.ts';
import { getRegionForCountry } from '../config/countries.ts';
import { DEFAULT_TARGET_COUNTRIES, TRACK_META } from '../config/defaultProfile.ts';
import { isValidHttpUrl } from '../utils/format.ts';
import {
  classifyCareerTrack,
  detectLanguages,
  detectWorkPermitInfo,
  evaluateJobMatch,
  extractSkillsFromText,
  extractYearsRequired,
} from '../utils/matching.ts';

interface ManualJobModalProps {
  open: boolean;
  profile: UserProfile;
  onClose: () => void;
  onAdd: (job: Job, notes?: string) => void;
}

export function ManualJobModal({ open, profile, onClose, onAdd }: ManualJobModalProps) {
  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [country, setCountry] = useState('Germany');
  const [city, setCity] = useState('');
  const [url, setUrl] = useState('');
  const [trackOverride, setTrackOverride] = useState<'auto' | CareerTrackId>('auto');
  const [arrangement, setArrangement] = useState<WorkArrangement>('Not specified');
  const [workPermit, setWorkPermit] = useState<WorkPermitCategory>('Not verified');
  const [postingDate, setPostingDate] = useState(new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  if (!open) return null;

  const countryOptions = Array.from(new Set([...profile.targetCountries, ...DEFAULT_TARGET_COUNTRIES])).sort();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!title.trim() || !company.trim()) {
      setError('Job title and company name are required.');
      return;
    }
    if (!isValidHttpUrl(url.trim())) {
      setError('Please enter a valid http:// or https:// job posting URL.');
      return;
    }

    const nowIso = new Date().toISOString();
    const detectedTrack =
      trackOverride === 'auto' ? classifyCareerTrack(title, description) : trackOverride;
    const exp = extractYearsRequired(description);
    const skills = extractSkillsFromText(`${title}\n${description}`);
    const lang = detectLanguages(description, country);
    const detectedPermit =
      workPermit === 'Not verified' ? detectWorkPermitInfo(description) : { status: workPermit, notes: 'Entered manually by user.' };

    const baseJob: Omit<Job, 'match'> = {
      id: `manual_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      title: title.trim(),
      company: company.trim(),
      companyWebsite: new URL(url.trim()).origin,
      url: url.trim(),
      country,
      region: getRegionForCountry(country),
      city: city.trim() || 'Not specified',
      workArrangement: arrangement,
      careerTrack: detectedTrack,
      description: description.trim() || 'No description entered. Use the original URL to review details.',
      requiredQualifications: [],
      preferredQualifications: [],
      requiredExperience: exp.label,
      requiredExperienceYears: exp.years,
      requiredSkills: skills,
      preferredSkills: [],
      requiredLanguage: lang.requiredLanguage,
      englishRequirement: lang.englishRequirement,
      localLanguageRequirement: lang.localLanguageRequirement,
      workPermitStatus: detectedPermit.status,
      workPermitNotes: detectedPermit.notes,
      salaryRange: 'Not specified',
      currency: 'Not specified',
      employmentType: 'Not specified',
      postingDate: postingDate ? new Date(postingDate).toISOString() : null,
      closingDate: null,
      sourceName: 'Manual Entry',
      sourceType: 'manual_only',
      dateCollected: nowIso,
      lastVerifiedDate: nowIso,
      status: 'active',
      isManual: true,
    };

    const match = evaluateJobMatch(baseJob, profile);
    onAdd({ ...baseJob, match }, notes.trim() || undefined);

    // Reset form
    setTitle('');
    setCompany('');
    setCity('');
    setUrl('');
    setDescription('');
    setNotes('');
    setTrackOverride('auto');
    setWorkPermit('Not verified');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={onClose} />
      <div
        className="relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-800 bg-surface-900 shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-label="Add Manual Job"
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-50">Add Manual Job Entry</h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Stored locally in this browser. Never overwritten by scheduled collection.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-surface-800 hover:text-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {error && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Job Title *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Automotive Project Manager"
                className="input-base"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Company *</label>
              <input
                type="text"
                required
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g. BMW Group"
                className="input-base"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Country</label>
              <select value={country} onChange={(e) => setCountry(e.target.value)} className="select-base">
                {countryOptions.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">City / Location</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Munich"
                className="input-base"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Original Job URL *</label>
            <input
              type="url"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://company.com/careers/job-123"
              className="input-base"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Career Track</label>
              <select
                value={trackOverride}
                onChange={(e) => setTrackOverride(e.target.value as 'auto' | CareerTrackId)}
                className="select-base"
              >
                <option value="auto">Auto-detect</option>
                {Object.values(TRACK_META).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.shortLabel}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Arrangement</label>
              <select
                value={arrangement}
                onChange={(e) => setArrangement(e.target.value as WorkArrangement)}
                className="select-base"
              >
                <option value="Not specified">Not specified</option>
                <option value="On-site">On-site</option>
                <option value="Hybrid">Hybrid</option>
                <option value="Remote">Remote</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Posting Date</label>
              <input
                type="date"
                value={postingDate}
                onChange={(e) => setPostingDate(e.target.value)}
                className="input-base"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Work Permit Status</label>
            <select
              value={workPermit}
              onChange={(e) => setWorkPermit(e.target.value as WorkPermitCategory)}
              className="select-base"
            >
              <option value="Not verified">Auto-detect / Not verified</option>
              <option value="Work permit confirmed">Work permit confirmed</option>
              <option value="Sponsorship explicitly offered">Sponsorship explicitly offered</option>
              <option value="Sponsorship potentially available">Sponsorship potentially available</option>
              <option value="Existing work authorisation required">Existing work authorisation required</option>
              <option value="Not specified">Not specified</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Job Description (used for automatic match scoring)
            </label>
            <textarea
              rows={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Paste the job description here to extract skills, experience requirements, language clues, and calculate an initial match score..."
              className="input-base resize-y"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Personal Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Where you found this job, referral contact, etc."
              className="input-base resize-y"
            />
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-800 pt-4">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              <Plus className="h-4 w-4" />
              Save & Score Job
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

