import type { Job, UserProfile, WorkArrangement } from '../../src/types/index.ts';
import { getRegionForCountry } from '../../src/config/countries.ts';
import { stripHtml } from '../../src/utils/format.ts';
import {
  classifyCareerTrack,
  detectLanguages,
  detectWorkPermitInfo,
  evaluateJobMatch,
  extractSkillsFromText,
  extractYearsRequired,
} from '../../src/utils/matching.ts';
import type { RawCollectedJob } from '../collectors/http.ts';

const ISO_COUNTRY_MAP: Record<string, string> = {
  de: 'Germany',
  nl: 'Netherlands',
  dk: 'Denmark',
  lu: 'Luxembourg',
  ie: 'Ireland',
  gb: 'United Kingdom',
  uk: 'United Kingdom',
  be: 'Belgium',
  at: 'Austria',
  fr: 'France',
  se: 'Sweden',
  fi: 'Finland',
  no: 'Norway',
  ch: 'Switzerland',
  cz: 'Czech Republic',
  pl: 'Poland',
  hu: 'Hungary',
  sk: 'Slovakia',
  es: 'Spain',
  it: 'Italy',
  pt: 'Portugal',
  ro: 'Romania',
  sg: 'Singapore',
  my: 'Malaysia',
  kr: 'South Korea',
  jp: 'Japan',
  cn: 'China',
  th: 'Thailand',
  vn: 'Vietnam',
  ca: 'Canada',
  au: 'Australia',
  nz: 'New Zealand',
  ae: 'UAE',
  us: 'United States',
  in: 'India',
  hr: 'Croatia',
  tr: 'Turkey',
  mx: 'Mexico',
  br: 'Brazil',
  tw: 'Taiwan',
  ph: 'Philippines',
  id: 'Indonesia',
  za: 'South Africa',
  il: 'Israel',
  es_es: 'Spain',
  bg: 'Bulgaria',
  rs: 'Serbia',
  si: 'Slovenia',
  ee: 'Estonia',
  lv: 'Latvia',
  lt: 'Lithuania',
  gr: 'Greece',
};

