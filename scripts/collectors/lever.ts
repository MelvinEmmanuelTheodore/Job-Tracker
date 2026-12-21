import type { JobSourceConfig } from '../../src/types/index.ts';
import { fetchJsonWithRetry, type RawCollectedJob } from './http.ts';

type LeverPosting = {
  id: string;
  text: string;
  hostedUrl: string;
  categories?: {
    commitment?: string;
    location?: string;
    team?: string;
  };
  workplaceType?: string;
  createdAt?: number;
  descriptionPlain?: string;
  description?: string;
  lists?: Array<{ text?: string; content?: string }>;
  additionalPlain?: string;
};

export async function collectLever(source: JobSourceConfig): Promise<RawCollectedJob[]> {
  const data = await fetchJsonWithRetry<LeverPosting[]>(source.endpoint);
  if (!Array.isArray(data)) return [];
  return data
    .filter((j) => j.text && j.hostedUrl)
    .map((j) => {
      const listsText = (j.lists ?? [])
        .map((l) => `${l.text ?? ''}\n${l.content ?? ''}`)
        .join('\n\n');
      const fullDesc = [j.descriptionPlain || j.description || '', listsText, j.additionalPlain || '']
        .filter(Boolean)
        .join('\n\n');
      return {
        externalId: `lv_${source.token ?? source.id}_${j.id}`,
        title: j.text.trim(),
        company: source.company ?? source.name,
        companyWebsite: source.website,
        url: j.hostedUrl,
        locationRaw: j.categories?.location ?? 'Not specified',
        workArrangementHint: j.workplaceType,
        employmentType: j.categories?.commitment,
        description: fullDesc,
        postingDate: j.createdAt ? new Date(j.createdAt).toISOString() : null,
        sourceName: source.name,
        sourceType: 'lever',
      };
    });
}

