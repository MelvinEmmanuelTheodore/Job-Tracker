import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_PROFILE } from '../src/config/defaultProfile.ts';
import {
  classifyCareerTrack,
  classifyTrackWithGate,
  computeLocationRanking,
  detectLanguages,
  detectWorkPermitInfo,
  evaluateJobMatch,
  extractYearsRequired,
  isRelevantEngineeringOrPmJob,
} from '../src/utils/matching.ts';
import { normalizeRawJob, resolveCountryAndCity } from '../scripts/normalizers/normalize.ts';
import { deduplicateJobs } from '../scripts/deduplication/dedup.ts';
import { reconcileJobsWithPrevious } from '../scripts/deduplication/diff.ts';
import { formatIST, getNextScheduledRunIST, isCollectionOverdue } from '../src/utils/format.ts';
import {
  buildApplicationsCsv,
  migrateApplicationRecord,
  migrateProfile,
  parseImportBundle,
} from '../src/services/storage.ts';

test('career track classification separates PM, Engineering and CAD accurately', () => {
  assert.equal(classifyCareerTrack('Technical Project Manager - Automotive'), 'track_a_pm');
  assert.equal(classifyCareerTrack('Engineering Project Coordinator'), 'track_a_pm');
  assert.equal(classifyCareerTrack('Automotive Validation Engineer'), 'track_b_eng');
  assert.equal(classifyCareerTrack('Automobile Engineer'), 'track_b_eng');
  assert.equal(classifyCareerTrack('Mechanical CAD Design Engineer (SolidWorks)'), 'track_c_cad');
  assert.equal(classifyCareerTrack('CATIA V5 Component Designer'), 'track_c_cad');
  assert.equal(classifyCareerTrack('Mechanical Draughtsman'), 'track_c_cad');
});

test('previously identified false positives are cleanly excluded', () => {
  const falsePositives = [
    'Recruiting Coordinator',
    'Software Engineer - C++ On-Vehicle Data',
    'DVM Student Externship/Preceptorship Program — Archer Veterinary Clinic (Sees Exotics)',
    'BestDrive B2B Commercial Tire & Fleet Solutions Sales',
    'ServiceNow Developer – IT Operations Management (ITOM)',
    '(Senior) HR Software Consultant & Implementation Project Manager',
    'Graduate ASIC Front-End Design Engineer',
    'Senior Design Engineer, AEC (Data Centers)',
    'Sustainability Program Manager',
    'Security Program Manager',
    'Manufacturing HR Business Partner - Tires',
    'Senior Cloud Engineer Azure (m/w/d)',
    'IT EDI Integration Project Coordinator',
    'Senior Project Manager D365 CRM',
    'Accountant - Payroll',
    'Social Media Marketing Manager',
  ];
  for (const title of falsePositives) {
    assert.equal(
      isRelevantEngineeringOrPmJob(title, 'Automotive vehicle autonomous company boilerplate'),
      false,
      `Expected false positive to be excluded: ${title}`
    );
    assert.equal(classifyTrackWithGate(title, 'Automotive vehicle boilerplate'), 'irrelevant');
  }
});

test('genuine automotive, mechanical, CAD and TPM roles are preserved', () => {
  const genuine = [
    ['Technical Project Manager - Automotive Delivery', 'Automotive technical project coordination and quality control'],
    ['Mechanical Design Engineer (Machine Design & Product Development)', 'SolidWorks, CATIA V5, GD&T and 3D CAD modelling'],
    ['Automotive Engineer', 'Vehicle diagnostics, testing and validation'],
    ['Manufacturing Engineer', 'Production line process improvement and APQP'],
    ['Product Development Engineer', 'Automotive component development and prototyping'],
    ['Konstrukteur Sondermaschinenbau (w/m/div.)', 'CAD Konstruktion und Maschinenbau'],
    ['TH OE Automotive Engineer', 'OEM automotive engineering role'],
    ['Supplier Quality Engineer', 'Automotive supplier quality, PPAP, FMEA'],
  ];
  for (const [title, desc] of genuine) {
    assert.equal(
      isRelevantEngineeringOrPmJob(title, desc),
      true,
      `Expected genuine role to be KEPT: ${title}`
    );
  }
});

