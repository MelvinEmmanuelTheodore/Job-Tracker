import type {
  CareerTrackId,
  ClassifiedTrack,
  Job,
  LocationPriorityLevel,
  MatchCategory,
  MatchResult,
  ScoreBreakdownItem,
  ScoreConfidence,
  SkillLevel,
  UserProfile,
  WorkPermitCategory,
} from '../types/index.ts';

// Track A — Project Management & Engineering Project Delivery
const TRACK_A_PM_KEYWORDS = [
  'project manager',
  'technical project manager',
  'engineering project manager',
  'automotive project manager',
  'operations project manager',
  'project engineer',
  'automotive project engineer',
  'mechanical project engineer',
  'project coordinator',
  'engineering project coordinator',
  'engineering coordinator',
  'technical coordinator',
  'engineering change coordinator',
  'program coordinator',
  'programme coordinator',
  'program manager',
  'programme manager',
  'technical program manager',
  'technical programme manager',
  'delivery manager',
  'technical delivery manager',
  'engineering operations manager',
  'technical operations',
  'project planning',
  'project execution',
  'product development coordinator',
  'product development project coordinator',
  'launch manager',
  'launch engineer',
  'pmo',
  'project lead',
  'technical project lead',
  'projektmanager',
  'projektleiter',
  'teilprojektleiter',
  'technischer projektleiter',
  'projektkoordinator',
  'projektmanagement',
  'workshop manager',
  'service manager',
  'aftersales manager',
  'fleet operations manager',
  'npi project manager',
];

// Track C — CAD & Design Engineering
const TRACK_C_CAD_KEYWORDS = [
  'cad designer',
  'cad engineer',
  '3d cad engineer',
  '3d cad',
  'cad modeller',
  'cad modeler',
  'mechanical draughtsman',
  'mechanical draftsman',
  'draughtsman',
  'draftsman',
  'mechanical design engineer',
  'automotive design engineer',
  'product design engineer',
  'design engineer',
  'design and development engineer',
  '3d modelling',
  '3d modeling',
  'mechanical cad',
  'catia',
  'solidworks',
  'siemens nx',
  'nx designer',
  'component design engineer',
  'vehicle design engineer',
  'mechanical designer',
  'packaging engineer',
  'cad specialist',
  'fixture design',
  'tooling design',
  'body-in-white',
  'biw engineer',
  'biw design',
  'closures engineer',
  'interior trim engineer',
  'exterior trim engineer',
  'seating engineer',
  'restraints engineer',
  'konstrukteur',
  'konstruktionsingenieur',
  'konstruktion',
];

// Track B — Automotive, Mechanical, Manufacturing, Testing & Product Development
const TRACK_B_ENG_KEYWORDS = [
  'automotive engineer',
  'automobile engineer',
  'automotive engineering',
  'automobile engineering',
  'automotive product engineer',
  'automotive technical engineer',
  'automotive application engineer',
  'automotive development engineer',
  'automotive r&d engineer',
  'automotive systems engineer',
  'automotive systems',
  'vehicle engineer',
  'vehicle development engineer',
  'vehicle integration engineer',
  'vehicle integration',
  'vehicle systems engineer',
  'vehicle attributes engineer',
  'vehicle engineering',
  'transportation engineer',
  'mechanical engineer',
  'mechanical engineering',
  'mechanical product engineer',
  'mechanical systems engineer',
  'mechanical development engineer',
  'mechanical r&d engineer',
  'product engineer',
  'product development engineer',
  'r&d engineer',
  'research and development engineer',
  'research engineer',
  'development engineer',
  'prototype engineer',
  'manufacturing engineer',
  'production engineer',
  'process engineer',
  'industrial engineer',
  'component engineer',
  'validation engineer',
  'verification engineer',
  'testing engineer',
  'test engineer',
  'durability engineer',
  'nvh engineer',
  'reliability engineer',
  'quality engineer',
  'supplier quality engineer',
  'sqe',
  'apqp engineer',
  'ppap engineer',
  'npi engineer',
  'npd engineer',
  'build engineer',
  'bom engineer',
  'systems integration engineer',
  'systems engineer',
  'service engineer',
  'field engineer',
  'application engineer',
  'homologation engineer',
  'homologation',
  'mechatronics engineer',
  'diagnostics engineer',
  'powertrain engineer',
  'chassis engineer',
  'thermal engineer',
  'brake engineer',
  'suspension engineer',
  'steering engineer',
  'aftersales technical specialist',
  'technical specialist',
  'engineering specialist',
  'engineering associate',
  'fahrzeugtechnik',
  'fahrzeugingenieur',
  'maschinenbau',
  'entwicklungsingenieur',
  'versuchsingenieur',
  'qualitätsingenieur',
  'fertigungsingenieur',
  'produktionsingenieur',
  'applikationsingenieur',
  'systemingenieur',
  'ingenieur',
  'maskiningenjör',
  'fordonsingenjör',
  'produktionsingenjör',
  'projektingenjör',
  'kvalitetsingenjör',
  'testingenjör',
  'mekanikingenjör',
  'konstruktör',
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
  { name: 'Automotive systems', regex: /\bautomotive\b|\bautomobile\b|\bpowertrain\b|\bdrivetrain\b|\bchassis\b|\bbraking\b|\bvehicle\b|\belectric vehicle\b|\bsteering\b|\bsuspension\b/i },
  { name: 'Workshop operations', regex: /\bworkshop\b|\baftersales\b|\bservice repair\b|\bvehicle maintenance\b/i },
  { name: 'Diagnostics', regex: /\bdiagnostic|\btroubleshooting\b|\bfault finding\b|\broot cause\b/i },
  { name: 'Parts procurement', regex: /\bprocurement\b|\bsupplier|\bvendor\b|\bbom\b|\bbill of materials\b/i },
  { name: 'Inventory management', regex: /\binventory\b|\bspare parts\b|\bstock control\b/i },
  { name: 'Cross-functional coordination', regex: /\bcross[- ]functional\b|\bmultidisciplinary\b|\bmulti[- ]disciplinary\b/i },
  { name: 'Mechanical engineering fundamentals', regex: /\bmechanical engineering\b|\bmechanical systems?\b|\bthermodynamics\b|\bmechanics\b/i },
  { name: 'CAD/PLM', regex: /\bplm\b|\bteamcenter\b|\bwindchill\b|\b3d cad\b|\benovia\b/i },
  { name: 'CAN / Embedded', regex: /\bcan\s?bus\b|\bautosar\b|\bembedded c\b|\bhil\b|\bsil\b/i },
  { name: 'DFM/DFA', regex: /\bdfm\b|\bdfa\b|design for manufactur/i },
  { name: 'Agile / Scrum', regex: /\bagile\b|\bscrum\b|\bprince2\b|\bpmp\b/i },
  { name: 'SAP / ERP', regex: /\bsap\b|\berp\b/i },
];

