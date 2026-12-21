import type { Job, UserProfile, WorkArrangement } from '../../src/types/index.ts';
import { getRegionForCountry } from '../../src/config/countries.ts';
import { stripHtml } from '../../src/utils/format.ts';
import {
  classifyCareerTrack,
  computeLocationRanking,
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
  sa: 'Saudi Arabia',
  bg: 'Bulgaria',
  rs: 'Serbia',
  si: 'Slovenia',
  ee: 'Estonia',
  lv: 'Latvia',
  lt: 'Lithuania',
  gr: 'Greece',
};

// Country TLD fallback — explicitly NEVER maps .com to any country!
const HOST_TLD_COUNTRY: Array<{ suffix: string; country: string }> = [
  { suffix: '.co.uk', country: 'United Kingdom' },
  { suffix: '.uk', country: 'United Kingdom' },
  { suffix: '.nl', country: 'Netherlands' },
  { suffix: '.ch', country: 'Switzerland' },
  { suffix: '.fr', country: 'France' },
  { suffix: '.de', country: 'Germany' },
  { suffix: '.at', country: 'Austria' },
  { suffix: '.se', country: 'Sweden' },
  { suffix: '.sg', country: 'Singapore' },
  { suffix: '.jp', country: 'Japan' },
  { suffix: '.lu', country: 'Luxembourg' },
];

