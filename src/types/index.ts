export type CareerTrackId = 'track_a_pm' | 'track_b_eng' | 'track_c_cad';

export type ClassifiedTrack = CareerTrackId | 'irrelevant';

export type MatchCategory = 'Strong Match' | 'Possible Match' | 'Low Match';

export type ScoreConfidence = 'high' | 'medium' | 'low';

export type LocationPriorityLevel = 'high' | 'standard' | 'low';

export type WorkPermitCategory =
  | 'Work permit confirmed'
  | 'Sponsorship explicitly offered'
  | 'Sponsorship potentially available'
  | 'Existing work authorisation required'
  | 'Not specified'
  | 'Not verified';

export type JobStatus = 'active' | 'expired' | 'closed' | 'unknown';

export type WorkArrangement = 'Remote' | 'Hybrid' | 'On-site' | 'Not specified';

export type ApplicationStatus =
  | 'New'
  | 'Interested'
  | 'Saved'
  | 'Applied'
  | 'Interview'
  | 'Rejected'
  | 'Closed';

export type SkillLevel = 'professional' | 'academic_project' | 'developing';

export interface SkillEntry {
  name: string;
  level: SkillLevel;
  notes?: string;
}

export interface ExperienceItem {
  company: string;
  role: string;
  durationYears: number;
  summary: string;
  highlights: string[];
  domain: 'automotive_pm' | 'automotive_ops' | 'mechanical_design' | 'other';
}

export interface MatchingWeights {
  experienceRelevance: number; // default 30
  technicalSkills: number;     // default 25
  education: number;           // default 15
  careerTrackRelevance: number;// default 15
  experienceLevel: number;     // default 10
  languageRelocation: number;  // default 5
}

export interface LocationPreferences {
  highPriorityRegions: string[];
  highPriorityCountries: string[];
  lowPriorityCountries: string[];
  adjustments: {
    high: number;
    standard: number;
    low: number;
  };
}

export interface UserProfile {
  fullName: string;
  headline: string;
  totalExperienceYears: number;
  education: Array<{
    degree: string;
    institution: string;
    country: string;
    field: string;
  }>;
  experience: ExperienceItem[];
  skills: SkillEntry[];
  languagesKnown: string[];
  targetCountries: string[];
  enabledTracks: Record<CareerTrackId, boolean>;
  weights: MatchingWeights;
  locationPreferences: LocationPreferences;
}

export interface ScoreBreakdownItem {
  key: keyof MatchingWeights;
  label: string;
  rawScore: number;   // 0..100
  weight: number;     // percentage
  weighted: number;   // contribution
  detail: string;
}

export interface MatchResult {
  score: number; // 0..100 PURE Career Fit Score (independent of location preference)
  category: MatchCategory;
  confidence: ScoreConfidence;
  confidenceReason: string;
  descriptionComplete: boolean;
  domainRelevanceScore: number;        // 0..100 employer/industry domain signal
  responsibilityRelevanceScore: number;// 0..100 actual role responsibility fit
  strengths: string[];
  gaps: string[];
  matchedSkills: Array<{ name: string; level: SkillLevel; mandatory: boolean }>;
  missingSkills: Array<{ name: string; mandatory: boolean }>;
  breakdown: ScoreBreakdownItem[];
  disclaimer: string;
}

export interface Job {
  id: string;
  title: string;
  company: string;
  companyWebsite: string;
  url: string;
  country: string;
  region: string;
  city: string;
  workArrangement: WorkArrangement;
  careerTrack: CareerTrackId;
  description: string;
  originalTitle?: string;
  originalLanguage?: string;
  requiredQualifications: string[];
  preferredQualifications: string[];
  requiredExperience: string;
  requiredExperienceYears: number | null;
  requiredSkills: string[];
  preferredSkills: string[];
  requiredLanguage: string;
  englishRequirement: string;
  localLanguageRequirement: string;
  workPermitStatus: WorkPermitCategory;
  workPermitNotes: string;
  salaryRange: string;
  currency: string;
  employmentType: string;
  postingDate: string | null;
  closingDate: string | null;
  sourceName: string;
  sourceType: string;
  dateCollected: string;
  firstSeenAt?: string;
  lastSeenAt?: string;
  lastVerifiedDate: string;
  status: JobStatus;
  match: MatchResult;
  // Derived discovery ranking (never mutates match.score)
  locationPriority?: LocationPriorityLevel;
  locationAdjustment?: number;
  discoveryScore?: number;
  isManual?: boolean;
  isSample?: boolean;
}