const COUNTRY_PATTERNS: Array<{ country: string; rx: RegExp }> = [
  { country: 'Germany', rx: /\b(germany|deutschland|munich|münchen|stuttgart|berlin|hamburg|frankfurt|cologne|köln|düsseldorf|wolfsburg|ingolstadt|karlsruhe|leipzig|nuremberg|nürnberg|aachen|bremen|hanover|hannover|esslingen|schwieberdingen|reutlingen|heilbronn|feuerbach|gerlingen|renningen|abstatt|bonn|essen|dortmund)\b/i },
  { country: 'United Kingdom', rx: /\b(united kingdom|\buk\b|england|scotland|wales|london|oxford|oxfordshire|birmingham|coventry|warwick|gaydon|manchester|leeds|bristol|cambridge|milton keynes|derby|nottingham|sheffield|edinburgh|glasgow|silverstone|bicester|bedford|cranfield)\b/i },
  { country: 'Netherlands', rx: /\b(netherlands|holland|amsterdam|eindhoven|rotterdam|utrecht|delft|helmond|tilburg|the hague|groningen|arnhem)\b/i },
  { country: 'Denmark', rx: /\b(denmark|copenhagen|københavn|aarhus|odense|aalborg)\b/i },
  { country: 'Luxembourg', rx: /\bluxembourg\b/i },
  { country: 'Ireland', rx: /\b(ireland|dublin|cork|galway|limerick|shannon)\b/i },
  { country: 'Belgium', rx: /\b(belgium|brussels|ghent|antwerp|leuven|mechelen|liege)\b/i },
  { country: 'Austria', rx: /\b(austria|vienna|wien|graz|linz|salzburg|innsbruck|steyr)\b/i },
  { country: 'France', rx: /\b(france|paris|toulouse|lyon|marseille|lille|bordeaux|nantes|strasbourg|rennes|grenoble|montbéliard)\b/i },
  { country: 'Sweden', rx: /\b(sweden|gothenburg|göteborg|stockholm|malmö|malmo|trollhättan|södertälje|linköping|västerås)\b/i },
  { country: 'Finland', rx: /\b(finland|helsinki|espoo|tampere|turku|oulu)\b/i },
  { country: 'Norway', rx: /\b(norway|oslo|trondheim|bergen|stavanger|kongsberg)\b/i },
  { country: 'Switzerland', rx: /\b(switzerland|zurich|zürich|geneva|basel|bern|lausanne|winterthur|zug)\b/i },
  { country: 'Czech Republic', rx: /\b(czech republic|czechia|prague|praha|brno|ostrava|plzen|mladá boleslav|české budějovice)\b/i },
  { country: 'Poland', rx: /\b(poland|warsaw|warszawa|krakow|kraków|wroclaw|wrocław|katowice|gdansk|gdańsk|poznan|poznań|łódź|lodz|gliwice)\b/i },
  { country: 'Hungary', rx: /\b(hungary|budapest|győr|gyor|debrecen|kecskemét|miskolc|hatvan)\b/i },
  { country: 'Slovakia', rx: /\b(slovakia|bratislava|košice|kosice|žilina|zilina|trnava|nitra)\b/i },
  { country: 'Spain', rx: /\b(spain|madrid|barcelona|valencia|bilbao|zaragoza|seville|pamplona|vigo)\b/i },
  { country: 'Italy', rx: /\b(italy|milan|milano|turin|torino|bologna|modena|rome|roma|maranello|florence|padova|brescia)\b/i },
  { country: 'Portugal', rx: /\b(portugal|lisbon|lisboa|porto|braga|aveiro|coimbra)\b/i },
  { country: 'Romania', rx: /\b(romania|bucharest|bucurești|timisoara|timișoara|cluj|sibiu|iasi|iași|brasov|brașov|pitesti|craiova)\b/i },
  { country: 'Singapore', rx: /\bsingapore\b/i },
  { country: 'Malaysia', rx: /\b(malaysia|kuala lumpur|penang|johor|selangor|shah alam)\b/i },
  { country: 'South Korea', rx: /\b(south korea|korea|seoul|suwon|incheon|busan|ulsan|pangyo|hwaseong)\b/i },
  { country: 'Japan', rx: /\b(japan|tokyo|yokohama|nagoya|osaka|toyota|kyoto|hiroshima|shizuoka|fukuoka)\b/i },
  { country: 'China', rx: /\b(china|shanghai|beijing|shenzhen|suzhou|guangzhou|wuxi|chongqing|hangzhou|tianjin|nanjing|changsha|wuhan)\b/i },
  { country: 'Thailand', rx: /\b(thailand|bangkok|rayong|chonburi|samut prakan|ayutthaya)\b/i },
  { country: 'Vietnam', rx: /\b(vietnam|ho chi minh|hanoi|hai phong|da nang)\b/i },
  { country: 'Canada', rx: /\b(canada|toronto|oakville|mississauga|waterloo|ottawa|montreal|vancouver|calgary|windsor|ontario|quebec|british columbia)\b/i },
  { country: 'Australia', rx: /\b(australia|melbourne|sydney|brisbane|perth|adelaide|canberra|geelong)\b/i },
  { country: 'New Zealand', rx: /\b(new zealand|auckland|wellington|christchurch|hamilton)\b/i },
  { country: 'UAE', rx: /\b(uae|united arab emirates|dubai|abu dhabi|sharjah)\b/i },
  { country: 'United States', rx: /\b(united states|\busa\b|\bu\.s\.|california|michigan|texas|ohio|arizona|washington|santa cruz|marina|foster city|fremont|detroit|seattle|pittsburgh|san francisco|los angeles|san jose|irvine|austin|boston|new york|,\s*(ca|tx|mi|oh|az|wa|pa|il|ny|ga|nc|fl|co|ma)\b)/i },
  { country: 'Croatia', rx: /\b(croatia|zagreb|sveta nedelja)\b/i },
  { country: 'India', rx: /\b(india|bengaluru|bangalore|pune|chennai|hyderabad|coimbatore|gurugram|gurgaon|noida|mumbai|delhi)\b/i },
];

export function resolveCountryAndCity(
  locationRaw: string,
  countryHint?: string,
  cityHint?: string
): { country: string; city: string } {
  let country = 'Not specified';
  if (countryHint) {
    const code = countryHint.trim().toLowerCase();
    country = ISO_COUNTRY_MAP[code] ?? countryHint.trim();
  }

  if (country === 'Not specified' || country.length === 2) {
    for (const p of COUNTRY_PATTERNS) {
      if (p.rx.test(locationRaw)) {
        country = p.country;
        break;
      }
    }
  }

  const city = cityHint?.trim()
    || (locationRaw && locationRaw !== 'Not specified'
      ? locationRaw.split(',')[0].trim()
      : 'Not specified');

  return { country, city };
}

