import type {
  CareerTrackId,
  Job,
  MatchCategory,
  MatchResult,
  ScoreBreakdownItem,
  SkillLevel,
  UserProfile,
  WorkPermitCategory,
} from '../types/index.ts';

// Keywords for classifying jobs into the 3 career tracks
const TRACK_A_PM_KEYWORDS = [
  'project manager',
  'technical project manager',
  'engineering project manager',
  'automotive project manager',
  'project engineer',
  'project coordinator',
  'engineering project coordinator',
  'program coordinator',
  'programme coordinator',
  'program manager',
  'programme manager',
  'technical program manager',
  'delivery manager',
  'engineering operations manager',
  'technical operations',
  'project planning',
  'project execution',
  'product development coordinator',
  'launch manager',
  'pmo',
  'project lead',
  'projektmanager',
  'projektleiter',
  'projektkoordinator',
  'operations manager',
  'service manager',
  'workshop manager',
];

const TRACK_C_CAD_KEYWORDS = [
  'cad designer',
  'cad engineer',
  'mechanical design engineer',
  'automotive design engineer',
  'product design engineer',
  'design engineer',
  '3d modelling',
  '3d modeling',
  'mechanical cad',
  'catia',
  'solidworks',
  'siemens nx',
  'nx designer',
  'component design engineer',
  'vehicle design engineer',
  'konstrukteur',
  'konstruktionsingenieur',
  'mechanical designer',
  'packaging engineer',
  'cad specialist',
  'fixture design',
  'tooling design',
];

const TRACK_B_ENG_KEYWORDS = [
  'automotive engineer',
  'mechanical engineer',
  'product engineer',
  'r&d engineer',
  'research and development engineer',
  'vehicle integration',
  'manufacturing engineer',
  'component engineer',
  'validation engineer',
  'testing engineer',
  'test engineer',
  'mechanical project engineer',
  'technical specialist',
  'automotive systems',
  'vehicle engineering',
  'transportation engineer',
  'systems engineer',
  'quality engineer',
  'service engineer',
  'field engineer',
  'reliability engineer',
  'homologation',
  'industrial engineer',
  'mechatronics engineer',
  'diagnostics engineer',
  'powertrain engineer',
  'thermal engineer',
  'production engineer',
  'process engineer',
  'fahrzeugtechnik',
  'maschinenbau',
];

