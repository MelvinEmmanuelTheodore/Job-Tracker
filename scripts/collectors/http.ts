export interface RawCollectedJob {
  externalId: string;
  title: string;
  company: string;
  companyWebsite: string;
  url: string;
  locationRaw: string;
  countryHint?: string;
  cityHint?: string;
  description: string;
  employmentType?: string;
  workArrangementHint?: string;
  postingDate?: string | null;
  closingDate?: string | null;
  salaryRange?: string;
  currency?: string;
  experienceYearsHint?: number;
  visaSponsorshipFlag?: boolean;
  sourceName: string;
  sourceType: string;
}

export interface HttpOptions {
  timeoutMs?: number;
  retries?: number;
  delayMs?: number;
}

export async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function fetchJsonWithRetry<T>(
  url: string,
  options: HttpOptions = {}
): Promise<T> {
  const timeoutMs = options.timeoutMs ?? 15_000;
  const retries = options.retries ?? 2;
  const baseDelay = options.delayMs ?? 700;

  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'GlobalEngineeringJobRadar/1.0 (+https://github.com)',
          Accept: 'application/json',
        },
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (res.status === 429 && attempt < retries) {
        await sleep(baseDelay * (attempt + 2));
        continue;
      }
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} ${res.statusText}`);
      }
      return (await res.json()) as T;
    } catch (err) {
      clearTimeout(timer);
      lastErr = err;
      if (attempt < retries) {
        await sleep(baseDelay * (attempt + 1));
      }
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
}

