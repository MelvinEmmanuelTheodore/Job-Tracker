import type { ApplicationRecord, Job, JobFilters, UserProfile } from '../types/index.ts';
import { DEFAULT_LOCATION_PREFERENCES, DEFAULT_PROFILE } from '../config/defaultProfile.ts';

const KEYS = {
  applications: 'gejr_v1_applications',
  manualJobs: 'gejr_v1_manual_jobs',
  profile: 'gejr_v1_profile',
  filters: 'gejr_v1_filters',
  dismissedSampleNotice: 'gejr_v1_dismissed_sample',
} as const;

export const DEFAULT_FILTERS: JobFilters = {
  search: '',
  country: 'ALL',
  region: 'ALL',
  locationPriority: 'ALL',
  track: 'ALL',
  matchCategory: 'ALL',
  confidence: 'ALL',
  experience: 'ALL',
  language: 'ALL',
  workPermit: 'ALL',
  postingDate: 'ALL',
  applicationStatus: 'ALL',
  hideStale90: false,
  groupByCompany: false,
  sortBy: 'discovery_desc',
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch (err) {
    console.warn(`[storage] Failed to parse ${key}, using fallback:`, err);
    return fallback;
  }
}

function safeWrite(key: string, value: unknown): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (err) {
    console.warn(`[storage] Failed to write ${key}:`, err);
    return false;
  }
}

export function migrateApplicationRecord(record: Partial<ApplicationRecord> & { jobId: string }): ApplicationRecord {
  return {
    jobId: record.jobId,
    status: record.status ?? 'New',
    saved: Boolean(record.saved),
    applicationDate: record.applicationDate,
    recruiterName: record.recruiterName,
    followUpDate: record.followUpDate,
    interviewDate: record.interviewDate,
    cvVersion: record.cvVersion,
    resumeFileName: record.resumeFileName ?? undefined,
    driveResumeUrl: record.driveResumeUrl ?? undefined,
    externalSheetRowId: record.externalSheetRowId ?? undefined,
    coverLetterNotes: record.coverLetterNotes,
    notes: record.notes,
    updatedAt: record.updatedAt ?? new Date().toISOString(),
  };
}

export function loadApplications(): Record<string, ApplicationRecord> {
  const data = safeRead<unknown>(KEYS.applications, {});
  if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
  const migrated: Record<string, ApplicationRecord> = {};
  for (const [id, rec] of Object.entries(data as Record<string, Partial<ApplicationRecord>>)) {
    if (rec && typeof rec === 'object') {
      migrated[id] = migrateApplicationRecord({ ...rec, jobId: rec.jobId || id });
    }
  }
  return migrated;
}

export function saveApplications(apps: Record<string, ApplicationRecord>): boolean {
  return safeWrite(KEYS.applications, apps);
}

export function loadManualJobs(): Job[] {
  const data = safeRead<unknown>(KEYS.manualJobs, []);
  if (!Array.isArray(data)) return [];
  return data.filter((j): j is Job => Boolean(j && typeof j === 'object' && j.id && j.title));
}

export function saveManualJobs(jobs: Job[]): boolean {
  return safeWrite(KEYS.manualJobs, jobs);
}

export function migrateProfile(raw: Partial<UserProfile> | null | undefined): UserProfile {
  if (!raw || typeof raw !== 'object') return DEFAULT_PROFILE;
  const lp = raw.locationPreferences;
  return {
    ...DEFAULT_PROFILE,
    ...raw,
    education: Array.isArray(raw.education) ? raw.education : DEFAULT_PROFILE.education,
    experience: Array.isArray(raw.experience) ? raw.experience : DEFAULT_PROFILE.experience,
    skills: Array.isArray(raw.skills) ? raw.skills : DEFAULT_PROFILE.skills,
    languagesKnown: Array.isArray(raw.languagesKnown) ? raw.languagesKnown : DEFAULT_PROFILE.languagesKnown,
    targetCountries: Array.isArray(raw.targetCountries) ? raw.targetCountries : DEFAULT_PROFILE.targetCountries,
    enabledTracks: {
      ...DEFAULT_PROFILE.enabledTracks,
      ...(raw.enabledTracks ?? {}),
    },
    weights: {
      ...DEFAULT_PROFILE.weights,
      ...(raw.weights ?? {}),
    },
    locationPreferences: {
      highPriorityRegions: Array.isArray(lp?.highPriorityRegions)
        ? lp.highPriorityRegions
        : DEFAULT_LOCATION_PREFERENCES.highPriorityRegions,
      highPriorityCountries: Array.isArray(lp?.highPriorityCountries)
        ? lp.highPriorityCountries
        : DEFAULT_LOCATION_PREFERENCES.highPriorityCountries,
      lowPriorityCountries: Array.isArray(lp?.lowPriorityCountries)
        ? lp.lowPriorityCountries
        : DEFAULT_LOCATION_PREFERENCES.lowPriorityCountries,
      adjustments: {
        high: typeof lp?.adjustments?.high === 'number' ? lp.adjustments.high : DEFAULT_LOCATION_PREFERENCES.adjustments.high,
        standard: typeof lp?.adjustments?.standard === 'number' ? lp.adjustments.standard : DEFAULT_LOCATION_PREFERENCES.adjustments.standard,
        low: typeof lp?.adjustments?.low === 'number' ? lp.adjustments.low : DEFAULT_LOCATION_PREFERENCES.adjustments.low,
      },
    },
  };
}