// Technical skill dictionary for automatic extraction from job descriptions
const SKILL_PATTERNS: Array<{ name: string; regex: RegExp }> = [
  { name: 'SolidWorks', regex: /\bsolid\s?works\b/i },
  { name: 'CATIA V5', regex: /\bcatia(\s*v[456])?\b/i },
  { name: 'Siemens NX', regex: /\b(siemens\s+nx|\bnx\s+cad\b|\bunigraphics\b)/i },
  { name: 'AutoCAD', regex: /\bautocad\b/i },
  { name: 'Fusion 360', regex: /\bfusion\s?360\b/i },
  { name: 'PTC Creo', regex: /\b(ptc\s+)?creo\b|\bpro\/?e(ngineer)?\b/i },
  { name: 'ANSYS Fluent', regex: /\bansys(\s+fluent)?\b/i },
  { name: 'Abaqus', regex: /\babaqus\b/i },
  { name: 'GD&T', regex: /\bgd&t\b|geometric dimensioning/i },
  { name: 'MATLAB', regex: /\bmatlab\b|\bsimulink\b/i },
  { name: 'Python', regex: /\bpython\b/i },
  { name: 'Project planning', regex: /\bproject planning\b|\bms project\b|\bschedule management\b|\bmilestones?\b/i },
  { name: 'Technical project coordination', regex: /\bproject coordinat|\btechnical project|\bprogram management\b|\bprogramme management\b|\bpmo\b/i },
  { name: 'Team leadership', regex: /\bteam lead|\bpeople management\b|\bmanage a team\b|\bleading teams?\b|\bmanaging.*engineers\b/i },
  { name: 'Workflow management', regex: /\bworkflow\b|\bprocess improvement\b|\boperations management\b|\bkanban\b|\bjira\b/i },
  { name: 'Quality control', regex: /\bquality control\b|\bquality assurance\b|\bapqp\b|\bppap\b|\bfmea\b|\biso\s*9001\b|\biatf\s*16949\b/i },
  { name: 'Technical documentation', regex: /\btechnical documentation\b|\bdocumentation\b|\bwork instructions?\b|\bsop\b/i },
  { name: 'Stakeholder reporting', regex: /\bstakeholder|\breporting\b|\bkpi\b|\bstatus updates?\b/i },
  { name: 'Automotive systems', regex: /\bautomotive\b|\bpowertrain\b|\bdrivetrain\b|\bchassis\b|\bbraking\b|\bvehicle\b|\bev\b|\belectric vehicle\b/i },
  { name: 'Workshop operations', regex: /\bworkshop\b|\baftersales\b|\bservice repair\b|\bvehicle maintenance\b/i },
  { name: 'Diagnostics', regex: /\bdiagnostic|\btroubleshooting\b|\bfault finding\b|\broot cause\b/i },
  { name: 'Parts procurement', regex: /\bprocurement\b|\bsupplier|\bvendor\b|\bbom\b|\bbill of materials\b/i },
  { name: 'Inventory management', regex: /\binventory\b|\bspare parts\b|\bstock control\b/i },
  { name: 'Cross-functional coordination', regex: /\bcross[- ]functional\b|\bmultidisciplinary\b|\bmulti[- ]disciplinary\b/i },
  { name: 'Mechanical engineering fundamentals', regex: /\bmechanical engineering\b|\bmechanical systems?\b|\bthermodynamics\b|\bmechanics\b/i },
  { name: 'CAD/PLM', regex: /\bplm\b|\bteamcenter\b|\bwindchill\b|\b3d cad\b/i },
  { name: 'CAN / Embedded', regex: /\bcan\s?bus\b|\bautosar\b|\bembedded c\b|\bhil\b|\bsil\b/i },
  { name: 'DFM/DFA', regex: /\bdfm\b|\bdfa\b|design for manufactur/i },
  { name: 'Agile / Scrum', regex: /\bagile\b|\bscrum\b|\bpince2\b|\bpmp\b/i },
  { name: 'SAP / ERP', regex: /\bsap\b|\berp\b/i },
];

export function classifyCareerTrack(title: string, description = ''): CareerTrackId {
  const t = title.toLowerCase();
  const d = description.toLowerCase().slice(0, 1200);

  let pmScore = 0;
  let cadScore = 0;
  let engScore = 0;

  for (const kw of TRACK_A_PM_KEYWORDS) {
    if (t.includes(kw)) pmScore += 4;
    else if (d.includes(kw)) pmScore += 0.5;
  }
  for (const kw of TRACK_C_CAD_KEYWORDS) {
    if (t.includes(kw)) cadScore += 4;
    else if (d.includes(kw)) cadScore += 0.5;
  }
  for (const kw of TRACK_B_ENG_KEYWORDS) {
    if (t.includes(kw)) engScore += 3.5;
    else if (d.includes(kw)) engScore += 0.4;
  }

  // Specific tie-breakers on job title
  if (/\b(project|program|programme|delivery|operations|pmo)\s+(manager|coordinator|lead)\b/i.test(t)) {
    pmScore += 5;
  }
  if (/\b(cad|catia|solidworks|siemens nx)\b/i.test(t) || /\bmechanical design\b/i.test(t)) {
    cadScore += 5;
  }

  if (pmScore >= cadScore && pmScore >= engScore && pmScore > 0) return 'track_a_pm';
  if (cadScore > engScore && cadScore > 0) return 'track_c_cad';
  return 'track_b_eng';
}