test('extractYearsRequired parses common phrasing honestly', () => {
  assert.equal(extractYearsRequired('Requires 5+ years of experience in automotive').years, 5);
  assert.equal(extractYearsRequired('At least 3 years in engineering').years, 3);
  assert.equal(extractYearsRequired('3-6 years of relevant experience').label, '3–6 years');
  assert.equal(extractYearsRequired('No experience count listed').label, 'Not specified');
});

test('incomplete description triggers low confidence and conservative score cap', () => {
  const sparse = normalizeRawJob(
    {
      externalId: 'sr_sparse_1',
      title: 'TH OE Automotive Engineer',
      company: 'Continental',
      companyWebsite: 'https://jobs.continental.com',
      url: 'https://jobs.smartrecruiters.com/Continental/123',
      locationRaw: 'Bangkok, TH',
      countryHint: 'th',
      description: '',
      sourceName: 'Continental AG',
      sourceType: 'smartrecruiters',
    },
    DEFAULT_PROFILE
  );
  assert.equal(sparse.match.descriptionComplete, false);
  assert.equal(sparse.match.confidence, 'low');
  assert.ok(sparse.match.score <= 68, `Expected conservative cap <= 68, got ${sparse.match.score}`);
});

test('location priority adjusts Discovery Rank without altering Career Fit Score', () => {
  const eu = computeLocationRanking(
    { country: 'Germany', region: 'Europe', match: { score: 80 } as any },
    DEFAULT_PROFILE
  );
  const us = computeLocationRanking(
    { country: 'United States', region: 'Other', match: { score: 85 } as any },
    DEFAULT_PROFILE
  );
  const ca = computeLocationRanking(
    { country: 'Canada', region: 'Other', match: { score: 80 } as any },
    DEFAULT_PROFILE
  );

  assert.equal(eu.priority, 'high');
  assert.equal(eu.adjustment, 10);
  assert.equal(eu.discoveryScore, 90);

  assert.equal(us.priority, 'low');
  assert.equal(us.adjustment, -15);
  assert.equal(us.discoveryScore, 70);

  assert.equal(ca.priority, 'standard');
  assert.equal(ca.adjustment, 0);
  assert.equal(ca.discoveryScore, 80);

  // EU (80 fit -> 90 rank) outranks US (85 fit -> 70 rank) while US stays eligible!
  assert.ok(eu.discoveryScore > us.discoveryScore);
});

test('Arbeitnow country resolution uses city + TLD fallback and never guesses .com', () => {
  assert.equal(
    resolveCountryAndCity('Warrington', undefined, undefined, 'https://www.arbeitnow.co.uk/jobs/abc').country,
    'United Kingdom'
  );
  assert.equal(
    resolveCountryAndCity('Veenendaal', undefined, undefined, 'https://www.arbeitnow.nl/jobs/abc').country,
    'Netherlands'
  );
  assert.equal(
    resolveCountryAndCity('Olten', undefined, undefined, 'https://www.arbeitnow.ch/jobs/abc').country,
    'Switzerland'
  );
  assert.equal(
    resolveCountryAndCity('Remote', undefined, undefined, 'https://www.arbeitnow.com/jobs/abc').country,
    'Not specified'
  );
});