export interface ApplicationRecord {
  jobId: string;
  status: ApplicationStatus;
  saved: boolean;
  applicationDate?: string;
  recruiterName?: string;
  followUpDate?: string;
  interviewDate?: string;
  cvVersion?: string;
  /** Local filename reference only (e.g. Automotive_Engineer_Bosch_Dec2026.pdf). Never stores file bytes or local paths. */
  resumeFileName?: string;
  /** Future-ready optional fields for Google Drive / Google Sheets integration (unused in MVP). */
  driveResumeUrl?: string;
  externalSheetRowId?: string;
  coverLetterNotes?: string;
  notes?: string;
  updatedAt: string;
}

export type SourceType =
  | 'greenhouse'
  | 'lever'
  | 'ashby'
  | 'smartrecruiters'
  | 'arbeitnow'
  | 'jobtech_se'
  | 'mycareersfuture'
  | 'manual_only';

export type SourceClassification =
  | 'automated_api'
  | 'permitted_listing'
  | 'employer_discovery'
  | 'manual_only'
  | 'unavailable'
  | 'not_relevant';

export interface JobSourceConfig {
  id: string;
  name: string;
  type: SourceType;
  classification: SourceClassification;
  endpoint: string;
  website: string;
  countryOrRegion: string;
  company?: string;
  token?: string;
  automated: boolean;
  active: boolean;
  notes?: string;
}

export interface SourceRunResult {
  id: string;
  name: string;
  type: SourceType;
  classification?: SourceClassification;
  website?: string;
  countryOrRegion: string;
  automated: boolean;
  active: boolean;
  status: 'success' | 'failed' | 'skipped' | 'manual_only';
  jobsFetched: number;
  jobsKept: number;
  descriptionsFetched?: number;
  lastSuccessfulCollection: string | null;
  lastError: string | null;
  durationMs: number;
}

export type CollectionRunStatus = 'successful' | 'failed' | 'running' | 'overdue' | 'not_verified';

export interface CollectionRunRecord {
  runId: string;
  startedAt: string;
  finishedAt: string;
  executionSource: 'github_actions' | 'local' | 'unknown';
  triggerEvent: string;
  githubRunId?: string;
  githubRunUrl?: string;
  status: 'successful' | 'failed';
  totalActiveJobs: number;
  newJobs: number;
  updatedJobs: number;
  unchangedJobs: number;
  closedOrExpiredJobs: number;
  duplicatesSkipped: number;
  sourcesSucceeded: number;
  sourcesFailed: number;
  note?: string;
}

export interface CollectionMetadata {
  lastAttemptedAt: string | null;
  lastSuccessfulAt: string | null;
  lastVerifiedGithubActionRunAt?: string | null;
  lastRunExecutionSource?: 'github_actions' | 'local' | 'unknown';
  lastRunStatus?: 'successful' | 'failed' | 'running';
  githubWorkflowUrl?: string;
  scheduleUtc: string;
  scheduleLocalNote: string;
  totalJobsCollected: number;
  totalActiveJobs: number;
  newJobsAdded: number;
  updatedJobsCount?: number;
  unchangedJobsCount?: number;
  duplicatesSkipped: number;
  expiredOrClosedCount: number;
  sourcesSucceededCount?: number;
  failedSourcesCount: number;
  sources: SourceRunResult[];
  history?: CollectionRunRecord[];
  containsSampleData: boolean;
  collectorVersion: string;
}

export interface CountryIntelligence {
  country: string;
  region: 'Europe' | 'Asia' | 'Other';
  industryPresence: string;
  marketObservations: string;
  commonLanguages: string;
  englishEnvironment: string;
  workPermitRoute: string;
  officialImmigrationLink: string;
  officialSourceName: string;
  lastVerifiedDate: string;
  verificationStatus: 'Official link provided — verify current rules before applying';
}

export interface JobFilters {
  search: string;
  country: string;
  region: string;
  locationPriority: string;
  track: string;
  matchCategory: string;
  confidence: string;
  experience: string;
  language: string;
  workPermit: string;
  postingDate: string;
  applicationStatus: string;
  hideStale90: boolean;
  groupByCompany: boolean;
  sortBy: 'discovery_desc' | 'match_desc' | 'newest' | 'company_asc';
}

export type PageId =
  | 'overview'
  | 'discover'
  | 'saved'
  | 'applications'
  | 'countries'
  | 'settings';