export function isRelevantEngineeringOrPmJob(title: string, description = ''): boolean {
  const t = title.toLowerCase();
  // Exclude clearly unrelated roles early (even if "manufacturing" or "automotive" appears in HR/finance/strategy titles)
  const hardExclude = /\b(hr business partner|human resources|talent acquisition|recruiter|payroll|accountant|accounting|paralegal|legal counsel|nurse|chef|cook|barista|cashier|social media|copywriter|marketing manager|seo)\b/i;
  if (hardExclude.test(t)) return false;

  const excludeTitle = /\b(account executive|sales executive|graphic designer|ux designer|ui designer|product designer.*web|warehouse operative|forklift|lawyer|financial analyst|finance & operations|finance manager|business operations|strategy & business|product strategy|sales operations|revenue operations|people operations|retail operations|customer operations|frontend|back[- ]?end|full[- ]?stack|react|node\.js|ios engineer|android engineer|devops|site reliability|data scientist|machine learning engineer|cloud architect|cybersecurity|security engineer|software engineer|sre\b|firmware engineer|embedded software|shift \/ team lead.*3rd shift)\b/i;
  if (excludeTitle.test(t)) {
    // Allow technical/hardware/automotive exceptions
    if (!/\b(automotive|mechanical|cad|vehicle|industrial engineer|validation engineer|test engineer|catia|solidworks|siemens nx)\b/i.test(t)) {
      return false;
    }
  }
  // Keep if title matches any of our 3 track keywords or core engineering nouns
  const relevantTitle = /\b(project|program|programme|coordinator|delivery|operations|automotive|mechanical|vehicle|cad|catia|solidworks|siemens nx|nx\b|design engineer|product engineer|r&d|validation|test engineer|testing|manufacturing|component|systems engineer|quality engineer|service engineer|reliability|industrial engineer|mechatronic|powertrain|chassis|thermal|tooling|fixture|homologation|aftersales|workshop|technical specialist|fleet|diagnostics|packaging|konstrukteur|projektmanager|projektleiter|fahrzeug)\b/i;
  if (relevantTitle.test(t)) return true;

  // Fallback check on strong automotive + engineering signal in description
  const d = description.toLowerCase().slice(0, 1000);
  return /\b(automotive|vehicle|mechanical engineering)\b/.test(d) && /\b(engineer|manager|coordinator|designer)\b/.test(t);
}

export function extractYearsRequired(text: string): { label: string; years: number | null } {
  const patterns = [
    /(\d{1,2})\s*\+\s*years?\s+(?:of\s+)?(?:relevant\s+|professional\s+|experience|work)/i,
    /minimum\s+(?:of\s+)?(\d{1,2})\s*years?/i,
    /at\s+least\s+(\d{1,2})\s*years?/i,
    /(\d{1,2})\s*(?:to|-|–)\s*(\d{1,2})\s*years?\s+(?:of\s+)?(?:relevant\s+|experience)/i,
    /(\d{1,2})\s*\+?\s*years?\s+(?:in|of)\s+[a-z\s]{2,25}(?:role|engineering|management|design)/i,
  ];
  for (const rx of patterns) {
    const m = text.match(rx);
    if (m) {
      const y1 = Number.parseInt(m[1], 10);
      if (y1 >= 0 && y1 <= 25) {
        if (m[2]) {
          const y2 = Number.parseInt(m[2], 10);
          return { label: `${y1}–${y2} years`, years: y1 };
        }
        return { label: `${y1}+ years`, years: y1 };
      }
    }
  }
  return { label: 'Not specified', years: null };
}

export function extractSkillsFromText(text: string): string[] {
  const found: string[] = [];
  for (const p of SKILL_PATTERNS) {
    if (p.regex.test(text)) found.push(p.name);
  }
  return found;
}