test('matching engine rewards automotive PM fit and avoids inflating senior CAD design', () => {
  const pmJob = normalizeRawJob(
    {
      externalId: 'test_pm_1',
      title: 'Technical Project Manager - Automotive Delivery',
      company: 'Test Mobility GmbH',
      companyWebsite: 'https://example.com',
      url: 'https://example.com/jobs/pm-1',
      locationRaw: 'London, United Kingdom',
      description:
        'We need a Technical Project Manager with 4+ years of experience in automotive project coordination, team leadership, quality control, workflow management, stakeholder reporting, technical documentation and cross-functional coordination. Bachelor or Master degree in Mechanical or Automotive Engineering required. English fluent. Visa sponsorship is available.',
      sourceName: 'Test',
      sourceType: 'greenhouse',
    },
    DEFAULT_PROFILE
  );

  assert.equal(pmJob.careerTrack, 'track_a_pm');
  assert.equal(pmJob.match.category, 'Strong Match');
  assert.ok(pmJob.match.score >= 70);
  assert.equal(pmJob.match.confidence, 'high');
  assert.equal(pmJob.workPermitStatus, 'Sponsorship explicitly offered');

  const seniorCadJob = normalizeRawJob(
    {
      externalId: 'test_cad_senior',
      title: 'Senior Automotive Design Engineer - BIW CATIA V5',
      company: 'Test OEM AG',
      companyWebsite: 'https://example.com',
      url: 'https://example.com/jobs/cad-senior',
      locationRaw: 'Munich, Germany',
      description:
        'Requires 8+ years professional automotive design experience in CATIA V5, GD&T and body-in-white component design. Fluent German required. Must already have right to work in Germany.',
      sourceName: 'Test',
      sourceType: 'greenhouse',
    },
    DEFAULT_PROFILE
  );

  assert.equal(seniorCadJob.careerTrack, 'track_c_cad');
  assert.ok(seniorCadJob.match.score <= 52);
  assert.equal(seniorCadJob.workPermitStatus, 'Existing work authorisation required');
});

test('deduplication removes duplicate URLs and company/title/location matches', () => {
  const j1 = normalizeRawJob(
    {
      externalId: 'a1',
      title: 'Automotive Project Engineer',
      company: 'Acme Auto',
      companyWebsite: 'https://acme.example',
      url: 'https://acme.example/jobs/123?utm_source=board',
      locationRaw: 'Berlin, Germany',
      description: 'Automotive project coordination role.',
      sourceName: 'S1',
      sourceType: 'greenhouse',
    },
    DEFAULT_PROFILE
  );
  const j2 = normalizeRawJob(
    {
      externalId: 'a2',
      title: 'Automotive Project Engineer',
      company: 'Acme Auto',
      companyWebsite: 'https://acme.example',
      url: 'https://acme.example/jobs/123?utm_source=other',
      locationRaw: 'Berlin, Germany',
      description: 'Duplicate posting.',
      sourceName: 'S2',
      sourceType: 'lever',
    },
    DEFAULT_PROFILE
  );
  const j3 = normalizeRawJob(
    {
      externalId: 'a3',
      title: 'Mechanical Validation Engineer',
      company: 'Acme Auto',
      companyWebsite: 'https://acme.example',
      url: 'https://acme.example/jobs/456',
      locationRaw: 'Munich, Germany',
      description: 'Testing & validation of EV components.',
      sourceName: 'S1',
      sourceType: 'greenhouse',
    },
    DEFAULT_PROFILE
  );

  const res = deduplicateJobs([j1, j2, j3]);
  assert.equal(res.unique.length, 2);
  assert.equal(res.duplicatesSkipped, 1);
});

test('language and work-permit detectors return honest labels', () => {
  const lang = detectLanguages('Fluent German required and English is a plus.', 'Germany');
  assert.match(lang.localLanguageRequirement, /German/);

  const wp = detectWorkPermitInfo('Join our engineering team in Rotterdam.');
  assert.equal(wp.status, 'Not specified');
});

