import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Globe2,
  HardDrive,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import type {
  ApplicationRecord,
  CareerTrackId,
  CollectionMetadata,
  Job,
  MatchingWeights,
  SkillLevel,
  UserProfile,
} from '../types/index.ts';
import sourcesConfig from '../config/sources.json';
import { DEFAULT_PROFILE, TRACK_META } from '../config/defaultProfile.ts';
import { formatDateTime } from '../utils/format.ts';
import {
  buildApplicationsCsv,
  buildExportBundle,
  parseImportBundle,
  triggerCsvDownload,
  triggerJsonDownload,
} from '../services/storage.ts';

interface SettingsPageProps {
  profile: UserProfile;
  jobs: Job[];
  applications: Record<string, ApplicationRecord>;
  manualJobs: Job[];
  metadata: CollectionMetadata | null;
  onUpdateProfile: (profile: UserProfile) => void;
  onImportData: (data: {
    applications?: Record<string, ApplicationRecord>;
    manualJobs?: Job[];
    profile?: UserProfile;
  }) => void;
  onResetAllData: () => void;
}

export function SettingsPage({
  profile,
  jobs,
  applications,
  manualJobs,
  metadata,
  onUpdateProfile,
  onImportData,
  onResetAllData,
}: SettingsPageProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillLevel, setNewSkillLevel] = useState<SkillLevel>('professional');
  const [newCountry, setNewCountry] = useState('');
  const [newLowCountry, setNewLowCountry] = useState('');
  const [newLang, setNewLang] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const showNotice = (type: 'ok' | 'err', msg: string) => {
    setFeedback({ type, msg });
    setTimeout(() => setFeedback(null), 4000);
  };

  const weightSum =
    profile.weights.experienceRelevance +
    profile.weights.technicalSkills +
    profile.weights.education +
    profile.weights.careerTrackRelevance +
    profile.weights.experienceLevel +
    profile.weights.languageRelocation;

  const updateWeight = (key: keyof MatchingWeights, value: number) => {
    onUpdateProfile({
      ...profile,
      weights: { ...profile.weights, [key]: Math.max(0, Math.min(100, value)) },
    });
  };

  const handleAddSkill = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newSkillName.trim();
    if (!trimmed) return;
    if (profile.skills.some((s) => s.name.toLowerCase() === trimmed.toLowerCase())) {
      showNotice('err', 'Skill already exists in your profile.');
      return;
    }
    onUpdateProfile({
      ...profile,
      skills: [...profile.skills, { name: trimmed, level: newSkillLevel }],
    });
    setNewSkillName('');
    showNotice('ok', `Added "${trimmed}" and re-scored all jobs.`);
  };

  const handleRemoveSkill = (name: string) => {
    onUpdateProfile({
      ...profile,
      skills: profile.skills.filter((s) => s.name !== name),
    });
  };

  const handleChangeSkillLevel = (name: string, level: SkillLevel) => {
    onUpdateProfile({
      ...profile,
      skills: profile.skills.map((s) => (s.name === name ? { ...s, level } : s)),
    });
  };

  const handleAddCountry = (e: React.FormEvent) => {
    e.preventDefault();
    const c = newCountry.trim();
    if (!c) return;
    if (!profile.targetCountries.includes(c)) {
      onUpdateProfile({ ...profile, targetCountries: [...profile.targetCountries, c] });
    }
    setNewCountry('');
  };

  const handleAddLanguage = (e: React.FormEvent) => {
    e.preventDefault();
    const l = newLang.trim();
    if (!l) return;
    if (!profile.languagesKnown.some((x) => x.toLowerCase() === l.toLowerCase())) {
      onUpdateProfile({ ...profile, languagesKnown: [...profile.languagesKnown, l] });
    }
    setNewLang('');
  };

  const handleExport = () => {
    const bundle = buildExportBundle(applications, manualJobs, profile);
    const stamp = new Date().toISOString().slice(0, 10);
    triggerJsonDownload(bundle, `job-radar-backup-${stamp}.json`);
    showNotice('ok', 'Backup JSON downloaded (includes resume filenames & tracking data).');
  };

  const handleExportCsv = () => {
    const csv = buildApplicationsCsv(applications, jobs);
    const stamp = new Date().toISOString().slice(0, 10);
    triggerCsvDownload(csv, `job-radar-applications-${stamp}.csv`);
    showNotice('ok', 'Google Sheets–compatible CSV downloaded.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseImportBundle(text);
      if (parsed.error) {
        showNotice('err', parsed.error);
      } else {
        onImportData(parsed);
        const appCount = Object.keys(parsed.applications ?? {}).length;
        const mjCount = (parsed.manualJobs ?? []).length;
        showNotice('ok', `Imported ${appCount} application record(s), ${mjCount} manual job(s)${parsed.profile ? ', and profile settings' : ''}.`);
      }
    } catch {
      showNotice('err', 'Could not read the selected file.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const sourceRunMap = new Map((metadata?.sources ?? []).map((s) => [s.id, s]));

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-medium ${
            feedback.type === 'ok'
              ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
              : 'border-rose-500/35 bg-rose-500/10 text-rose-300'
          }`}
        >
          {feedback.msg}
        </div>
      )}

      {/* Profile Basics */}
      <section className="card-base p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-100">Professional Profile</h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Changes immediately re-score all loaded jobs inside your browser.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (window.confirm('Reset profile & weights to the default configuration?')) {
                onUpdateProfile(DEFAULT_PROFILE);
                showNotice('ok', 'Profile reset to defaults.');
              }
            }}
            className="btn-secondary text-xs"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Profile
          </button>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-400">Headline / Focus</label>
            <input
              type="text"
              value={profile.headline}
              onChange={(e) => onUpdateProfile({ ...profile, headline: e.target.value })}
              className="input-base"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-400">
              Total Experience (Years)
            </label>
            <input
              type="number"
              step="0.1"
              min="0"
              max="40"
              value={profile.totalExperienceYears}
              onChange={(e) =>
                onUpdateProfile({
                  ...profile,
                  totalExperienceYears: Number.parseFloat(e.target.value) || 0,
                })
              }
              className="input-base font-mono"
            />
          </div>
        </div>

        {/* Known languages */}
        <div className="mt-4">
          <label className="mb-1.5 block text-xs font-medium text-slate-400">
            Languages You Work In
          </label>
          <div className="flex flex-wrap gap-1.5">
            {profile.languagesKnown.map((lang) => (
              <span
                key={lang}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-surface-950 px-2.5 py-1 text-xs text-slate-200"
              >
                {lang}
                {profile.languagesKnown.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateProfile({
                        ...profile,
                        languagesKnown: profile.languagesKnown.filter((l) => l !== lang),
                      })
                    }
                    className="text-slate-500 hover:text-rose-300"
                    aria-label={`Remove ${lang}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </span>
            ))}
          </div>
          <form onSubmit={handleAddLanguage} className="mt-2 flex max-w-xs gap-2">
            <input
              type="text"
              value={newLang}
              onChange={(e) => setNewLang(e.target.value)}
              placeholder="e.g. German (B1)"
              className="input-base"
            />
            <button type="submit" className="btn-secondary shrink-0 text-xs">
              Add
            </button>
          </form>
        </div>
      </section>

      {/* Career Tracks */}
      <section className="card-base p-5">
        <h2 className="text-base font-semibold text-slate-100">Career Tracks</h2>
        <p className="mt-0.5 text-xs text-slate-400">
          Disable a track to penalize its relevance score during job screening.
        </p>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {(Object.keys(TRACK_META) as CareerTrackId[]).map((tid) => {
            const meta = TRACK_META[tid];
            const enabled = profile.enabledTracks[tid];
            return (
              <label
                key={tid}
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition ${
                  enabled
                    ? 'border-sky-500/35 bg-sky-500/5'
                    : 'border-slate-800 bg-surface-950/60 opacity-65'
                }`}
              >
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={(e) =>
                    onUpdateProfile({
                      ...profile,
                      enabledTracks: { ...profile.enabledTracks, [tid]: e.target.checked },
                    })
                  }
                  className="mt-1 h-4 w-4 accent-sky-500"
                />
                <div>
                  <div className="text-sm font-medium text-slate-100">{meta.label}</div>
                  <div className="mt-0.5 text-xs text-slate-400">{meta.description}</div>
                </div>
              </label>
            );
          })}
        </div>
      </section>

      {/* Skills by Experience Tier */}
      <section className="card-base p-5">
        <h2 className="text-base font-semibold text-slate-100">Skills & Experience Level</h2>
        <p className="mt-0.5 text-xs text-slate-400">
          Honest categorisation separates professionally demonstrated skills from academic/project exposure and developing skills.
        </p>

        <form onSubmit={handleAddSkill} className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={newSkillName}
            onChange={(e) => setNewSkillName(e.target.value)}
            placeholder="Add a skill (e.g. PTC Creo, APQP, Python)"
            className="input-base sm:max-w-xs"
          />
          <select
            value={newSkillLevel}
            onChange={(e) => setNewSkillLevel(e.target.value as SkillLevel)}
            className="select-base sm:w-48"
          >
            <option value="professional">Professional</option>
            <option value="academic_project">Academic / Project</option>
            <option value="developing">Developing / Basic</option>
          </select>
          <button type="submit" className="btn-primary text-xs sm:text-sm">
            <Plus className="h-4 w-4" />
            Add Skill
          </button>
        </form>

        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {(
            [
              { key: 'professional', label: 'Professional', color: 'border-emerald-500/30 bg-emerald-500/5' },
              { key: 'academic_project', label: 'Academic / Project', color: 'border-sky-500/30 bg-sky-500/5' },
              { key: 'developing', label: 'Developing / Basic', color: 'border-amber-500/30 bg-amber-500/5' },
            ] as const
          ).map((tier) => {
            const list = profile.skills.filter((s) => s.level === tier.key);
            return (
              <div key={tier.key} className={`rounded-xl border p-3.5 ${tier.color}`}>
                <div className="mb-2.5 flex items-center justify-between text-xs font-semibold text-slate-200">
                  <span>{tier.label}</span>
                  <span className="font-mono text-slate-400">{list.length}</span>
                </div>
                <div className="space-y-2">
                  {list.map((sk) => (
                    <div
                      key={sk.name}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-surface-950/70 px-2.5 py-1.5 text-xs"
                    >
                      <span className="truncate text-slate-200" title={sk.notes || sk.name}>
                        {sk.name}
                      </span>
                      <div className="flex shrink-0 items-center gap-1">
                        <select
                          value={sk.level}
                          onChange={(e) => handleChangeSkillLevel(sk.name, e.target.value as SkillLevel)}
                          className="rounded border border-slate-700 bg-surface-900 px-1 py-0.5 text-[10px] text-slate-300"
                          aria-label={`Change level for ${sk.name}`}
                        >
                          <option value="professional">Prof</option>
                          <option value="academic_project">Acad</option>
                          <option value="developing">Basic</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => handleRemoveSkill(sk.name)}
                          className="p-0.5 text-slate-500 hover:text-rose-300"
                          aria-label={`Remove ${sk.name}`}
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Match Scoring Weights */}
      <section className="card-base p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-100">Match Scoring Weights</h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Relative importance of each criterion (normalised automatically if sum ≠ 100%).
            </p>
          </div>
          <span
            className={`rounded-md border px-2 py-0.5 font-mono text-xs ${
              weightSum === 100
                ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                : 'border-amber-500/35 bg-amber-500/10 text-amber-300'
            }`}
          >
            Total: {weightSum}%
          </span>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(
            [
              ['experienceRelevance', 'Experience Relevance'],
              ['technicalSkills', 'Technical & Prof. Skills'],
              ['education', 'Education & Qualifications'],
              ['careerTrackRelevance', 'Career-Track Relevance'],
              ['experienceLevel', 'Experience-Level Suitability'],
              ['languageRelocation', 'Language & Relocation'],
            ] as Array<[keyof MatchingWeights, string]>
          ).map(([key, label]) => (
            <div key={key} className="rounded-lg border border-slate-800 bg-surface-950/60 p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-300">{label}</span>
                <span className="font-mono text-sky-300">{profile.weights[key]}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={60}
                value={profile.weights[key]}
                onChange={(e) => updateWeight(key, Number.parseInt(e.target.value, 10))}
                className="mt-2 w-full accent-sky-500"
              />
            </div>
          ))}
        </div>
      </section>

      {/* Location Priorities (separate from Career Fit Score) */}
      <section className="card-base p-5">
        <div className="flex items-start gap-2.5">
          <Globe2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
          <div>
            <h2 className="text-base font-semibold text-slate-100">Location Priority & Discovery Ranking</h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Adjusts <strong>Discovery Ranking</strong> only — your <strong>Career Fit Score (0–100)</strong> stays pure and unchanged. Lower-priority countries remain eligible and are never hidden.
            </p>
          </div>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/5 p-3.5">
            <div className="flex items-center justify-between text-xs font-semibold text-emerald-300">
              <span>High Priority Regions</span>
              <input
                type="number"
                value={profile.locationPreferences.adjustments.high}
                onChange={(e) =>
                  onUpdateProfile({
                    ...profile,
                    locationPreferences: {
                      ...profile.locationPreferences,
                      adjustments: {
                        ...profile.locationPreferences.adjustments,
                        high: Number.parseInt(e.target.value, 10) || 0,
                      },
                    },
                  })
                }
                className="w-16 rounded border border-slate-700 bg-surface-950 px-1.5 py-0.5 text-right font-mono text-emerald-300"
              />
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2 text-xs text-slate-200">
              {['Europe', 'Asia', 'Other'].map((reg) => {
                const checked = profile.locationPreferences.highPriorityRegions.includes(reg);
                return (
                  <label key={reg} className="inline-flex cursor-pointer items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => {
                        const next = e.target.checked
                          ? Array.from(new Set([...profile.locationPreferences.highPriorityRegions, reg]))
                          : profile.locationPreferences.highPriorityRegions.filter((r) => r !== reg);
                        onUpdateProfile({
                          ...profile,
                          locationPreferences: { ...profile.locationPreferences, highPriorityRegions: next },
                        });
                      }}
                      className="accent-emerald-500"
                    />
                    {reg}
                  </label>
                );
              })}
            </div>
          </div>

          <div className="rounded-lg border border-slate-700 bg-surface-950/60 p-3.5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
              <span>Standard Adjustment</span>
              <input
                type="number"
                value={profile.locationPreferences.adjustments.standard}
                onChange={(e) =>
                  onUpdateProfile({
                    ...profile,
                    locationPreferences: {
                      ...profile.locationPreferences,
                      adjustments: {
                        ...profile.locationPreferences.adjustments,
                        standard: Number.parseInt(e.target.value, 10) || 0,
                      },
                    },
                  })
                }
                className="w-16 rounded border border-slate-700 bg-surface-950 px-1.5 py-0.5 text-right font-mono text-slate-200"
              />
            </div>
            <p className="mt-2 text-[11px] text-slate-400">
              Applies to countries not in High Priority or Lower Priority (e.g. Canada, Australia, New Zealand, UAE).
            </p>
          </div>

          <div className="rounded-lg border border-amber-500/25 bg-amber-500/5 p-3.5">
            <div className="flex items-center justify-between text-xs font-semibold text-amber-300">
              <span>Lower Priority Countries</span>
              <input
                type="number"
                value={profile.locationPreferences.adjustments.low}
                onChange={(e) =>
                  onUpdateProfile({
                    ...profile,
                    locationPreferences: {
                      ...profile.locationPreferences,
                      adjustments: {
                        ...profile.locationPreferences.adjustments,
                        low: Number.parseInt(e.target.value, 10) || 0,
                      },
                    },
                  })
                }
                className="w-16 rounded border border-slate-700 bg-surface-950 px-1.5 py-0.5 text-right font-mono text-amber-300"
              />
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {profile.locationPreferences.lowPriorityCountries.map((c) => (
                <span
                  key={c}
                  className="inline-flex items-center gap-1 rounded border border-amber-500/30 bg-surface-950 px-2 py-0.5 text-[11px] text-amber-200"
                >
                  {c}
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateProfile({
                        ...profile,
                        locationPreferences: {
                          ...profile.locationPreferences,
                          lowPriorityCountries: profile.locationPreferences.lowPriorityCountries.filter((x) => x !== c),
                        },
                      })
                    }
                    className="text-slate-500 hover:text-rose-300"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const val = newLowCountry.trim();
                if (!val) return;
                if (!profile.locationPreferences.lowPriorityCountries.includes(val)) {
                  onUpdateProfile({
                    ...profile,
                    locationPreferences: {
                      ...profile.locationPreferences,
                      lowPriorityCountries: [...profile.locationPreferences.lowPriorityCountries, val],
                    },
                  });
                }
                setNewLowCountry('');
              }}
              className="mt-2 flex gap-1.5"
            >
              <input
                type="text"
                value={newLowCountry}
                onChange={(e) => setNewLowCountry(e.target.value)}
                placeholder="Add country..."
                className="input-base py-1 text-xs"
              />
              <button type="submit" className="btn-secondary shrink-0 px-2 py-1 text-xs">
                Add
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Target Countries */}
      <section className="card-base p-5">
        <h2 className="text-base font-semibold text-slate-100">
          Target Countries ({profile.targetCountries.length})
        </h2>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {profile.targetCountries.map((c) => (
            <span
              key={c}
              className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-surface-950 px-2 py-0.5 text-xs text-slate-300"
            >
              {c}
              <button
                type="button"
                onClick={() =>
                  onUpdateProfile({
                    ...profile,
                    targetCountries: profile.targetCountries.filter((x) => x !== c),
                  })
                }
                className="text-slate-500 hover:text-rose-300"
                aria-label={`Remove ${c}`}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
        <form onSubmit={handleAddCountry} className="mt-3 flex max-w-xs gap-2">
          <input
            type="text"
            value={newCountry}
            onChange={(e) => setNewCountry(e.target.value)}
            placeholder="Add country (e.g. Croatia)"
            className="input-base"
          />
          <button type="submit" className="btn-secondary shrink-0 text-xs">
            Add
          </button>
        </form>
      </section>

      {/* Data Backup & Reset */}
      <section className="card-base p-5">
        <div className="flex items-start gap-2.5">
          <HardDrive className="mt-0.5 h-5 w-5 shrink-0 text-sky-400" />
          <div>
            <h2 className="text-base font-semibold text-slate-100">Data Backup & Browser Storage</h2>
            <p className="mt-0.5 text-xs text-slate-400">
              All saved jobs ({Object.values(applications).filter((a) => a.saved).length}), tracking records (
              {Object.keys(applications).length}), manual jobs ({manualJobs.length}), and profile edits are stored in this browser’s localStorage — not synced between devices.
            </p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2.5">
          <button type="button" onClick={handleExport} className="btn-primary text-xs sm:text-sm">
            <Download className="h-4 w-4" />
            Export Backup (JSON)
          </button>
          <button type="button" onClick={handleExportCsv} className="btn-secondary text-xs sm:text-sm">
            <FileSpreadsheet className="h-4 w-4" />
            Export CSV (Sheets)
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn-secondary text-xs sm:text-sm"
          >
            <Upload className="h-4 w-4" />
            Import Backup (JSON)
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => {
              if (
                window.confirm(
                  'Clear ALL localStorage data (saved jobs, application notes, manual jobs, and profile overrides)? This cannot be undone.'
                )
              ) {
                onResetAllData();
                showNotice('ok', 'All local browser data cleared.');
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/35 bg-rose-500/10 px-3.5 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/20 sm:ml-auto sm:text-sm"
          >
            <Trash2 className="h-4 w-4" />
            Reset Local Data
          </button>
        </div>
      </section>

      {/* Job Sources Registry */}
      <section className="card-base overflow-hidden">
        <div className="border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-sky-400" />
            <h2 className="text-base font-semibold text-slate-100">Configured Job Sources Registry</h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            Edit <code className="rounded bg-surface-950 px-1 font-mono text-[11px] text-sky-300">src/config/sources.json</code> to add, remove, or toggle sources. Unsupported/ToS-restricted boards are honestly labelled as Manual Only.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-xs">
            <thead className="border-b border-slate-800 bg-surface-950/60 text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3 font-medium">Source & Link</th>
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium">Countries Covered</th>
                <th className="px-4 py-3 font-medium">Classification</th>
                <th className="px-4 py-3 font-medium">Last Run</th>
                <th className="px-4 py-3 font-medium">Result / Collected</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {sourcesConfig.map((src) => {
                const run = sourceRunMap.get(src.id);
                const cls = (src as { classification?: string }).classification ?? (src.automated ? 'automated_api' : 'manual_only');
                const badgeClass =
                  cls === 'automated_api' && src.active
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                    : cls === 'employer_discovery'
                    ? 'border-sky-500/30 bg-sky-500/10 text-sky-300'
                    : cls === 'not_relevant'
                    ? 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                    : cls === 'unavailable'
                    ? 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                    : 'border-slate-700 bg-slate-800 text-slate-400';
                const badgeLabel =
                  cls === 'automated_api' && src.active
                    ? 'Automated API'
                    : cls === 'automated_api' && !src.active
                    ? 'Disabled'
                    : cls === 'employer_discovery'
                    ? 'Employer Discovery'
                    : cls === 'not_relevant'
                    ? 'Not Relevant'
                    : cls === 'unavailable'
                    ? 'Unavailable'
                    : 'Manual Only';

                return (
                  <tr key={src.id} className="hover:bg-surface-850/40">
                    <td className="px-4 py-3">
                      <a
                        href={src.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-slate-100 hover:text-sky-300"
                      >
                        {src.name}
                        <ExternalLink className="h-3 w-3 shrink-0 opacity-65" />
                      </a>
                      {src.notes && <div className="mt-0.5 max-w-sm text-[11px] text-slate-500">{src.notes}</div>}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-300">{src.type}</td>
                    <td className="px-4 py-3 text-slate-400">{src.countryOrRegion}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex whitespace-nowrap rounded border px-2 py-0.5 text-[11px] ${badgeClass}`}>
                        {badgeLabel}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-400">
                      {run?.lastSuccessfulCollection ? formatDateTime(run.lastSuccessfulCollection) : '—'}
                    </td>
                    <td className="px-4 py-3">
                      {run?.status === 'success' ? (
                        <span className="inline-flex items-center gap-1 text-emerald-300">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            {run.jobsKept} kept / {run.jobsFetched} fetched
                            {typeof run.descriptionsFetched === 'number' && (
                              <span className="text-slate-400"> ({run.descriptionsFetched} JD)</span>
                            )}
                          </span>
                        </span>
                      ) : run?.status === 'failed' ? (
                        <span className="inline-flex items-center gap-1 text-rose-300" title={run.lastError ?? ''}>
                          <XCircle className="h-3.5 w-3.5 shrink-0" />
                          {run.lastError ?? 'Failed'}
                        </span>
                      ) : src.active ? (
                        <span className="text-slate-500">Not run yet</span>
                      ) : (
                        <span className="text-slate-500">{badgeLabel}</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