// Hard exclusions — never relevant regardless of employer industry
const HARD_EXCLUDE_TITLE = /\b(veterinar|dvm\b|preceptorship|externship|hr business partner|human resources|hr software|recruiting|recruiter|talent acquisition|payroll|accountant|accounting|tax\b|audit\b|treasury|paralegal|legal counsel|attorney|lawyer|nurse|nursing|butcher|chef\b|cook\b|barista|cashier|housekeeping|cleaner|waiter|social media|copywriter|content writer|marketing manager|seo\b|brand designer|graphic designer|ux designer|ui designer|product designer.*web|b2b.*sales|account executive|sales executive|sales representative|sales manager|business development manager|property.*insurance|real estate|servicenow|d365|dynamics 365|salesforce|sap s\/4hana|workday|edi integration|warehouse management software|enterprise systems|it projektleiter|it project manager|it business analyst|it specialist|it locations|azure|aws\b|cloud engineer|devops|site reliability|sre\b|cybersecurity|security engineer|security program|information security|data scientist|machine learning engineer|ml performance|ai developer|applied ai|analytics engineer|software engineer|software test engineer|software systems engineer|software delivery|software-hardware|firmware|embedded software|embedded c\b|c\+\+|frontend|back[- ]?end|full[- ]?stack|react|node\.js|ios engineer|android engineer|linux|asic\b|fpga\b|rtl\b|pcb layout|analog design|rf engineer|semiconductor.*physical|chip design|aec\b|data centers?|civil engineer|civil \/ structural|structural engineering|architectural|bim\s*[\/|]?\s*cad|electrical draftsman|building construction|tiefbau|hochbau|building services|hvac.*construction|primärtechnik|power grid|switchgear|high voltage substation|sustainability program|esg\b|environment, health|ehs\b|facilities manager|clinical|biotech|lab technician|wet lab|pharmacy|chemical engineer|petroleum|mining geologist|strategy & business|business operations|product strategy|sales operations|revenue operations|people operations|retail operations|customer operations|abm operations|client operations|chief of staff|event manager|executive assistant|receptionist|training manager|ground operations training|shift \/ team lead|vehicle deployment|truck driver|forklift)\b/i;

// Weak / generic non-engineering titles to reject unless strong engineering/auto/CAD signals exist in description
const NON_TECH_COORDINATOR_OR_MANAGER = /\b(coordinator|program manager|programme manager|project manager|operations manager|manager|specialist|analyst|lead)\b/i;