const COUNTRY_PATTERNS: Array<{ country: string; rx: RegExp }> = [
  { country: 'Germany', rx: /\b(germany|deutschland|munich|münchen|stuttgart|berlin|hamburg|frankfurt|cologne|köln|düsseldorf|wolfsburg|ingolstadt|karlsruhe|leipzig|nuremberg|nürnberg|aachen|bremen|hanover|hannover|esslingen|schwieberdingen|reutlingen|heilbronn|feuerbach|gerlingen|renningen|abstatt|bonn|essen|dortmund|schweinfurt|leonberg|lindau|magdeburg|regensburg|bochum|mannheim|ulm|mainz|bielefeld|wuppertal|augsburg|braunschweig|dresden)\b/i },
  { country: 'United Kingdom', rx: /\b(united kingdom|\buk\b|u\.k\.|england|scotland|wales|london|oxford|oxfordshire|birmingham|coventry|warwick|gaydon|manchester|leeds|bristol|cambridge|milton keynes|derby|nottingham|sheffield|edinburgh|glasgow|silverstone|bicester|bedford|cranfield|warrington|toomebridge|belfast|cardiff|reading|guildford|solihull|hetchel)\b/i },
  { country: 'Netherlands', rx: /\b(netherlands|holland|amsterdam|eindhoven|rotterdam|utrecht|delft|helmond|tilburg|the hague|groningen|arnhem|veenendaal|zoetermeer|haarlem|breda|nijmegen|enschede|maastricht)\b/i },
  { country: 'Denmark', rx: /\b(denmark|copenhagen|københavn|aarhus|odense|aalborg|esbjerg|vejle)\b/i },
  { country: 'Luxembourg', rx: /\b(luxembourg|esch-sur-alzette|differdange|kirchberg)\b/i },
  { country: 'Ireland', rx: /\b(ireland|dublin|cork|galway|limerick|shannon|waterford)\b/i },
  { country: 'Belgium', rx: /\b(belgium|brussels|bruxelles|ghent|gent|antwerp|leuven|mechelen|liege)\b/i },
  { country: 'Austria', rx: /\b(austria|vienna|wien|graz|linz|salzburg|innsbruck|steyr|klagenfurt)\b/i },
  { country: 'France', rx: /\b(france|paris|toulouse|lyon|marseille|lille|bordeaux|nantes|strasbourg|rennes|grenoble|montbéliard|sochaux|poissy|guyancourt|rambouillet|troyes)\b/i },
  { country: 'Sweden', rx: /\b(sweden|sverige|gothenburg|göteborg|stockholm|malmö|malmo|trollhättan|södertälje|linköping|västerås|uppsala|lund|skövde|örebro|karlstad|helsingborg|borås)\b/i },
  { country: 'Finland', rx: /\b(finland|helsinki|espoo|tampere|turku|oulu|jyväskylä|vaasa)\b/i },
  { country: 'Norway', rx: /\b(norway|oslo|trondheim|bergen|stavanger|kongsberg|drammen|moss)\b/i },
  { country: 'Switzerland', rx: /\b(switzerland|schweiz|suisse|zurich|zürich|geneva|genève|basel|bern|lausanne|winterthur|zug|olten|küsnacht|aarau|baden|lucerne|luzern|st\.?\s?gallen|solothurn)\b/i },
  { country: 'Czech Republic', rx: /\b(czech republic|czechia|prague|praha|brno|ostrava|plzen|plzeň|mladá boleslav|české budějovice|liberec|olomouc|jičín)\b/i },
  { country: 'Poland', rx: /\b(poland|warsaw|warszawa|krakow|kraków|wroclaw|wrocław|katowice|gdansk|gdańsk|poznan|poznań|łódź|lodz|gliwice|tychy|bielsko-biała)\b/i },
  { country: 'Hungary', rx: /\b(hungary|budapest|győr|gyor|debrecen|kecskemét|miskolc|hatvan|veszprém|székesfehérvár|szeged)\b/i },
  { country: 'Slovakia', rx: /\b(slovakia|bratislava|košice|kosice|žilina|zilina|trnava|nitra|zvolen)\b/i },
  { country: 'Spain', rx: /\b(spain|madrid|barcelona|valencia|bilbao|zaragoza|seville|pamplona|vigo|martorell|valladolid)\b/i },
  { country: 'Italy', rx: /\b(italy|milan|milano|turin|torino|bologna|modena|rome|roma|maranello|florence|padova|brescia|bergamo|monza|parma)\b/i },
  { country: 'Portugal', rx: /\b(portugal|lisbon|lisboa|porto|braga|aveiro|coimbra|lousado|ovar|palmela|guimarães)\b/i },
  { country: 'Romania', rx: /\b(romania|bucharest|bucurești|timisoara|timișoara|cluj|sibiu|iasi|iași|brasov|brașov|pitesti|craiova|arad|oradea)\b/i },
  { country: 'Singapore', rx: /\b(singapore|jurong|tuas|boon lay|changi|woodlands|tampines)\b/i },
  { country: 'Malaysia', rx: /\b(malaysia|kuala lumpur|penang|johor|selangor|shah alam|cyberjaya|subang)\b/i },
  { country: 'South Korea', rx: /\b(south korea|korea|seoul|suwon|incheon|busan|ulsan|pangyo|hwaseong|icheon|pyeongtaek|daejeon|sejong|changwon)\b/i },
  { country: 'Japan', rx: /\b(japan|tokyo|yokohama|nagoya|osaka|toyota|kyoto|hiroshima|shizuoka|fukuoka|kawasaki|saitama|chiba|tsukuba)\b/i },
  { country: 'China', rx: /\b(china|shanghai|beijing|shenzhen|suzhou|guangzhou|wuxi|chongqing|hangzhou|tianjin|nanjing|changsha|wuhan|wuhu|hefei|chengdu|xian|xi'an|ningbo|changchun)\b/i },
  { country: 'Thailand', rx: /\b(thailand|bangkok|rayong|chonburi|samut prakan|ayutthaya|pathum thani)\b/i },
  { country: 'Vietnam', rx: /\b(vietnam|ho chi minh|hanoi|hai phong|da nang|binh duong|dong nai)\b/i },
  { country: 'Canada', rx: /\b(canada|toronto|oakville|mississauga|waterloo|ottawa|montreal|vancouver|calgary|windsor|ontario|quebec|british columbia)\b/i },
  { country: 'Australia', rx: /\b(australia|melbourne|sydney|brisbane|perth|adelaide|canberra|geelong)\b/i },
  { country: 'New Zealand', rx: /\b(new zealand|auckland|wellington|christchurch|hamilton)\b/i },
  { country: 'UAE', rx: /\b(uae|united arab emirates|dubai|abu dhabi|sharjah)\b/i },
  { country: 'Saudi Arabia', rx: /\b(saudi arabia|riyadh|jeddah|king abdullah economic city|kaec|dammam|al-khobar)\b/i },
  { country: 'Israel', rx: /\b(israel|tel aviv|herzliya|jerusalem|haifa)\b/i },
  { country: 'United States', rx: /\b(united states|\busa\b|\bu\.s\.|california|michigan|texas|ohio|arizona|washington|santa cruz|marina|foster city|fremont|detroit|seattle|pittsburgh|san francisco|los angeles|san jose|irvine|austin|boston|new york|newark|casa grande|mountain view|sunnyvale|san carlos|hayward|,\s*(ca|tx|mi|oh|az|wa|pa|il|ny|ga|nc|fl|co|ma|va|nj|or|ut|nv|md|mn|tn|mo|in|wi|sc|al|ky|la|ok|ct|ia|ms|ar|ks|nm|ne|wv|id|hi|nh|me|mt|ri|de|sd|nd|ak|vt|wy|dc)\b)/i },
  { country: 'Croatia', rx: /\b(croatia|zagreb|sveta nedelja)\b/i },
  { country: 'India', rx: /\b(india|bengaluru|bangalore|pune|chennai|hyderabad|coimbatore|gurugram|gurgaon|noida|mumbai|delhi)\b/i },
];

export function resolveCountryFromUrlHost(url: string): string | null {
  try {
    const host = new URL(url).hostname.toLowerCase();
    // Never guess country from generic .com/.org/.net/.io
    for (const entry of HOST_TLD_COUNTRY) {
      if (host.endsWith(entry.suffix)) {
        return entry.country;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function resolveCountryAndCity(
  locationRaw: string,
  countryHint?: string,
  cityHint?: string,
  url?: string
): { country: string; city: string } {
  let country = 'Not specified';
  if (countryHint) {
    const code = countryHint.trim().toLowerCase();
    country = ISO_COUNTRY_MAP[code] ?? countryHint.trim();
  }

  if (country === 'Not specified' || country.length <= 2) {
    for (const p of COUNTRY_PATTERNS) {
      if (p.rx.test(locationRaw)) {
        country = p.country;
        break;
      }
    }
  }

  // Fallback to country-specific domain TLD ONLY when location didn't resolve (never assumes .com)
  if ((country === 'Not specified' || country.length <= 2) && url) {
    const fromHost = resolveCountryFromUrlHost(url);
    if (fromHost) country = fromHost;
  }

  const rawCity =
    cityHint?.trim() ||
    (locationRaw && locationRaw !== 'Not specified' ? locationRaw.split(',')[0].trim() : 'Not specified');
  const city = /^remote(\s+job)?$/i.test(rawCity) ? 'Remote' : rawCity;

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
    if (/^(preferred|nice to have|bonus|desirable|plus|additional skills|what sets you apart|meriterande)/i.test(lower)) {
      mode = 'pref';
      continue;
    }
    if (/^(requirements|qualifications|what you bring|must have|minimum qualifications|required|your profile|who you are|skills & experience|kvalifikationer|krav)/i.test(lower)) {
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
  const { country, city } = resolveCountryAndCity(raw.locationRaw, raw.countryHint, raw.cityHint, raw.url);
  const region = getRegionForCountry(country);
  const careerTrack = classifyCareerTrack(raw.title, cleanDescription);

  const extractedExp = extractYearsRequired(cleanDescription);
  const requiredExperienceYears =
    typeof raw.experienceYearsHint === 'number' ? raw.experienceYearsHint : extractedExp.years;
  const requiredExperience =
    typeof raw.experienceYearsHint === 'number'
      ? `${raw.experienceYearsHint}+ years`
      : extractedExp.label;

  const skills = extractSkillsFromText(`${raw.title}\n${cleanDescription}`);
  const { required: requiredQualifications, preferred: preferredQualifications } =
    extractQualificationsList(cleanDescription);

  const prefText = preferredQualifications.join(' ');
  const preferredSkills = prefText ? extractSkillsFromText(prefText) : [];
  const requiredSkills = skills.filter((s) => !preferredSkills.includes(s));

  const lang = detectLanguages(`${raw.title}\n${cleanDescription}`, country);
  const workPermit = detectWorkPermitInfo(cleanDescription, raw.visaSponsorshipFlag);
  const workArrangement = normalizeArrangement(raw.workArrangementHint, raw.locationRaw, cleanDescription);

  const hasNonAsciiTitle = /[\u3040-\u30ff\u4e00-\u9faf\uac00-\ud7af]/.test(raw.title);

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
    description:
      cleanDescription ||
      'Full job description not provided in feed. Open the original posting link to review complete requirements.',
    originalTitle: hasNonAsciiTitle ? raw.title : undefined,
    originalLanguage: hasNonAsciiTitle ? lang.requiredLanguage : undefined,
    requiredQualifications,
    preferredQualifications,
    requiredExperience,
    requiredExperienceYears,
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
    closingDate: raw.closingDate ?? null,
    sourceName: raw.sourceName,
    sourceType: raw.sourceType,
    dateCollected: collectedAt,
    lastVerifiedDate: collectedAt,
    status: 'active',
  };

  const match = evaluateJobMatch(baseJob, profile);
  const locRank = computeLocationRanking({ country, region, match }, profile);

  return {
    ...baseJob,
    match,
    locationPriority: locRank.priority,
    locationAdjustment: locRank.adjustment,
    discoveryScore: locRank.discoveryScore,
  };
}
