/**
 * OpenSubtitles without an API key, through the public feed Stremio's players use: Cinemeta finds the IMDb id, the
 * subtitle add-on lists the files. A third-party service, so it is off until the person switches it on.
 */
import type { SubtitleCandidate, SubtitleContext, SubtitleProvider, SubtitleQuery } from '../types.ts';
import { httpText, parseJson } from '../../search/http.ts';
import { baseLanguage, normalizeLanguage } from '../languages.ts';
import { httpBytes, toPayload } from '../http.ts';
import { stripSlash } from '../match.ts';

export const ID = 'stremio';
const CINEMETA = 'https://v3-cinemeta.strem.io';
/** The most rows kept for each language: a popular film has hundreds. */
const PER_LANGUAGE = 8;
/** Downloads are followed only to the feed's own hosts. */
const FILE_URL = /^https:\/\/[a-z0-9.-]+\.strem\.io\//i;

const flat = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/** The id of the entry whose name is the title, preferring the right year. */
export function pickId(body: string, title: string, year?: number): string | null {
  const metas = parseJson(body)?.metas;
  if (!Array.isArray(metas)) return null;
  const same = metas.filter((m) => flat(String(m?.name ?? '')) === flat(title) && /^tt\d+$/.test(String(m?.id ?? '')));
  const hit = year === undefined ? same[0] : same.find((m) => String(m.releaseInfo ?? '').startsWith(String(year)));
  return hit ? String(hit.id) : null;
}

export function parseList(body: string, wanted: readonly string[]): SubtitleCandidate[] {
  const rows = parseJson(body)?.subtitles;
  if (!Array.isArray(rows)) return [];
  const bases = new Set(wanted.map(baseLanguage));
  const count = new Map<string, number>();
  const out: SubtitleCandidate[] = [];
  for (const r of rows) {
    const language = normalizeLanguage(String(r?.lang ?? ''));
    const url = String(r?.url ?? '');
    if (!language || !bases.has(baseLanguage(language)) || !FILE_URL.test(url)) continue;
    const n = count.get(language) ?? 0;
    if (n >= PER_LANGUAGE) continue;
    count.set(language, n + 1);
    const name = String(r.movieReleaseName || r.subtitleFileName || `OpenSubtitles ${r.id}`);
    out.push({ providerId: ID, id: url, language, releaseName: name, matchedBy: 'title' });
  }
  return out;
}

export const stremio: SubtitleProvider = {
  id: ID,
  name: 'OpenSubtitles (no key)',
  homepage: 'https://www.opensubtitles.org',
  mirrors: ['https://opensubtitles-v3.strem.io'],
  languages: 'many',
  kinds: ['movie', 'episode'],
  matches: ['imdb', 'name'],
  group: 'B',
  enabledByDefault: false,
  async search(q: SubtitleQuery, ctx: SubtitleContext): Promise<SubtitleCandidate[]> {
    const episode = q.season !== undefined && q.episode !== undefined;
    const kind = episode ? 'series' : 'movie';
    const get = (url: string) => httpText(url, { signal: ctx.signal, accept: 'application/json' });
    let imdb = /^(tt)?\d+$/.test(q.imdbId ?? '') ? `tt${String(q.imdbId).replace(/^tt/, '')}` : null;
    if (!imdb && q.title.trim()) imdb = pickId(await get(`${CINEMETA}/catalog/${kind}/top/search=${encodeURIComponent(q.title)}.json`), q.title, episode ? undefined : q.year);
    if (!imdb) return [];
    const key = episode ? `${imdb}:${q.season}:${q.episode}` : imdb;
    return parseList(await get(`${stripSlash(ctx.baseUrl)}/subtitles/${kind}/${key}.json`), q.languages);
  },
  async download(c: SubtitleCandidate, ctx: SubtitleContext) {
    if (!FILE_URL.test(c.id)) throw new Error('not a feed file');
    const { bytes } = await httpBytes(c.id, { signal: ctx.signal });
    return toPayload(bytes, c.language);
  },
};
