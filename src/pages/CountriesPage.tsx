import { useMemo, useState } from 'react';
import { ExternalLink, Globe2, Info, Search } from 'lucide-react';
import type { CountryIntelligence, Job } from '../types/index.ts';
import { formatDate } from '../utils/format.ts';

interface CountriesPageProps {
  countries: CountryIntelligence[];
  jobs: Job[];
  onFilterByCountry: (country: string) => void;
}

export function CountriesPage({ countries, jobs, onFilterByCountry }: CountriesPageProps) {
  const [search, setSearch] = useState('');
  const [region, setRegion] = useState<'ALL' | 'Europe' | 'Asia' | 'Other'>('ALL');

  const jobCounts = useMemo(() => {
    const map = new Map<string, number>();
    jobs
      .filter((j) => j.status === 'active')
      .forEach((j) => map.set(j.country, (map.get(j.country) ?? 0) + 1));
    return map;
  }, [jobs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return countries.filter((c) => {
      if (region !== 'ALL' && c.region !== region) return false;
      if (q) {
        const hay = `${c.country} ${c.industryPresence} ${c.marketObservations} ${c.commonLanguages} ${c.workPermitRoute}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [countries, region, search]);

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2.5 rounded-xl border border-slate-800 bg-surface-900 px-4 py-3 text-xs text-slate-300">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
        <p>
          Reference guide only — immigration rules, salary thresholds, and visa routes change frequently. Always verify current requirements directly on the official government portal linked for each country. No legal guarantees or outdated thresholds are presented here.
        </p>
      </div>

      {/* Filters */}
      <div className="card-base flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search country, industry, language, visa route (e.g. Blue Card, Skilled Worker)..."
            className="input-base pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(['ALL', 'Europe', 'Asia', 'Other'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRegion(r)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                region === r
                  ? 'border-sky-500/40 bg-sky-500/15 text-sky-300'
                  : 'border-slate-800 bg-surface-950 text-slate-400 hover:border-slate-700 hover:text-slate-200'
              }`}
            >
              {r === 'ALL' ? `All (${countries.length})` : r}
            </button>
          ))}
        </div>
      </div>

      {/* Country Grid */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((c) => {
          const count = jobCounts.get(c.country) ?? 0;
          return (
            <article key={c.country} className="card-base flex flex-col p-5 transition hover:border-slate-700">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <Globe2 className="h-4 w-4 text-sky-400" />
                    <h2 className="text-base font-semibold text-slate-50">{c.country}</h2>
                  </div>
                  <span className="mt-0.5 inline-block text-[11px] uppercase tracking-wider text-slate-500">
                    {c.region}
                  </span>
                </div>
                {count > 0 ? (
                  <button
                    type="button"
                    onClick={() => onFilterByCountry(c.country)}
                    className="rounded-md border border-sky-500/35 bg-sky-500/15 px-2 py-0.5 font-mono text-xs font-medium text-sky-300 hover:bg-sky-500/25"
                  >
                    {count} active
                  </button>
                ) : (
                  <span className="rounded-md border border-slate-800 bg-surface-950 px-2 py-0.5 font-mono text-[11px] text-slate-500">
                    0 active
                  </span>
                )}
              </div>

              <dl className="mt-4 flex-1 space-y-2.5 text-xs">
                <div>
                  <dt className="font-semibold text-slate-300">Industry Presence</dt>
                  <dd className="mt-0.5 leading-relaxed text-slate-400">{c.industryPresence}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-slate-300">Market Notes</dt>
                  <dd className="mt-0.5 leading-relaxed text-slate-400">{c.marketObservations}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-slate-300">Languages & English</dt>
                  <dd className="mt-0.5 leading-relaxed text-slate-400">
                    <span className="text-slate-300">{c.commonLanguages}.</span> {c.englishEnvironment}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-slate-300">General Work-Permit Route</dt>
                  <dd className="mt-0.5 leading-relaxed text-slate-400">{c.workPermitRoute}</dd>
                </div>
              </dl>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
                <a
                  href={c.officialImmigrationLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-400 hover:text-sky-300"
                >
                  <span>{c.officialSourceName}</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <span className="text-[10px] text-slate-500">Checked {formatDate(c.lastVerifiedDate)}</span>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
