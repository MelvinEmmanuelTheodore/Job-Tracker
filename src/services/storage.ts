import type { ApplicationRecord, Job, JobFilters, UserProfile } from '../types/index.ts';
import { DEFAULT_PROFILE } from '../config/defaultProfile.ts';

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
  track: 'ALL',
  matchCategory: 'ALL',
  experience: 'ALL',
  language: 'ALL',
  workPermit: 'ALL',
  postingDate: 'ALL',
  applicationStatus: 'ALL',
  sortBy: 'match_desc',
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

export function loadApplications(): Record<string, ApplicationRecord> {
  const data = safeRead<unknown>(KEYS.applications, {});
  if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
  return data as Record<string, ApplicationRecord>;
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

export function loadProfile(): UserProfile {
  const data = safeRead<Partial<UserProfile> | null>(KEYS.profile, null);
  if (!data || typeof data !== 'object') return DEFAULT_PROFILE;
  return {
    ...DEFAULT_PROFILE,
    ...data,
    education: Array.isArray(data.education) ? data.education : DEFAULT_PROFILE.education,
    experience: Array.isArray(data.experience) ? data.experience : DEFAULT_PROFILE.experience,
    skills: Array.isArray(data.skills) ? data.skills : DEFAULT_PROFILE.skills,
    languagesKnown: Array.isArray(data.languagesKnown) ? data.languagesKnown : DEFAULT_PROFILE.languagesKnown,
    targetCountries: Array.isArray(data.targetCountries) ? data.targetCountries : DEFAULT_PROFILE.targetCountries,
    enabledTracks: {
      ...DEFAULT_PROFILE.enabledTracks,
      ...(data.enabledTracks ?? {}),
    },
    weights: {
      ...DEFAULT_PROFILE.weights,
      ...(data.weights ?? {}),
    },
  };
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
    schemaVersion: 1,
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
      result.applications = parsed.applications;
    }
    if (Array.isArray(parsed.manualJobs)) {
      result.manualJobs = parsed.manualJobs.filter((j: unknown) => Boolean(j && typeof j === 'object' && (j as Job).id && (j as Job).title));
    }
    if (parsed.profile && typeof parsed.profile === 'object') {
      result.profile = {
        ...DEFAULT_PROFILE,
        ...parsed.profile,
        enabledTracks: {
          ...DEFAULT_PROFILE.enabledTracks,
          ...(parsed.profile.enabledTracks ?? {}),
        },
        weights: {
          ...DEFAULT_PROFILE.weights,
          ...(parsed.profile.weights ?? {}),
        },
      };
    }

    if (!result.applications && !result.manualJobs && !result.profile) {
      return { error: 'File does not contain recognizable applications, manualJobs, or profile data.' };
    }
    return result;
  } catch (err) {
    return { error: `Invalid JSON file: ${err instanceof Error ? err.message : String(err)}` };
  }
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