function normalizeArrangement(hint?: string, locationRaw = '', description = ''): WorkArrangement {
  const combined = `${hint ?? ''} ${locationRaw}`.toLowerCase();
  if (/\bremote\b|\bhome office\b|\bwork from home\b/i.test(combined)) return 'Remote';
  if (/\bhybrid\b/i.test(combined)) return 'Hybrid';
  if (/\bon[- ]?site\b|\boffice\b|\bplant\b|\bfactory\b/i.test(combined)) return 'On-site';
  if (/\bhybrid work\b|\bhybrid model\b/i.test(description.slice(0, 1200))) return 'Hybrid';
  if (/\bfully remote\b|\b100% remote\b/i.test(description.slice(0, 1200))) return 'Remote';
  return 'Not specified';
}

function extractQualificationsList(text: string): { required: string[]; preferred: string[] } {
  const lines = text
    .split('\n')
    .map((l) => l.replace(/^[\s•\-*·]+/, '').trim())
    .filter((l) => l.length >= 18 && l.length <= 220);

  const required: string[] = [];
  const preferred: string[] = [];
  let mode: 'none' | 'req' | 'pref' = 'none';

  for (const line of lines) {
    const lower = line.toLowerCase();
    if (/^(preferred|nice to have|bonus|desirable|plus|additional skills|what sets you apart)/i.test(lower)) {
      mode = 'pref';
      continue;
    }
    if (/^(requirements|qualifications|what you bring|must have|minimum qualifications|required|your profile|who you are|skills & experience)/i.test(lower)) {
      mode = 'req';
      continue;
    }
    if (mode === 'req' && required.length < 8) {
      required.push(line);
    } else if (mode === 'pref' && preferred.length < 6) {
      preferred.push(line);
    }
  }

  return { required, preferred };
}

export function normalizeRawJob(
  raw: RawCollectedJob,
  profile: UserProfile,
  collectedAt = new Date().toISOString()
): Job {
  const cleanDescription = stripHtml(raw.description || '');
  const { country, city } = resolveCountryAndCity(raw.locationRaw, raw.countryHint, raw.cityHint);
  const region = getRegionForCountry(country);
  const careerTrack = classifyCareerTrack(raw.title, cleanDescription);
  const exp = extractYearsRequired(cleanDescription);
  const skills = extractSkillsFromText(`${raw.title}\n${cleanDescription}`);
  const { required: requiredQualifications, preferred: preferredQualifications } =
    extractQualificationsList(cleanDescription);

  const prefText = preferredQualifications.join(' ');
  const preferredSkills = prefText ? extractSkillsFromText(prefText) : [];
  const requiredSkills = skills.filter((s) => !preferredSkills.includes(s));

  const lang = detectLanguages(cleanDescription, country);
  const workPermit = detectWorkPermitInfo(cleanDescription, raw.visaSponsorshipFlag);
  const workArrangement = normalizeArrangement(raw.workArrangementHint, raw.locationRaw, cleanDescription);

  const baseJob: Omit<Job, 'match'> = {
    id: raw.externalId,
    title: raw.title,
    company: raw.company,
    companyWebsite: raw.companyWebsite,
    url: raw.url,
    country,
    region,
    city,
    workArrangement,
    careerTrack,
    description: cleanDescription || 'Full job description not provided in feed. Open the original posting link to review complete requirements.',
    requiredQualifications,
    preferredQualifications,
    requiredExperience: exp.label,
    requiredExperienceYears: exp.years,
    requiredSkills: requiredSkills.length > 0 ? requiredSkills : skills,
    preferredSkills,
    requiredLanguage: lang.requiredLanguage,
    englishRequirement: lang.englishRequirement,
    localLanguageRequirement: lang.localLanguageRequirement,
    workPermitStatus: workPermit.status,
    workPermitNotes: workPermit.notes,
    salaryRange: raw.salaryRange || 'Not specified',
    currency: raw.currency || 'Not specified',
    employmentType: raw.employmentType || 'Not specified',
    postingDate: raw.postingDate ?? null,
    closingDate: null,
    sourceName: raw.sourceName,
    sourceType: raw.sourceType,
    dateCollected: collectedAt,
    lastVerifiedDate: collectedAt,
    status: 'active',
  };

  const match = evaluateJobMatch(baseJob, profile);
  return { ...baseJob, match };
}