export function isIrrelevantByTitle(title: string): boolean {
  const t = title.toLowerCase();
  // Explicitly preserve legitimate automotive/mechanical/CAD/TPM roles even if adjacent words appear
  if (HARD_EXCLUDE_TITLE.test(t)) {
    // Allow true mechanical/CAD/vehicle hardware roles only if not vet/HR/sales/IT/software/ASIC/AEC
    const strictlyForbidden = /\b(veterinar|dvm\b|hr\b|recruiting|recruiter|payroll|accountant|sales\b|b2b\b|servicenow|d365|salesforce|sap s\/4hana|edi\b|enterprise systems|it projektleiter|it project manager|it specialist|cloud\b|devops|linux|cybersecurity|security program|data scientist|ml\b|analytics engineer|software engineer|software test|software delivery|c\+\+|firmware|asic\b|fpga\b|pcb layout|aec\b|civil|architectural|bim\s*[\/|]?\s*cad|electrical draftsman|building construction|structural engineering|tiefbau|sustainability|training manager|nursing|chef|butcher|cleaner)\b/i;
    if (strictlyForbidden.test(t)) return true;
    return !/\b(mechanical design|automotive engineer|automobile engineer|vehicle integration|solidworks|catia|siemens nx|body[- ]in[- ]white|biw\b|validation engineer|manufacturing engineer|production engineer)\b/i.test(t);
  }
  return false;
}

export function isRelevantEngineeringOrPmJob(title: string, description = ''): boolean {
  const track = classifyTrackWithGate(title, description);
  return track !== 'irrelevant';
}

export function classifyTrackWithGate(title: string, description = ''): ClassifiedTrack {
  const t = title.toLowerCase().trim();
  const d = description.toLowerCase().slice(0, 1800);

  if (!t || isIrrelevantByTitle(t)) return 'irrelevant';

  // Skip bare "Intern" / "Ausbildung" / "Praktikum" unless caller still wants low-match? Keep them rejected only for clearly unrelated;
  // matching engine already caps interns at Low Match (<=45).
  let pmScore = 0;
  let cadScore = 0;
  let engScore = 0;

  for (const kw of TRACK_A_PM_KEYWORDS) {
    if (t.includes(kw)) pmScore += 4.5;
    else if (d.includes(kw)) pmScore += 0.4;
  }
  for (const kw of TRACK_C_CAD_KEYWORDS) {
    if (t.includes(kw)) cadScore += 4.5;
    else if (d.includes(kw)) cadScore += 0.4;
  }
  for (const kw of TRACK_B_ENG_KEYWORDS) {
    if (t.includes(kw)) engScore += 4.0;
    else if (d.includes(kw)) engScore += 0.35;
  }

  // Extra disambiguators on title
  if (/\b(project|program|programme|delivery)\s+(manager|coordinator|lead)\b/i.test(t)) {
    pmScore += 4;
  }
  if (/\b(cad|catia|solidworks|siemens nx|draughtsman|draftsman|modeller|modeler)\b/i.test(t) || /\bmechanical design\b/i.test(t)) {
    cadScore += 5;
  }

  // Guardrail against generic "Program Manager / Coordinator / Specialist" with zero engineering/auto/ops context
  const hasDomainSignal =
    /\b(automotive|automobile|vehicle|mechanical|ev\b|electric vehicle|powertrain|drivetrain|chassis|braking|suspension|steering|biw|body[- ]in[- ]white|closures|interior|manufacturing|production|factory|plant|assembly|hardware|robotics|autonomous|mobility|tooling|fixture|cad|solidworks|catia|siemens nx|gd&t|validation|testing|durability|nvh|homologation|quality|supplier|apqp|ppap|bom|workshop|aftersales|fleet|diagnostics|component|prototype|r&d|technical|engineering|maschinenbau|fahrzeug|konstrukt|fertigung|qualität|versuch)\b/i.test(
      `${t} ${d}`
    );

  // If title is generic software/digital PM with no mechanical/automotive/hardware/manufacturing responsibility
  if (/\b(digital|web|saas|crm|erp|platform|product software|data|guidance & routing|autonomy behaviors|artificial intelligence)\b/i.test(t)) {
    const hasHardEngInTitle = /\b(mechanical|automotive|vehicle|cad|hardware|manufacturing|validation|test engineer|chassis|powertrain|biw)\b/i.test(t);
    if (!hasHardEngInTitle) return 'irrelevant';
  }

  // Reject broad non-technical manager/coordinator titles lacking engineering/auto/ops signals
  if (NON_TECH_COORDINATOR_OR_MANAGER.test(t) && !hasDomainSignal) {
    return 'irrelevant';
  }

  // Explicit gate: require real score threshold instead of falling through blindly to track_b_eng!
  const best = Math.max(pmScore, cadScore, engScore);
  if (best < 3.5) {
    // Allow broad titles ("Engineer", "Product Engineer", "Technical Specialist") ONLY when description clearly matches domain
    if (/\b(engineer|ingenieur|ingenjör|technical specialist|engineering associate)\b/i.test(t) && hasDomainSignal && description.length >= 120) {
      return 'track_b_eng';
    }
    return 'irrelevant';
  }

  // Disallow non-engineering coordinators (e.g. "Recruiting Coordinator" or "Marketing Coordinator") that matched only weak description words
  if (/\b(coordinator|manager|lead)\b/i.test(t) && !hasDomainSignal) {
    return 'irrelevant';
  }

  if (pmScore >= cadScore && pmScore >= engScore && pmScore >= 3.5) return 'track_a_pm';
  if (cadScore > engScore && cadScore >= 3.5) return 'track_c_cad';
  if (engScore >= 3.5) return 'track_b_eng';

  return 'irrelevant';
}