test('localStorage migration preserves legacy records and handles resumeFileName export/import + CSV', () => {
  const migratedApp = migrateApplicationRecord({
    jobId: 'legacy_1',
    status: 'Applied',
    saved: true,
    notes: 'Old note kept intact',
    updatedAt: '2026-12-01T00:00:00Z',
  });
  assert.equal(migratedApp.notes, 'Old note kept intact');
  assert.equal(migratedApp.resumeFileName, undefined);

  const migratedProf = migrateProfile({ headline: 'Custom headline' });
  assert.equal(migratedProf.headline, 'Custom headline');
  assert.equal(migratedProf.locationPreferences.adjustments.low, -15);

  const bundleJson = JSON.stringify({
    applications: {
      j1: {
        jobId: 'j1',
        status: 'Applied',
        saved: true,
        resumeFileName: 'Automotive_Engineer_Bosch_Dec2026.pdf',
        cvVersion: 'Track B v2',
        updatedAt: '2026-12-21T00:00:00Z',
      },
    },
  });
  const parsed = parseImportBundle(bundleJson);
  assert.equal(parsed.error, undefined);
  assert.equal(parsed.applications?.j1.resumeFileName, 'Automotive_Engineer_Bosch_Dec2026.pdf');

  const bad = parseImportBundle('{not valid json');
  assert.ok(bad.error);

  const csv = buildApplicationsCsv(parsed.applications!, []);
  assert.match(csv, /Resume File Name/);
  assert.match(csv, /Automotive_Engineer_Bosch_Dec2026\.pdf/);
});

test('evaluateJobMatch respects disabled track penalty', () => {
  const modifiedProfile = {
    ...DEFAULT_PROFILE,
    enabledTracks: { ...DEFAULT_PROFILE.enabledTracks, track_a_pm: false },
  };
  const base = {
    title: 'Project Coordinator',
    company: 'Test',
    country: 'United Kingdom',
    careerTrack: 'track_a_pm' as const,
    description: 'Automotive project coordination and quality control with full description of responsibilities and stakeholder reporting for vehicle delivery programs.',
    requiredSkills: ['Quality control'],
    preferredSkills: [],
    requiredExperienceYears: 3,
    localLanguageRequirement: 'None expected',
    englishRequirement: 'Expected',
    workPermitStatus: 'Not specified' as const,
  };
  const on = evaluateJobMatch(base, DEFAULT_PROFILE);
  const off = evaluateJobMatch(base, modifiedProfile);
  assert.ok(off.score < on.score);
});