export function loadProfile(): UserProfile {
  const data = safeRead<Partial<UserProfile> | null>(KEYS.profile, null);
  return migrateProfile(data);
}

export function saveProfile(profile: UserProfile): boolean {
  return safeWrite(KEYS.profile, profile);
}

export function loadFilters(): JobFilters {
  const data = safeRead<Partial<JobFilters>>(KEYS.filters, {});
  return { ...DEFAULT_FILTERS, ...data };
}

export function saveFilters(filters: JobFilters): boolean {
  return safeWrite(KEYS.filters, filters);
}

export interface ExportBundle {
  schemaVersion: number;
  exportedAt: string;
  appName: string;
  applications: Record<string, ApplicationRecord>;
  manualJobs: Job[];
  profile: UserProfile;
}

export function buildExportBundle(
  applications: Record<string, ApplicationRecord>,
  manualJobs: Job[],
  profile: UserProfile
): ExportBundle {
  return {
    schemaVersion: 2,
    exportedAt: new Date().toISOString(),
    appName: 'Global Engineering Job Radar',
    applications,
    manualJobs,
    profile,
  };
}

export function parseImportBundle(rawJson: string): {
  applications?: Record<string, ApplicationRecord>;
  manualJobs?: Job[];
  profile?: UserProfile;
  error?: string;
} {
  try {
    const parsed = JSON.parse(rawJson);
    if (!parsed || typeof parsed !== 'object') {
      return { error: 'JSON root must be an object.' };
    }
    const result: {
      applications?: Record<string, ApplicationRecord>;
      manualJobs?: Job[];
      profile?: UserProfile;
    } = {};

    if (parsed.applications && typeof parsed.applications === 'object' && !Array.isArray(parsed.applications)) {
      const migrated: Record<string, ApplicationRecord> = {};
      for (const [k, v] of Object.entries(parsed.applications as Record<string, Partial<ApplicationRecord>>)) {
        if (v && typeof v === 'object') {
          migrated[k] = migrateApplicationRecord({ ...v, jobId: v.jobId || k });
        }
      }
      result.applications = migrated;
    }
    if (Array.isArray(parsed.manualJobs)) {
      result.manualJobs = parsed.manualJobs.filter((j: unknown) =>
        Boolean(j && typeof j === 'object' && (j as Job).id && (j as Job).title)
      );
    }
    if (parsed.profile && typeof parsed.profile === 'object') {
      result.profile = migrateProfile(parsed.profile);
    }

    if (!result.applications && !result.manualJobs && !result.profile) {
      return { error: 'File does not contain recognizable applications, manualJobs, or profile data.' };
    }
    return result;
  } catch (err) {
    return { error: `Invalid JSON file: ${err instanceof Error ? err.message : String(err)}` };
  }
}

function escapeCsvCell(value: string | number | undefined | null): string {
  const s = value === undefined || value === null ? '' : String(value);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function buildApplicationsCsv(
  applications: Record<string, ApplicationRecord>,
  jobs: Job[]
): string {
  const jobMap = new Map(jobs.map((j) => [j.id, j]));
  const headers = [
    'Job ID',
    'Title',
    'Company',
    'Country',
    'City',
    'Career Track',
    'Career Fit Score',
    'Location Priority',
    'Discovery Score',
    'Status',
    'Saved',
    'Application Date',
    'Follow-up Date',
    'Interview Date',
    'CV Version',
    'Resume File Name',
    'Recruiter Contact',
    'Work Permit Status',
    'Original URL',
    'Notes',
    'Updated At',
  ];

  const rows = Object.values(applications).map((app) => {
    const j = jobMap.get(app.jobId);
    return [
      app.jobId,
      j?.title ?? 'Unknown / Archived',
      j?.company ?? '',
      j?.country ?? '',
      j?.city ?? '',
      j?.careerTrack ?? '',
      j?.match.score ?? '',
      j?.locationPriority ?? '',
      j?.discoveryScore ?? '',
      app.status,
      app.saved ? 'Yes' : 'No',
      app.applicationDate ?? '',
      app.followUpDate ?? '',
      app.interviewDate ?? '',
      app.cvVersion ?? '',
      app.resumeFileName ?? '',
      app.recruiterName ?? '',
      j?.workPermitStatus ?? '',
      j?.url ?? '',
      app.notes ?? '',
      app.updatedAt,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return [headers.join(','), ...rows].join('\n');
}

export function resetAllLocalData(): void {
  Object.values(KEYS).forEach((k) => {
    try {
      window.localStorage.removeItem(k);
    } catch {
      // ignore
    }
  });
}

export function triggerJsonDownload(data: unknown, filename: string): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function triggerCsvDownload(csvText: string, filename: string): void {
  const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
