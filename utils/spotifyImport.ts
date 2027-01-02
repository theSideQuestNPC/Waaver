// A Spotify library, saved from YouTube. Spotify's own audio is encrypted and is never touched: this reads a list of
// song names (from Spotify's data download, an exported CSV or plain lines) and looks each one up. Plain node can
// import this file.

export interface Track {
  artist: string;
  title: string;
}

export const MAX_TRACKS = 5000;

const clean = (v: unknown) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, 200) : '');

/** One CSV line, quotes and doubled quotes included. */
function cells(line: string): string[] {
  const out: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (line[i + 1] === '"') cell += line[++i];
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ',') {
      out.push(cell);
      cell = '';
    } else cell += c;
  }
  out.push(cell);
  return out;
}

/** `YourLibrary.json` and `Playlist1.json` from Spotify's "Download your data". */
function fromJson(data: unknown): Track[] {
  const d = data as { tracks?: unknown; playlists?: unknown };
  const rows: { artist?: unknown; track?: unknown }[] = Array.isArray(d?.tracks) ? (d.tracks as never) : [];
  const out = rows.map((t) => ({ artist: clean(t?.artist), title: clean(t?.track) }));
  const lists: { items?: { track?: { trackName?: unknown; artistName?: unknown } | null }[] }[] = Array.isArray(d?.playlists) ? (d.playlists as never) : [];
  for (const list of lists) for (const item of list?.items ?? []) out.push({ artist: clean(item?.track?.artistName), title: clean(item?.track?.trackName) });
  return out;
}

/** Songs in a pasted or picked text: Spotify's JSON, a CSV with "Track Name" and "Artist Name(s)", or "Artist - Title" lines. */
export function parseTrackList(text: string): Track[] {
  const body = text.replace(/^﻿/, '').trim();
  if (!body) return [];
  let found: Track[];
  if (body.startsWith('{')) {
    try {
      found = fromJson(JSON.parse(body));
    } catch {
      return [];
    }
  } else {
    const lines = body.split(/\r?\n/).filter((l) => l.trim());
    const head = cells(lines[0]).map((c) => c.trim().toLowerCase());
    const title = head.findIndex((h) => h === 'track name');
    const artist = head.findIndex((h) => h.startsWith('artist name'));
    found =
      title >= 0 && artist >= 0
        ? lines.slice(1).map((l) => {
            const c = cells(l);
            return { artist: clean(c[artist]), title: clean(c[title]) };
          })
        : lines.map((l) => {
            const at = l.indexOf(' - ');
            return at < 0 ? { artist: '', title: clean(l) } : { artist: clean(l.slice(0, at)), title: clean(l.slice(at + 3)) };
          });
  }
  const seen = new Set<string>();
  const out: Track[] = [];
  for (const t of found) {
    const key = `${t.artist}\n${t.title}`.toLowerCase();
    if (!t.title || seen.has(key)) continue;
    seen.add(key);
    out.push(t);
    if (out.length === MAX_TRACKS) break;
  }
  return out;
}

export const trackName = (t: Track) => (t.artist ? `${t.artist} - ${t.title}` : t.title);

/** A shared or pasted link to one Spotify song. Its audio is encrypted, so the link leads to the name lookup instead. */
export const spotifyTrackLink = (link: string): string | null =>
  /https:\/\/open\.spotify\.com\/(?:intl-[a-z-]+\/)?track\/[A-Za-z0-9]+/.exec(link)?.[0] ?? null;

/** Any link to Spotify: none of them can be downloaded, so all of them lead to the lookup. */
export const spotifyLink = (link: string): string | null => /https?:\/\/(?:open\.spotify\.com|spotify\.link)\/\S+/.exec(link)?.[0] ?? null;

/** The song's name from Spotify's public link preview, or '' when it can't be read. */
export async function spotifyTrackTitle(link: string): Promise<string> {
  try {
    const res = await fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(link)}`);
    const title = res.ok ? ((await res.json()) as { title?: unknown }).title : null;
    return typeof title === 'string' ? title : '';
  } catch {
    return '';
  }
}

/** The first video in a YouTube search answer. */
export function firstVideoId(answer: string): string | null {
  return /"videoRenderer":\{"videoId":"([\w-]{11})"/.exec(answer)?.[1] ?? null;
}

type Fetch = (url: string, init: { method: string; headers: Record<string, string>; body: string }) => Promise<{ ok: boolean; text(): Promise<string> }>;

/** The watch link for a song's best match, or null. */
export async function findOnYouTube(track: Track, fetcher: Fetch = fetch): Promise<string | null> {
  try {
    const res = await fetcher('https://www.youtube.com/youtubei/v1/search?prettyPrint=false', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ context: { client: { clientName: 'WEB', clientVersion: '2.20250101.00.00', hl: 'en' } }, query: `${trackName(track)} audio` }),
    });
    const id = res.ok ? firstVideoId(await res.text()) : null;
    return id ? `https://www.youtube.com/watch?v=${id}` : null;
  } catch {
    return null;
  }
}