test('reconcileJobsWithPrevious tracks new, updated, unchanged, closed and preserves firstSeenAt', () => {
  const t1 = '2026-12-20T05:00:00.000Z';
  const t2 = '2026-12-21T05:00:00.000Z';

  const prevSame = normalizeRawJob(
    {
      externalId: 'j_same',
      title: 'Automotive Engineer',
      company: 'Acme Auto',
      companyWebsite: 'https://acme.example',
      url: 'https://acme.example/jobs/same',
      locationRaw: 'Munich, Germany',
      description: 'Vehicle testing and diagnostics engineering role.',
      sourceName: 'SourceOK',
      sourceType: 'greenhouse',
    },
    DEFAULT_PROFILE,
    t1
  );
  prevSame.firstSeenAt = t1;
  prevSame.lastSeenAt = t1;

  const prevUpdated = normalizeRawJob(
    {
      externalId: 'j_upd_old_id',
      title: 'Mechanical Design Engineer',
      company: 'Acme Auto',
      companyWebsite: 'https://acme.example',
      url: 'https://acme.example/jobs/upd?utm_source=old',
      locationRaw: 'Stuttgart, Germany',
      description: 'Old description text.',
      sourceName: 'SourceOK',
      sourceType: 'greenhouse',
    },
    DEFAULT_PROFILE,
    t1
  );
  prevUpdated.firstSeenAt = t1;

  const prevVanished = normalizeRawJob(
    {
      externalId: 'j_gone',
      title: 'Quality Engineer',
      company: 'Acme Auto',
      companyWebsite: 'https://acme.example',
      url: 'https://acme.example/jobs/gone',
      locationRaw: 'Berlin, Germany',
      description: 'Supplier quality.',
      sourceName: 'SourceOK',
      sourceType: 'greenhouse',
    },
    DEFAULT_PROFILE,
    t1
  );

  const prevFromFailed = normalizeRawJob(
    {
      externalId: 'j_fail',
      title: 'Manufacturing Engineer',
      company: 'FailCo',
      companyWebsite: 'https://fail.example',
      url: 'https://fail.example/jobs/1',
      locationRaw: 'Stockholm, Sweden',
      description: 'Production engineering.',
      sourceName: 'SourceFailed',
      sourceType: 'jobtech_se',
    },
    DEFAULT_PROFILE,
    t1
  );

  // Incoming: same unchanged, updated with CHANGED ID & description (same canonical URL -> MUST NOT count as new!), plus 1 truly new job
  const incSame = { ...prevSame, dateCollected: t2 };
  const incUpdated = normalizeRawJob(
    {
      externalId: 'j_upd_new_id',
      title: 'Mechanical Design Engineer',
      company: 'Acme Auto',
      companyWebsite: 'https://acme.example',
      url: 'https://acme.example/jobs/upd?utm_source=new',
      locationRaw: 'Stuttgart, Germany',
      description: 'Updated description with SolidWorks and CATIA V5.',
      sourceName: 'SourceOK',
      sourceType: 'greenhouse',
    },
    DEFAULT_PROFILE,
    t2
  );
  const incNew = normalizeRawJob(
    {
      externalId: 'j_brand_new',
      title: 'Technical Project Manager',
      company: 'NewCorp',
      companyWebsite: 'https://new.example',
      url: 'https://new.example/jobs/99',
      locationRaw: 'London, United Kingdom',
      description: 'Automotive technical project management.',
      sourceName: 'SourceOK',
      sourceType: 'ashby',
    },
    DEFAULT_PROFILE,
    t2
  );

  const { merged, diff } = reconcileJobsWithPrevious(
    [incSame, incUpdated, incNew],
    [prevSame, prevUpdated, prevVanished, prevFromFailed],
    new Set(['SourceOK']),
    new Set(['SourceOK', 'SourceFailed']),
    t2
  );

  assert.equal(diff.newJobs, 1, 'Only truly new URL/ID should count as new');
  assert.equal(diff.updatedJobs, 1, 'Canonical URL match with changed description must count as updated');
  assert.equal(diff.unchangedJobs, 1);
  assert.equal(diff.closedOrExpiredJobs, 1);

  const updatedAfter = merged.find((j) => j.id === 'j_upd_old_id');
  assert.ok(updatedAfter, 'Stable previous ID must be preserved');
  assert.equal(updatedAfter?.firstSeenAt, t1, 'firstSeenAt must be preserved');
  assert.equal(updatedAfter?.lastSeenAt, t2, 'lastSeenAt must advance to latest run');

  const vanishedAfter = merged.find((j) => j.id === 'j_gone');
  assert.equal(vanishedAfter?.status, 'closed');

  const failedAfter = merged.find((j) => j.id === 'j_fail');
  assert.equal(failedAfter?.status, 'unknown', 'Failed source job must not be falsely closed');
});

test('IST formatting and 36-hour overdue detection work accurately', () => {
  const ist = formatIST('2026-12-21T05:00:00.000Z');
  assert.match(ist, /IST$/);
  assert.match(ist, /10:30/i);

  const next = getNextScheduledRunIST(new Date('2026-12-21T04:00:00.000Z'));
  assert.match(next, /10:30/i);

  const now = new Date('2026-12-21T12:00:00.000Z').getTime();
  assert.equal(isCollectionOverdue('2026-12-20T06:00:00.000Z', 36, now), false); // 30h ago
  assert.equal(isCollectionOverdue('2026-12-19T22:00:00.000Z', 36, now), true);  // 38h ago
  assert.equal(isCollectionOverdue(null, 36, now), false);
});