export function detectWorkPermitInfo(
  text: string,
  metadataVisaFlag?: boolean
): { status: WorkPermitCategory; notes: string } {
  const lower = text.toLowerCase();
  if (metadataVisaFlag === true) {
    return {
      status: 'Sponsorship explicitly offered',
      notes: 'Source feed explicitly flags visa sponsorship as available (verify conditions on posting).',
    };
  }
  if (
    /visa sponsorship (is )?(available|provided|offered)|we (offer|provide) (visa )?sponsorship|relocation (package|assistance|support) (and|&)? ?visa/i.test(
      lower
    )
  ) {
    return {
      status: 'Sponsorship explicitly offered',
      notes: 'Mentioned in posting text — verify eligibility and current rules directly with employer.',
    };
  }
  if (
    /(unable to|cannot|do not|does not|no) (offer|provide|sponsor) (visa )?sponsorship|must (already )?(have|hold|possess) (the )?(right|eligibility|authorization|authorisation) to work|no sponsorship|without sponsorship|citizens? only/i.test(
      lower
    )
  ) {
    return {
      status: 'Existing work authorisation required',
      notes: 'Posting indicates existing work authorisation is required / no sponsorship.',
    };
  }
  if (/relocation (assistance|support|package)|open to international|work permit support/i.test(lower)) {
    return {
      status: 'Sponsorship potentially available',
      notes: 'Relocation or international applicant support mentioned; confirm visa sponsorship directly.',
    };
  }
  return {
    status: 'Not specified',
    notes: 'Work permit / sponsorship status is not stated in the posting.',
  };
}

export function detectLanguages(text: string, country: string): {
  requiredLanguage: string;
  englishRequirement: string;
  localLanguageRequirement: string;
} {
  const lower = text.toLowerCase();
  const hasEnglish = /\benglish\b/.test(lower);
  const localLangMap: Array<{ lang: string; rx: RegExp; countries?: string[] }> = [
    { lang: 'German', rx: /\b(german|deutsch)\b/i },
    { lang: 'French', rx: /\b(french|français|francais)\b/i },
    { lang: 'Dutch', rx: /\b(dutch|nederlands)\b/i },
    { lang: 'Spanish', rx: /\b(spanish|español|espanol)\b/i },
    { lang: 'Italian', rx: /\b(italian|italiano)\b/i },
    { lang: 'Swedish', rx: /\b(swedish|svenska)\b/i },
    { lang: 'Polish', rx: /\b(polish|polski)\b/i },
    { lang: 'Japanese', rx: /\b(japanese|jlpt|n[123])\b/i },
    { lang: 'Korean', rx: /\b(korean|topik)\b/i },
    { lang: 'Mandarin Chinese', rx: /\b(mandarin|chinese)\b/i },
    { lang: 'Czech', rx: /\bczech\b/i },
    { lang: 'Hungarian', rx: /\bhungarian\b/i },
    { lang: 'Romanian', rx: /\bromanian\b/i },
  ];

  const foundLocal: string[] = [];
  for (const item of localLangMap) {
    if (item.rx.test(lower)) foundLocal.push(item.lang);
  }

  const mandatoryLocal = foundLocal.filter((lang) => {
    const rx = new RegExp(
      `(fluent|native|proficient|business|required|mandatory|c1|c2|b2)[^.]{0,30}${lang}|${lang}[^.]{0,30}(fluent|native|required|mandatory|essential|must|c1|c2|b2)`,
      'i'
    );
    return rx.test(text);
  });

  let englishRequirement = 'Not specified';
  if (hasEnglish) {
    englishRequirement = /fluent english|business english|english.*(required|essential|mandatory)|excellent english/i.test(text)
      ? 'Required / Fluent'
      : 'Mentioned';
  } else if (['United Kingdom', 'Ireland', 'Canada', 'Australia', 'New Zealand', 'Singapore'].includes(country)) {
    englishRequirement = 'Expected (primary working language)';
  }

  let localLanguageRequirement = 'Not specified';
  if (mandatoryLocal.length > 0) {
    localLanguageRequirement = `${mandatoryLocal.join(', ')} (likely required)`;
  } else if (foundLocal.length > 0) {
    localLanguageRequirement = `${foundLocal.join(', ')} (mentioned — verify if mandatory)`;
  } else if (['United Kingdom', 'Ireland', 'Australia', 'New Zealand', 'Singapore'].includes(country)) {
    localLanguageRequirement = 'None expected';
  } else if (['Germany', 'Austria', 'Switzerland', 'France', 'Japan', 'South Korea', 'China'].includes(country)) {
    localLanguageRequirement = 'Not confirmed (check posting)';
  }

  const requiredLanguage =
    mandatoryLocal.length > 0
      ? `English + ${mandatoryLocal.join(', ')}`
      : hasEnglish
      ? 'English'
      : foundLocal.length > 0
      ? foundLocal.join(', ')
      : 'Not specified';

  return { requiredLanguage, englishRequirement, localLanguageRequirement };
}