export function classifyCareerTrack(title: string, description = ''): CareerTrackId {
  const gated = classifyTrackWithGate(title, description);
  return gated === 'irrelevant' ? 'track_b_eng' : gated;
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
    /visa sponsorship (is )?(available|provided|offered)|we (offer|provide) (visa )?sponsorship|sponsorship available|visumsunterstützung|work permit sponsorship/i.test(
      lower
    )
  ) {
    return {
      status: 'Sponsorship explicitly offered',
      notes: 'Mentioned in posting text — verify eligibility and current rules directly with employer.',
    };
  }
  if (
    /(unable to|cannot|do not|does not|no) (offer|provide|sponsor) (visa )?sponsorship|must (already )?(have|hold|possess) (the )?(right|eligibility|authorization|authorisation) to work|no sponsorship|without sponsorship|citizens? only|valid work permit required|existing work authori[sz]ation/i.test(
      lower
    )
  ) {
    return {
      status: 'Existing work authorisation required',
      notes: 'Posting indicates existing work authorisation is required / no sponsorship.',
    };
  }
  if (/relocation (assistance|support|package)|open to international|work permit support|umzugskosten|relocation support/i.test(lower)) {
    return {
      status: 'Sponsorship potentially available',
      notes: 'Relocation or international applicant support mentioned; confirm visa sponsorship directly.',
    };
  }
  return {
    status: 'Not specified',
    notes: 'Work permit / sponsorship status is not stated in the posting. Do not assume sponsorship is available.',
  };
}

