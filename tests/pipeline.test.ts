import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_PROFILE } from '../src/config/defaultProfile.ts';
import {
  classifyCareerTrack,
  detectLanguages,
  detectWorkPermitInfo,
  evaluateJobMatch,
  extractYearsRequired,
  isRelevantEngineeringOrPmJob,
} from '../src/utils/matching.ts';
import { normalizeRawJob } from '../scripts/normalizers/normalize.ts';
import { deduplicateJobs } from '../scripts/deduplication/dedup.ts';
import { parseImportBundle } from '../src/services/storage.ts';

test('career track classification separates PM, Engineering and CAD accurately', () => {
  assert.equal(classifyCareerTrack('Technical Project Manager - Automotive'), 'track_a_pm');
  assert.equal(classifyCareerTrack('Engineering Project Coordinator'), 'track_a_pm');
  assert.equal(classifyCareerTrack('Automotive Validation Engineer'), 'track_b_eng');
  assert.equal(classifyCareerTrack('Mechanical CAD Design Engineer (SolidWorks)'), 'track_c_cad');
  assert.equal(classifyCareerTrack('CATIA V5 Component Designer'), 'track_c_cad');
});

test('relevance filter keeps engineering/PM roles and excludes unrelated roles', () => {
  assert.equal(isRelevantEngineeringOrPmJob('Automotive Project Manager'), true);
  assert.equal(isRelevantEngineeringOrPmJob('Mechanical Design Engineer'), true);
  assert.equal(isRelevantEngineeringOrPmJob('Vehicle Integration Engineer'), true);
  assert.equal(isRelevantEngineeringOrPmJob('Accountant - Payroll'), false);
  assert.equal(isRelevantEngineeringOrPmJob('Manufacturing HR Business Partner - Tires'), false);
  assert.equal(isRelevantEngineeringOrPmJob('Social Media Marketing Manager'), false);
  assert.equal(isRelevantEngineeringOrPmJob('Senior iOS Engineer'), false);
});

test('extractYearsRequired parses common phrasing honestly', () => {
  assert.equal(extractYearsRequired('Requires 5+ years of experience in automotive').years, 5);
  assert.equal(extractYearsRequired('At least 3 years in engineering').years, 3);
  assert.equal(extractYearsRequired('3-6 years of relevant experience').label, '3–6 years');
  assert.equal(extractYearsRequired('No experience count listed').label, 'Not specified');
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
        'We need a Technical Project Manager with 4+ years of automotive project coordination, team leadership, quality control, workflow management, stakeholder reporting, technical documentation and cross-functional coordination. Bachelor or Master degree in Mechanical or Automotive Engineering required. English fluent. Visa sponsorship is available.',
      sourceName: 'Test',
      sourceType: 'greenhouse',
    },
    DEFAULT_PROFILE
  );

  assert.equal(pmJob.careerTrack, 'track_a_pm');
  assert.equal(pmJob.match.category, 'Strong Match');
  assert.ok(pmJob.match.score >= 70, `Expected PM score >= 70, got ${pmJob.match.score}`);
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
  assert.ok(seniorCadJob.match.score <= 55, `Expected senior CAD score <= 55, got ${seniorCadJob.match.score}`);
  assert.ok(seniorCadJob.match.gaps.length >= 2);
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

test('import bundle parser rejects invalid JSON safely', () => {
  const bad = parseImportBundle('{not valid json');
  assert.ok(bad.error);

  const ok = parseImportBundle(JSON.stringify({ applications: { j1: { jobId: 'j1', status: 'Saved', saved: true, updatedAt: '2026-01-01' } } }));
  assert.equal(ok.error, undefined);
  assert.ok(ok.applications?.j1);
});

test('evaluateJobMatch respects disabled track penalty', () => {
  const modifiedProfile = {
    ...DEFAULT_PROFILE,
    enabledTracks: { ...DEFAULT_PROFILE.enabledTracks, track_a_pm: false },
  };
  const on = evaluateJobMatch(
    {
      title: 'Project Coordinator',
      company: 'Test',
      country: 'United Kingdom',
      careerTrack: 'track_a_pm',
      description: 'Automotive project coordination and quality control.',
      requiredSkills: ['Quality control'],
      preferredSkills: [],
      requiredExperienceYears: 3,
      localLanguageRequirement: 'None expected',
      englishRequirement: 'Expected',
      workPermitStatus: 'Not specified',
    },
    DEFAULT_PROFILE
  );
  const off = evaluateJobMatch(
    {
      title: 'Project Coordinator',
      company: 'Test',
      country: 'United Kingdom',
      careerTrack: 'track_a_pm',
      description: 'Automotive project coordination and quality control.',
      requiredSkills: ['Quality control'],
      preferredSkills: [],
      requiredExperienceYears: 3,
      localLanguageRequirement: 'None expected',
      englishRequirement: 'Expected',
      workPermitStatus: 'Not specified',
    },
    modifiedProfile
  );
  assert.ok(off.score < on.score);
});