export function evaluateJobMatch(
  job: Pick<
    Job,
    | 'title'
    | 'company'
    | 'country'
    | 'careerTrack'
    | 'description'
    | 'requiredSkills'
    | 'preferredSkills'
    | 'requiredExperienceYears'
    | 'localLanguageRequirement'
    | 'englishRequirement'
    | 'workPermitStatus'
  >,
  profile: UserProfile
): MatchResult {
  const weights = profile.weights;
  const totalWeight =
    weights.experienceRelevance +
    weights.technicalSkills +
    weights.education +
    weights.careerTrackRelevance +
    weights.experienceLevel +
    weights.languageRelocation || 100;

  const fullText = `${job.title} ${job.description}`.toLowerCase();
  const titleLower = job.title.toLowerCase();

  const strengths: string[] = [];
  const gaps: string[] = [];

  // Map user's skills by lowercase name
  const userSkillMap = new Map<string, SkillLevel>();
  for (const s of profile.skills) {
    userSkillMap.set(s.name.toLowerCase(), s.level);
  }

  // 1. Experience Relevance (default 30%)
  let expRelScore = 42;
  const isAutomotive = /\b(automotive|vehicle|ev\b|electric vehicle|powertrain|drivetrain|chassis|aftersales|mobility|fleet|autonomous|motorsport|tier[- ]?1|oem|truck|bus)\b/i.test(fullText);
  const isMechanicalOrIndustrial = /\b(mechanical|industrial|manufacturing|robotics|machinery|hardware|engineering|aerospace|evtol|rail|energy)\b/i.test(fullText);
  const isPmOps = /\b(project|program|programme|delivery|coordination|operations|workflow|quality|reporting|stakeholder|workshop|procurement|inventory)\b/i.test(fullText);
  const asksHeavyCoreDesign = /\b(senior|lead|principal|staff)\b.*\b(design engineer|cad|chassis design|biw|body[- ]in[- ]white|casting|injection mold)\b/i.test(titleLower)
    || /\b(5\+|6\+|7\+|8\+|10\+)\s*years?[^.]{0,50}(cad|catia|solidworks|siemens nx|automotive design|component design)\b/i.test(fullText);

  if (isAutomotive) {
    expRelScore += 30;
    strengths.push('Relevant automotive / mobility domain aligns with your TCP International & Shanthi Auto Care background.');
  } else if (isMechanicalOrIndustrial) {
    expRelScore += 18;
    strengths.push('Mechanical / industrial engineering sector aligns with your engineering foundation.');
  }

  if (isPmOps) {
    expRelScore += 22;
    if (job.careerTrack === 'track_a_pm') {
      strengths.push('Technical project delivery, team coordination (30-member team) and QC experience strongly match this role.');
    }
  }

  // Honesty guardrail: do not overstate CAD/design experience
  if (job.careerTrack === 'track_c_cad') {
    if (asksHeavyCoreDesign) {
      expRelScore -= 30;
      gaps.push('Role requests substantial professional CAD/design engineering experience beyond what is currently demonstrated.');
    } else {
      expRelScore -= 10;
      gaps.push('Your CAD/3D modelling is primarily academic/project & limited workshop use — highlight portfolio work.');
    }
  }

  // Heavy unrelated software/electrical specialization check
  if (/\b(embedded software|firmware|autosar|fpga|asic|pcb layout|high voltage inverter design|battery cell chemistry)\b/i.test(titleLower)) {
    expRelScore -= 25;
    gaps.push('Role focuses on specialised electronics/embedded/chemistry areas outside your core experience.');
  }

  expRelScore = Math.max(10, Math.min(100, Math.round(expRelScore)));

  // 2. Technical & Professional Skills (default 25%)
  const reqSkills = job.requiredSkills.length > 0 ? job.requiredSkills : extractSkillsFromText(fullText);
  const prefSkills = job.preferredSkills || [];

  const matchedSkills: Array<{ name: string; level: SkillLevel; mandatory: boolean }> = [];
  const missingSkills: Array<{ name: string; mandatory: boolean }> = [];

  let earnedSkillPoints = 0;
  let maxSkillPoints = 0;

  for (const sk of reqSkills) {
    maxSkillPoints += 1;
    const lvl = userSkillMap.get(sk.toLowerCase());
    if (lvl) {
      matchedSkills.push({ name: sk, level: lvl, mandatory: true });
      if (lvl === 'professional') earnedSkillPoints += 1;
      else if (lvl === 'academic_project') earnedSkillPoints += 0.72;
      else earnedSkillPoints += 0.45;
    } else {
      missingSkills.push({ name: sk, mandatory: true });
    }
  }

  for (const sk of prefSkills) {
    if (reqSkills.some((r) => r.toLowerCase() === sk.toLowerCase())) continue;
    maxSkillPoints += 0.4;
    const lvl = userSkillMap.get(sk.toLowerCase());
    if (lvl) {
      matchedSkills.push({ name: sk, level: lvl, mandatory: false });
      earnedSkillPoints += lvl === 'professional' ? 0.4 : 0.25;
    } else {
      missingSkills.push({ name: sk, mandatory: false });
    }
  }

  let techSkillScore = maxSkillPoints > 0 ? Math.round((earnedSkillPoints / maxSkillPoints) * 100) : 55;
  techSkillScore = Math.max(15, Math.min(100, techSkillScore));

  const profMatched = matchedSkills.filter((s) => s.level === 'professional').map((s) => s.name);
  const acadMatched = matchedSkills.filter((s) => s.level === 'academic_project').map((s) => s.name);
  const devMatched = matchedSkills.filter((s) => s.level === 'developing').map((s) => s.name);

  if (profMatched.length > 0) {
    strengths.push(`Professionally demonstrated skills match: ${profMatched.slice(0, 4).join(', ')}.`);
  }
  if (acadMatched.length > 0) {
    strengths.push(`Academic/project skills relevant: ${acadMatched.slice(0, 4).join(', ')} (not yet extensive industry use).`);
  }
  if (devMatched.length > 0) {
    gaps.push(`Basic/developing familiarity only with: ${devMatched.slice(0, 3).join(', ')}.`);
  }
  const missingReq = missingSkills.filter((s) => s.mandatory).map((s) => s.name);
  if (missingReq.length > 0) {
    gaps.push(`Listed skills not yet on profile: ${missingReq.slice(0, 4).join(', ')}.`);
  }

  // 3. Education & Qualifications (default 15%)
  let eduScore = 65;
  const asksPhd = /\bph\.?d\b|\bdoctorate\b/i.test(fullText) && !/\bph\.?d.*preferred|plus|bonus\b/i.test(fullText);
  const asksMscAuto = /\b(master'?s|msc|m\.?eng|m\.?sc)\b/i.test(fullText) && /\b(automotive|mechanical|engineering)\b/i.test(fullText);
  const asksDegEng = /\b(bachelor'?s|b\.?eng|b\.?e\.?|b\.?sc|degree in (mechanical|automotive|engineering|industrial))\b/i.test(fullText);
  const asksNonEngDeg = /\b(degree in (finance|law|nursing|medicine|accounting))\b/i.test(fullText);

  if (asksPhd) {
    eduScore = 30;
    gaps.push('Role appears to require a PhD / doctorate.');
  } else if (asksMscAuto) {
    eduScore = 95;
    strengths.push('MSc Automotive Engineering (University of Leeds) meets the Master’s-level qualification.');
  } else if (asksDegEng) {
    eduScore = 90;
    strengths.push('B.E. Mechanical Engineering and MSc Automotive Engineering satisfy the degree requirement.');
  } else if (asksNonEngDeg) {
    eduScore = 35;
    gaps.push('Degree requirement appears outside mechanical/automotive engineering.');
  } else {
    eduScore = 80;
  }

  // 4. Career-Track Relevance (default 15%)
  let trackScore = 75;
  if (job.careerTrack === 'track_a_pm') {
    trackScore = 92;
  } else if (job.careerTrack === 'track_b_eng') {
    trackScore = 78;
    if (!/\b(project|coordination|service|validation|test|quality|manufacturing|operations)\b/i.test(fullText)) {
      gaps.push('Represents a transition toward core engineering / R&D from a project-delivery primary background.');
    }
  } else if (job.careerTrack === 'track_c_cad') {
    trackScore = asksHeavyCoreDesign ? 45 : 64;
  }

  if (!profile.enabledTracks[job.careerTrack]) {
    trackScore = Math.max(20, trackScore - 35);
    gaps.push('This career track is currently disabled in your Settings.');
  }

  // 5. Experience-Level Suitability (default 10%)
  let levelScore = 75;
  const userYears = profile.totalExperienceYears;
  const reqYears = job.requiredExperienceYears;
  const isVerySeniorTitle = /\b(director|vp\b|vice president|head of|chief|principal|staff|distinguished)\b/i.test(titleLower);
  const isInternOrGrad = /\b(intern|internship|working student|werkstudent|thesis|apprentice|praktikant)\b/i.test(titleLower);

  if (isInternOrGrad) {
    levelScore = 30;
    gaps.push('Entry-level / student role — below your ~5.9 years of experience.');
  } else if (isVerySeniorTitle) {
    levelScore = 30;
    gaps.push('Senior leadership / principal title may exceed your current experience scope.');
  } else if (reqYears !== null) {
    if (reqYears <= userYears + 1 && reqYears >= Math.max(0, userYears - 4)) {
      levelScore = 95;
      strengths.push(`Requested experience (~${reqYears}+ yrs) fits your ~${userYears.toFixed(1)} years total experience.`);
    } else if (reqYears > userYears + 3) {
      levelScore = 30;
      gaps.push(`Role asks for ${reqYears}+ years, notably above your ~${userYears.toFixed(1)} years.`);
    } else if (reqYears > userYears + 1) {
      levelScore = 58;
      gaps.push(`Role asks for ${reqYears}+ years (slightly above your ~${userYears.toFixed(1)} years).`);
    } else {
      levelScore = 72;
    }
  }

  // 6. Language & Relocation Feasibility (default 5%)
  let langRelocScore = 70;
  const userLangs = profile.languagesKnown.map((l) => l.toLowerCase());
  const localReq = job.localLanguageRequirement.toLowerCase();

  if (localReq.includes('likely required')) {
    const knownHit = userLangs.some((ul) => localReq.includes(ul));
    if (!knownHit) {
      langRelocScore = 20;
      gaps.push(`Local language requirement flagged: ${job.localLanguageRequirement}.`);
    } else {
      langRelocScore = 95;
    }
  } else if (localReq.includes('not confirmed') || localReq.includes('mentioned')) {
    langRelocScore = 58;
    gaps.push(`Local language requirement not confirmed (${job.localLanguageRequirement}).`);
  } else {
    langRelocScore = 88;
  }

  if (job.workPermitStatus === 'Sponsorship explicitly offered') {
    langRelocScore = Math.min(100, langRelocScore + 12);
    strengths.push('Employer explicitly indicates visa sponsorship availability.');
  } else if (job.workPermitStatus === 'Existing work authorisation required') {
    langRelocScore = Math.max(10, langRelocScore - 25);
    gaps.push('Posting indicates existing work authorisation is required (verify visa options).');
  }

  const breakdown: ScoreBreakdownItem[] = [
    {
      key: 'experienceRelevance',
      label: 'Experience Relevance',
      rawScore: expRelScore,
      weight: weights.experienceRelevance,
      weighted: (expRelScore * weights.experienceRelevance) / totalWeight,
      detail: isAutomotive ? 'Automotive / mobility domain' : isMechanicalOrIndustrial ? 'Mechanical / industrial domain' : 'General technical context',
    },
    {
      key: 'technicalSkills',
      label: 'Skills & Software',
      rawScore: techSkillScore,
      weight: weights.technicalSkills,
      weighted: (techSkillScore * weights.technicalSkills) / totalWeight,
      detail: `${matchedSkills.length} matched (${profMatched.length} prof, ${acadMatched.length} acad/proj), ${missingReq.length} not listed`,
    },
    {
      key: 'education',
      label: 'Education & Quals',
      rawScore: eduScore,
      weight: weights.education,
      weighted: (eduScore * weights.education) / totalWeight,
      detail: asksPhd ? 'PhD likely required' : asksMscAuto ? 'MSc matches requirement' : 'B.E. / MSc relevant',
    },
    {
      key: 'careerTrackRelevance',
      label: 'Career Track Fit',
      rawScore: trackScore,
      weight: weights.careerTrackRelevance,
      weighted: (trackScore * weights.careerTrackRelevance) / totalWeight,
      detail:
        job.careerTrack === 'track_a_pm'
          ? 'Core established strength (Track A)'
          : job.careerTrack === 'track_b_eng'
          ? 'Target engineering transition (Track B)'
          : 'Target CAD/design transition (Track C)',
    },
    {
      key: 'experienceLevel',
      label: 'Experience Level',
      rawScore: levelScore,
      weight: weights.experienceLevel,
      weighted: (levelScore * weights.experienceLevel) / totalWeight,
      detail: reqYears !== null ? `Requires ~${reqYears}+ yrs vs ~${userYears.toFixed(1)} yrs` : 'Years not specified',
    },
    {
      key: 'languageRelocation',
      label: 'Language & Relocation',
      rawScore: langRelocScore,
      weight: weights.languageRelocation,
      weighted: (langRelocScore * weights.languageRelocation) / totalWeight,
      detail: `Language: ${job.localLanguageRequirement}`,
    },
  ];

  let score = Math.round(breakdown.reduce((acc, b) => acc + b.weighted, 0));

  // Hard sanity caps for honesty
  if (localReq.includes('likely required') && !userLangs.some((ul) => localReq.includes(ul))) {
    score = Math.min(score, 54);
  }
  if (asksHeavyCoreDesign) {
    score = Math.min(score, 52);
  }
  if (isInternOrGrad) {
    score = Math.min(score, 48);
  }
  if (isVerySeniorTitle) {
    score = Math.min(score, 49);
  }
  if (asksPhd) {
    score = Math.min(score, 45);
  }

  score = Math.max(0, Math.min(100, score));

  let category: MatchCategory = 'Low Match';
  if (score >= 70) category = 'Strong Match';
  else if (score >= 50) category = 'Possible Match';

  // Deduplicate notes
  const uniqueStrengths = Array.from(new Set(strengths)).slice(0, 6);
  const uniqueGaps = Array.from(new Set(gaps)).slice(0, 6);

  return {
    score,
    category,
    strengths: uniqueStrengths.length > 0 ? uniqueStrengths : ['General engineering/technical background overlap.'],
    gaps: uniqueGaps,
    matchedSkills,
    missingSkills,
    breakdown,
    disclaimer:
      'Rule-based initial screening aid using your configured profile weights — not a guarantee of hiring suitability or work-permit eligibility.',
  };
}