export function detectLanguages(text: string, country: string): {
  requiredLanguage: string;
  englishRequirement: string;
  localLanguageRequirement: string;
} {
  const lower = text.toLowerCase();
  const hasEnglish = /\b(english|englisch|engelska)\b/.test(lower);
  const localLangMap: Array<{ lang: string; rx: RegExp }> = [
    { lang: 'German', rx: /\b(german|deutsch)\b/i },
    { lang: 'French', rx: /\b(french|français|francais|französisch)\b/i },
    { lang: 'Dutch', rx: /\b(dutch|nederlands)\b/i },
    { lang: 'Spanish', rx: /\b(spanish|español|espanol)\b/i },
    { lang: 'Italian', rx: /\b(italian|italiano)\b/i },
    { lang: 'Swedish', rx: /\b(swedish|svenska)\b/i },
    { lang: 'Polish', rx: /\b(polish|polski)\b/i },
    { lang: 'Japanese', rx: /\b(japanese|jlpt|n[123]|日本語)\b/i },
    { lang: 'Korean', rx: /\b(korean|topik|한국어)\b/i },
    { lang: 'Mandarin Chinese', rx: /\b(mandarin|chinese|中文)\b/i },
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
      `(fluent|native|proficient|business|required|mandatory|c1|c2|b2|verhandlungssicher|fließend|flytande)[^.]{0,35}${lang}|${lang}[^.]{0,35}(fluent|native|required|mandatory|essential|must|c1|c2|b2|verhandlungssicher|fließend|flytande)`,
      'i'
    );
    return rx.test(text);
  });

  // Also detect German-only/Japanese-only postings directly from script/title markers
  const heavyGermanText = /\b(aufgaben|dein profil|wir bieten|kenntnisse|erfahrung|m\/w\/d)\b/i.test(text) && !/\b(your profile|responsibilities|requirements|what you bring)\b/i.test(text);
  if (heavyGermanText && !mandatoryLocal.includes('German') && !foundLocal.includes('German')) {
    foundLocal.push('German');
  }
  const hasJapaneseScript = /[\u3040-\u30ff\u4e00-\u9faf]/.test(text) && /[\u3040-\u30ff]/.test(text);
  if (hasJapaneseScript && !foundLocal.includes('Japanese')) {
    foundLocal.push('Japanese');
  }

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
  } else if (['Germany', 'Austria', 'Switzerland', 'France', 'Japan', 'South Korea', 'China', 'Sweden'].includes(country)) {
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

export function computeLocationRanking(
  job: Pick<Job, 'country' | 'region' | 'match'>,
  profile: UserProfile
): { priority: LocationPriorityLevel; adjustment: number; discoveryScore: number } {
  const prefs = profile.locationPreferences;
  let priority: LocationPriorityLevel = 'standard';

  if (prefs.lowPriorityCountries.some((c) => c.toLowerCase() === job.country.toLowerCase())) {
    priority = 'low';
  } else if (
    prefs.highPriorityCountries.some((c) => c.toLowerCase() === job.country.toLowerCase()) ||
    prefs.highPriorityRegions.some((r) => r.toLowerCase() === job.region.toLowerCase())
  ) {
    priority = 'high';
  }

  const adjustment =
    priority === 'high'
      ? prefs.adjustments.high
      : priority === 'low'
      ? prefs.adjustments.low
      : prefs.adjustments.standard;

  // Discovery ranking combines Career Fit + Location adjustment without mutating Career Fit Score!
  const discoveryScore = Math.max(0, Math.min(100, Math.round(job.match.score + adjustment)));
  return { priority, adjustment, discoveryScore };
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

  const titleLower = job.title.toLowerCase();
  const descClean = (job.description || '').trim();
  const descLower = descClean.toLowerCase();
  const fullText = `${titleLower} ${descLower}`;

  const descriptionComplete =
    descClean.length >= 220 &&
    !/full job description not provided in feed/i.test(descClean) &&
    !/no description entered/i.test(descClean);

  const strengths: string[] = [];
  const gaps: string[] = [];

  // Map user's skills by lowercase name
  const userSkillMap = new Map<string, SkillLevel>();
  for (const s of profile.skills) {
    userSkillMap.set(s.name.toLowerCase(), s.level);
  }

  // Separate DOMAIN relevance (industry/employer/sector) from RESPONSIBILITY relevance (actual role duties!)
  const domainMatchesTitleOrDesc =
    /\b(automotive|automobile|vehicle|ev\b|electric vehicle|powertrain|drivetrain|chassis|braking|suspension|steering|aftersales|mobility|tier[- ]?1|oem|truck|bus|biw|body[- ]in[- ]white)\b/i.test(
      fullText
    );
  const domainInTitle =
    /\b(automotive|automobile|vehicle|ev\b|electric vehicle|powertrain|drivetrain|chassis|braking|suspension|steering|aftersales|biw|body[- ]in[- ]white|closures|interior trim)\b/i.test(
      titleLower
    );
  const mechIndustrialDomain =
    /\b(mechanical|industrial|manufacturing|production|factory|plant|assembly|robotics|machinery|hardware|tooling|fixture|aerospace|evtol|rail)\b/i.test(
      fullText
    );

  let domainRelevanceScore = 30;
  if (domainInTitle) domainRelevanceScore = 95;
  else if (domainMatchesTitleOrDesc) domainRelevanceScore = 72;
  else if (mechIndustrialDomain) domainRelevanceScore = 62;

  // Responsibility relevance strictly inspects the JOB TITLE & ROLE DUTIES (NOT company name/boilerplate!)
  let responsibilityRelevanceScore = 35;
  const pmDutyInTitle = /\b(project manager|technical project manager|engineering project manager|project engineer|project coordinator|engineering coordinator|program manager|programme manager|technical program manager|delivery manager|technical delivery|project lead|projektmanager|projektleiter|teilprojektleiter|projektkoordinator)\b/i.test(
    titleLower
  );
  const engDutyInTitle = /\b(automotive engineer|automobile engineer|mechanical engineer|vehicle engineer|vehicle integration|product engineer|product development engineer|r&d engineer|manufacturing engineer|production engineer|process engineer|validation engineer|verification engineer|test engineer|testing engineer|component engineer|quality engineer|supplier quality|homologation|durability|nvh|reliability engineer|service engineer|application engineer|systems engineer|entwicklungsingenieur|versuchsingenieur|qualitätsingenieur|fertigungsingenieur)\b/i.test(
    titleLower
  );
  const cadDutyInTitle = /\b(cad designer|cad engineer|mechanical design engineer|automotive design engineer|product design engineer|design engineer|3d modelling|3d modeling|catia|solidworks|siemens nx|draughtsman|draftsman|component design|vehicle design|konstrukteur|konstruktionsingenieur)\b/i.test(
    titleLower
  );
  const asksHeavyCoreDesign =
    /\b(senior|lead|principal|staff)\b.*\b(design engineer|cad|chassis design|biw|body[- ]in[- ]white|casting|injection mold|closures|restraints|trim)\b/i.test(
      titleLower
    ) ||
    /\b(5\+|6\+|7\+|8\+|10\+)\s*years?[^.]{0,55}(cad|catia|solidworks|siemens nx|automotive design|component design|mechanical design)\b/i.test(
      descLower
    );

  const isSpecialistOutsideCore =
    /\b(guidance & routing|autonomy|ml\b|perception|simulation software|embedded|firmware|autosar|fpga|asic|pcb|high voltage inverter|battery cell chemistry|sourcing manager|procurement operations|strategic sourcing|payment terminal)\b/i.test(
      titleLower
    );

  if (job.careerTrack === 'track_a_pm' && pmDutyInTitle) {
    responsibilityRelevanceScore = 88;
    strengths.push('Technical project delivery, 30-member team coordination & QC experience align directly with these PM responsibilities.');
  } else if (job.careerTrack === 'track_b_eng' && engDutyInTitle) {
    responsibilityRelevanceScore = 76;
    if (domainInTitle) {
      strengths.push('Role title combines automotive/vehicle engineering with your MSc Automotive Engineering & workshop diagnostics background.');
    } else {
      strengths.push('Engineering responsibilities overlap with your mechanical/automotive background.');
    }
  } else if (job.careerTrack === 'track_c_cad' && cadDutyInTitle) {
    responsibilityRelevanceScore = asksHeavyCoreDesign ? 40 : 62;
    if (asksHeavyCoreDesign) {
      gaps.push('Role requests substantial professional CAD/design engineering experience beyond what is currently demonstrated.');
    } else {
      gaps.push('Your CAD/3D modelling is primarily academic/project & limited workshop use — highlight portfolio work.');
    }
  } else {
    responsibilityRelevanceScore = 44;
    gaps.push('Role responsibilities are adjacent rather than a direct match to your core project delivery / automotive experience.');
  }

  if (isSpecialistOutsideCore) {
    responsibilityRelevanceScore = Math.max(20, responsibilityRelevanceScore - 26);
    gaps.push('Title indicates a specialised domain (e.g. autonomy software, battery chemistry, electronics, or commercial sourcing) outside your core demonstrated scope.');
  }

  if (domainMatchesTitleOrDesc && !isSpecialistOutsideCore) {
    if (domainInTitle) {
      strengths.push('Direct automotive / vehicle domain matches TCP International & Shanthi Auto Care experience.');
    } else if (descriptionComplete) {
      strengths.push('Automotive / mobility context mentioned in description (confirm day-to-day responsibilities are not pure software/non-engineering).');
    }
  } else if (mechIndustrialDomain) {
    strengths.push('Mechanical / industrial manufacturing sector aligns with your B.E. Mechanical Engineering foundation.');
  }

  // 1. Experience Relevance = 65% responsibility fit + 35% domain fit (prevents AV employer name from inflating irrelevant roles!)
  const expRelScore = Math.max(
    10,
    Math.min(100, Math.round(responsibilityRelevanceScore * 0.65 + domainRelevanceScore * 0.35))
  );

  // 2. Technical & Professional Skills (conservative default when description is missing!)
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
      else if (lvl === 'academic_project') earnedSkillPoints += 0.68;
      else earnedSkillPoints += 0.4;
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

  let techSkillScore: number;
  if (!descriptionComplete && maxSkillPoints === 0) {
    techSkillScore = 40;
  } else if (!descriptionComplete && maxSkillPoints <= 2) {
    techSkillScore = Math.min(58, maxSkillPoints > 0 ? Math.round((earnedSkillPoints / maxSkillPoints) * 70) : 40);
  } else if (maxSkillPoints > 0) {
    techSkillScore = Math.round((earnedSkillPoints / maxSkillPoints) * 100);
  } else {
    techSkillScore = 48;
  }
  techSkillScore = Math.max(15, Math.min(100, techSkillScore));

  const profMatched = matchedSkills.filter((s) => s.level === 'professional').map((s) => s.name);
  const acadMatched = matchedSkills.filter((s) => s.level === 'academic_project').map((s) => s.name);
  const devMatched = matchedSkills.filter((s) => s.level === 'developing').map((s) => s.name);

  if (profMatched.length > 0) {
    strengths.push(`Professionally demonstrated skills match: ${profMatched.slice(0, 4).join(', ')}.`);
  }
  if (acadMatched.length > 0) {
    strengths.push(`Academic/project skills relevant: ${acadMatched.slice(0, 4).join(', ')} (not extensive industry use).`);
  }
  if (devMatched.length > 0) {
    gaps.push(`Basic/developing familiarity only with: ${devMatched.slice(0, 3).join(', ')}.`);
  }
  const missingReq = missingSkills.filter((s) => s.mandatory).map((s) => s.name);
  if (missingReq.length > 0) {
    gaps.push(`Listed skills not yet on profile: ${missingReq.slice(0, 4).join(', ')}.`);
  }

  // 3. Education & Qualifications (conservative when JD missing)
  let eduScore = descriptionComplete ? 65 : 50;
  const asksPhd = /\bph\.?d\b|\bdoctorate\b/i.test(descLower) && !/\bph\.?d.*(preferred|plus|bonus)/i.test(descLower);
  const asksMscAuto = /\b(master'?s|msc|m\.?eng|m\.?sc)\b/i.test(descLower) && /\b(automotive|mechanical|engineering)\b/i.test(descLower);
  const asksDegEng = /\b(bachelor'?s|b\.?eng|b\.?e\.?|b\.?sc|degree in (mechanical|automotive|engineering|industrial))\b/i.test(descLower);
  const asksNonEngDeg = /\b(degree in (finance|law|nursing|medicine|accounting))\b/i.test(descLower);

  if (asksPhd) {
    eduScore = 28;
    gaps.push('Role appears to require a PhD / doctorate.');
  } else if (asksMscAuto) {
    eduScore = 95;
    strengths.push('MSc Automotive Engineering (University of Leeds) meets the Master’s-level qualification.');
  } else if (asksDegEng) {
    eduScore = 88;
    strengths.push('B.E. Mechanical Engineering & MSc Automotive Engineering satisfy the engineering degree requirement.');
  } else if (asksNonEngDeg) {
    eduScore = 30;
    gaps.push('Degree requirement appears outside mechanical/automotive engineering.');
  }

  // 4. Career-Track Relevance
  let trackScore = 70;
  if (job.careerTrack === 'track_a_pm') {
    trackScore = pmDutyInTitle ? 90 : 72;
  } else if (job.careerTrack === 'track_b_eng') {
    trackScore = engDutyInTitle ? 78 : 60;
    if (!/\b(project|coordination|service|validation|test|quality|manufacturing|operations)\b/i.test(fullText)) {
      gaps.push('Transition role toward core engineering / R&D from a primary project-delivery background.');
    }
  } else if (job.careerTrack === 'track_c_cad') {
    trackScore = asksHeavyCoreDesign ? 42 : 66;
  }

  if (!profile.enabledTracks[job.careerTrack]) {
    trackScore = Math.max(15, trackScore - 40);
    gaps.push('This career track is currently disabled in your Settings.');
  }

  // 5. Experience-Level Suitability (conservative when unspecified)
  let levelScore = descriptionComplete ? 62 : 48;
  const userYears = profile.totalExperienceYears;
  const reqYears = job.requiredExperienceYears;
  const isVerySeniorTitle = /\b(director|vp\b|vice president|head of|chief|principal|staff|distinguished)\b/i.test(titleLower);
  const isInternOrGrad = /\b(intern|internship|working student|werkstudent|thesis|apprentice|praktikant|ausbildung|graduate trainee)\b/i.test(titleLower);

  if (isInternOrGrad) {
    levelScore = 25;
    gaps.push('Entry-level / student / trainee role — below your ~5.9 years of experience.');
  } else if (isVerySeniorTitle) {
    levelScore = 25;
    gaps.push('Senior leadership / principal / staff scope likely exceeds your current experience.');
  } else if (reqYears !== null) {
    if (reqYears <= userYears + 1 && reqYears >= Math.max(0, userYears - 4)) {
      levelScore = 92;
      strengths.push(`Requested experience (~${reqYears}+ yrs) fits your ~${userYears.toFixed(1)} years total experience.`);
    } else if (reqYears > userYears + 3) {
      levelScore = 28;
      gaps.push(`Role asks for ${reqYears}+ years, notably above your ~${userYears.toFixed(1)} years.`);
    } else if (reqYears > userYears + 1) {
      levelScore = 54;
      gaps.push(`Role asks for ${reqYears}+ years (slightly above your ~${userYears.toFixed(1)} years).`);
    } else {
      levelScore = 70;
    }
  }

  // 6. Language & Relocation Feasibility (never assumes sponsorship when unspecified!)
  let langRelocScore = descriptionComplete ? 62 : 50;
  const userLangs = profile.languagesKnown.map((l) => l.toLowerCase());
  const localReq = job.localLanguageRequirement.toLowerCase();

  if (localReq.includes('likely required')) {
    const knownHit = userLangs.some((ul) => localReq.includes(ul));
    if (!knownHit) {
      langRelocScore = 18;
      gaps.push(`Local language requirement flagged: ${job.localLanguageRequirement}.`);
    } else {
      langRelocScore = 92;
    }
  } else if (localReq.includes('not confirmed') || localReq.includes('mentioned')) {
    langRelocScore = 54;
    gaps.push(`Local language requirement not confirmed (${job.localLanguageRequirement}).`);
  } else if (localReq.includes('none expected')) {
    langRelocScore = 82;
  }

  if (job.workPermitStatus === 'Work permit confirmed' || job.workPermitStatus === 'Sponsorship explicitly offered') {
    langRelocScore = Math.min(100, langRelocScore + 15);
    strengths.push(
      job.workPermitStatus === 'Work permit confirmed'
        ? 'Work permit status manually confirmed.'
        : 'Employer explicitly indicates visa sponsorship availability.'
    );
  } else if (job.workPermitStatus === 'Existing work authorisation required') {
    langRelocScore = Math.max(10, langRelocScore - 30);
    gaps.push('Posting indicates existing work authorisation is required (verify visa options).');
  }

  const breakdown: ScoreBreakdownItem[] = [
    {
      key: 'experienceRelevance',
      label: 'Experience Relevance',
      rawScore: expRelScore,
      weight: weights.experienceRelevance,
      weighted: (expRelScore * weights.experienceRelevance) / totalWeight,
      detail: `Responsibility fit ${responsibilityRelevanceScore}/100 · Domain fit ${domainRelevanceScore}/100`,
    },
    {
      key: 'technicalSkills',
      label: 'Skills & Software',
      rawScore: techSkillScore,
      weight: weights.technicalSkills,
      weighted: (techSkillScore * weights.technicalSkills) / totalWeight,
      detail: !descriptionComplete
        ? 'Limited description — verify required tools on posting'
        : `${matchedSkills.length} matched (${profMatched.length} prof, ${acadMatched.length} acad/proj), ${missingReq.length} not listed`,
    },
    {
      key: 'education',
      label: 'Education & Quals',
      rawScore: eduScore,
      weight: weights.education,
      weighted: (eduScore * weights.education) / totalWeight,
      detail: asksPhd
        ? 'PhD likely required'
        : asksMscAuto
        ? 'MSc matches requirement'
        : asksDegEng
        ? 'B.E. / MSc relevant'
        : 'Not stated in feed',
    },
    {
      key: 'careerTrackRelevance',
      label: 'Career Track Fit',
      rawScore: trackScore,
      weight: weights.careerTrackRelevance,
      weighted: (trackScore * weights.careerTrackRelevance) / totalWeight,
      detail:
        job.careerTrack === 'track_a_pm'
          ? 'Track A: Project Management & Delivery'
          : job.careerTrack === 'track_b_eng'
          ? 'Track B: Automotive & Mechanical Engineering'
          : 'Track C: CAD & Design Engineering',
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
      label: 'Language & Permit',
      rawScore: langRelocScore,
      weight: weights.languageRelocation,
      weighted: (langRelocScore * weights.languageRelocation) / totalWeight,
      detail: `Language: ${job.localLanguageRequirement} · Permit: ${job.workPermitStatus}`,
    },
  ];

  let score = Math.round(breakdown.reduce((acc, b) => acc + b.weighted, 0));

  // Honesty caps — prevent inflated Strong Match scores on flawed/mismatching roles
  if (!descriptionComplete) {
    score = Math.min(score, 68);
    gaps.unshift('Incomplete job description in source feed — score confidence is low; open the original posting to verify.');
  }
  if (isSpecialistOutsideCore) {
    score = Math.min(score, 62);
  }
  if (localReq.includes('likely required') && !userLangs.some((ul) => localReq.includes(ul))) {
    score = Math.min(score, 52);
  }
  if (asksHeavyCoreDesign) {
    score = Math.min(score, 52);
  }
  if (isInternOrGrad) {
    score = Math.min(score, 45);
  }
  if (isVerySeniorTitle) {
    score = Math.min(score, 48);
  }
  if (asksPhd) {
    score = Math.min(score, 42);
  }
  if (!domainInTitle && !pmDutyInTitle && !engDutyInTitle && !cadDutyInTitle) {
    score = Math.min(score, 69);
  }

  score = Math.max(0, Math.min(100, score));

  let category: MatchCategory = 'Low Match';
  if (score >= 70) category = 'Strong Match';
  else if (score >= 50) category = 'Possible Match';

  // Confidence rating based on available evidence
  let confidence: ScoreConfidence = 'high';
  let confidenceReason = 'Full description with extractable requirements/skills.';
  if (!descriptionComplete) {
    confidence = 'low';
    confidenceReason = 'Description missing or truncated in source feed.';
  } else if (reqSkills.length < 2 || reqYears === null) {
    confidence = 'medium';
    confidenceReason = 'Description available, but experience years or technical requirements were sparse.';
  }

  const uniqueStrengths = Array.from(new Set(strengths)).slice(0, 6);
  const uniqueGaps = Array.from(new Set(gaps)).slice(0, 6);

  return {
    score,
    category,
    confidence,
    confidenceReason,
    descriptionComplete,
    domainRelevanceScore,
    responsibilityRelevanceScore,
    strengths:
      uniqueStrengths.length > 0
        ? uniqueStrengths
        : ['General engineering/technical overlap — review full posting to confirm fit.'],
    gaps: uniqueGaps,
    matchedSkills,
    missingSkills,
    breakdown,
    disclaimer:
      'Career Fit Score (0–100) reflects role suitability only and is completely separate from Location Priority. It is a screening aid, not a guarantee of hiring suitability or work-permit eligibility.',
  };
}
