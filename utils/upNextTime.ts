const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const two = (n: number) => String(n).padStart(2, '0');
const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

/** "Today 23:00", "Tomorrow 07:30", "Sat 21 Dec, 19:00": local time, 24-hour, from an absolute time. */
export function formatWhen(ts: number, now: number = Date.now()): string {
  const d = new Date(ts);
  const n = new Date(now);
  const t = `${two(d.getHours())}:${two(d.getMinutes())}`;
  if (sameDay(d, n)) return `Today ${t}`;
  const tomorrow = new Date(n);
  tomorrow.setDate(n.getDate() + 1);
  if (sameDay(d, tomorrow)) return `Tomorrow ${t}`;
  return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}, ${t}`;
}

/** "in 25 minutes", "in 3 hours", "in 2 days": how long until a time. "now" once it has passed. */
export function untilWhen(ts: number, now: number = Date.now()): string {
  const s = Math.round((ts - now) / 1000);
  if (s <= 30) return 'now';
  const m = Math.round(s / 60);
  if (m < 60) return `in ${m} ${m === 1 ? 'minute' : 'minutes'}`;
  const h = Math.round(m / 60);
  if (h < 48) return `in ${h} ${h === 1 ? 'hour' : 'hours'}`;
  const days = Math.round(h / 24);
  return `in ${days} days`;
}

/** Local time `hour:minute` on the day of `base`, moved by `dayShift` days. Built from calendar fields so a clock change doesn't skew it. */
export function atLocal(base: number, dayShift: number, hour: number, minute: number): number {
  const d = new Date(base);
  d.setDate(d.getDate() + dayShift);
  d.setHours(hour, minute, 0, 0);
  return d.getTime();
}

/** A few starting points: an hour from now (to the next 5 minutes), tonight at 23:00, tomorrow at 07:00. Past ones are left out. */
export function quickTimes(now: number = Date.now()): { label: string; at: number }[] {
  const inHour = Math.ceil((now + 3600_000) / 300_000) * 300_000;
  const out = [{ label: 'In 1 hour', at: inHour }];
  const tonight = atLocal(now, 0, 23, 0);
  if (tonight > now + 600_000) out.push({ label: 'Tonight 23:00', at: tonight });
  out.push({ label: 'Tomorrow 07:00', at: atLocal(now, 1, 7, 0) });
  return out;
}

/** Moves a time by whole minutes, never earlier than a minute from `now`. */
export function nudge(ts: number, minutes: number, now: number = Date.now()): number {
  return Math.max(now + 60_000, ts + minutes * 60_000);
}
