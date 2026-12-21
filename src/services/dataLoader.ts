import type { CollectionMetadata, CountryIntelligence, Job } from '../types/index.ts';
import { COUNTRY_INTELLIGENCE } from '../config/countries.ts';

export interface LoadedDataset {
  jobs: Job[];
  metadata: CollectionMetadata | null;
  countries: CountryIntelligence[];
  errors: string[];
}

export async function loadInitialDataset(): Promise<LoadedDataset> {
  const errors: string[] = [];
  let jobs: Job[] = [];
  let metadata: CollectionMetadata | null = null;
  let countries: CountryIntelligence[] = COUNTRY_INTELLIGENCE;

  try {
    const res = await fetch('./data/jobs.json', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data)) {
        jobs = data;
      } else {
        errors.push('jobs.json had unexpected format (expected an array).');
      }
    } else if (res.status !== 404) {
      errors.push(`Failed to load jobs.json (HTTP ${res.status}).`);
    }
  } catch (err) {
    errors.push(`Could not fetch jobs.json: ${err instanceof Error ? err.message : String(err)}`);
  }

  try {
    const res = await fetch('./data/metadata.json', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (data && typeof data === 'object') {
        metadata = data as CollectionMetadata;
      }
    }
  } catch {
    // metadata is optional when starting empty
  }

  try {
    const res = await fetch('./data/countries.json', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        countries = data as CountryIntelligence[];
      }
    }
  } catch {
    // fallback to built-in COUNTRY_INTELLIGENCE
  }

  return { jobs, metadata, countries, errors };
}

