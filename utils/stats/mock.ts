/**
 * Made-up stats for dev mode (devMode.ts): a few months of pretend downloads, fed through the real slice reader so every
 * card computes its numbers the usual way.
 */
import type { StatsDb } from './schema.ts';
import { loadSlice, type Slice, type SliceRange } from './slice.ts';
import { dayKey } from './time.ts';
import type { DayRow, RecRow } from './rows.ts';

const MB = 1024 * 1024;
const DAYS = 150;
const HOSTS = ['example.org', 'archive.org', 'blender.org', 'youtube.com', 'tiktok.com'];
const KINDS = [['video', 'mp4', '1080p'], ['video', 'mkv', '2160p'], ['audio', 'mp3', 'mp3'], ['photo', 'jpg', 'jpeg'], ['app', 'apk', null]] as const;

function make(now: number) {
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(Math.random() * xs.length)];
  const rows: RecRow[] = [];
  const days: DayRow[] = [];
  for (let i = DAYS - 1; i >= 0; i--) {
    const at = now - i * 86_400_000;
    const day: DayRow = { day: dayKey(at), downloaded: 0, uploaded: 0, mobile: 0, wifi: 0, finished: 0, failed: 0, cancelled: 0, active_secs: 0, torrent_downloaded: 0, blocked: 20 + Math.floor(Math.random() * 40), blocked_trackers: Math.floor(Math.random() * 20), cookies_hidden: Math.floor(Math.random() * 6) };
    const count = i < 7 ? 1 + Math.floor(Math.random() * 4) : Math.floor(Math.random() * 4);
    for (let k = 0; k < count; k++) {
      const kind = pick(['torrent', 'link', 'stream'] as const);
      const [media, ext, format] = pick(KINDS);
      const size = Math.round((5 + Math.random() ** 2 * 3000) * MB);
      const secs = Math.max(4, Math.round(size / ((1 + Math.random() * 18) * MB)));
      const finished = Math.floor(at / 1000) - Math.floor(Math.random() * 3600);
      const uploaded = kind === 'torrent' ? Math.round(size * Math.random()) : 0;
      const mobile = Math.random() < 0.15 ? size : 0;
      rows.push({ id: `dev-${i}-${k}`, kind, name: `Sample ${media} ${i}-${k}.${ext}`, size, category: null, source: pick(['link', 'share', 'feed']), active_secs: secs, session_bytes: size, uploaded, bytes_wifi: size - mobile, bytes_mobile: mobile, added_at: finished - secs - Math.floor(Math.random() * 600), finished_at: finished, retries: 0, via: kind, host: kind === 'torrent' ? '' : pick(HOSTS), media, format, duration_secs: media === 'video' ? 60 + Math.floor(Math.random() * 7000) : null, batch: null, boost_mobile_bytes: 0, no_site: 0 });
      day.downloaded += size;
      day.uploaded += uploaded;
      day.mobile += mobile;
      day.wifi += size - mobile;
      day.finished += 1;
      day.active_secs! += secs;
      if (kind === 'torrent') day.torrent_downloaded! += size;
    }
    if (Math.random() < 0.08) day.failed = 1;
    days.push(day);
  }
  const milestones = ['first', 'dl100', 'gb100'].map((key, i) => ({ key, at: Math.floor(now / 1000) - (90 - i * 30) * 86_400, seen: 1 }));
  return { rows, days, milestones };
}

/** One set for the whole run, so the numbers hold still while the person looks around. */
let data: ReturnType<typeof make> | null = null;

export function mockSlice(range: SliceRange, tz?: number): Promise<Slice> {
  const d = (data ??= make(Date.now()));
  const db = {
    all: async (sql: string, args: number[] = []) => {
      if (/FROM stats_daily/.test(sql)) return d.days;
      if (/FROM stats WHERE/.test(sql)) return d.rows.filter((r) => r.finished_at >= args[0] && r.finished_at < args[1]).sort((a, b) => a.finished_at - b.finished_at);
      if (/FROM stats_milestones/.test(sql)) return d.milestones;
      return [];
    },
  } as unknown as StatsDb;
  return loadSlice(db, range, tz);
}
