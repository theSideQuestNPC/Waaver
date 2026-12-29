/** The medals as they stand now, from the stats tables. Newly earned ones get their date written down (not in dev mode). */
import { useEffect, useMemo, useState } from 'react';
import { getStatsStore } from '../../utils/stats';
import { allRange, type Slice } from '../../utils/stats/slice';
import { dayKey, dayNumber } from '../../utils/stats/time';
import { devFlag, isDevMode } from '../../utils/stats/devMode';
import { MEDALS, medalStates, metricsOf, rankOf } from '../../utils/stats/medals';
import { stampMedals, useStamps } from '../../utils/prefs/profile';

const EMPTY = { dailyAll: [], rows: [], best: {} };
/** Dev mode (1221) holds every medal, so each reward can be tried. */
const ALL_STAMPS: Record<string, number> = Object.fromEntries(MEDALS.map((x) => [x.id, 0]));

export function useMedals() {
  const [read, setRead] = useState<{ slice: Pick<Slice, 'dailyAll' | 'rows' | 'best'>; dev: boolean } | null>(null);
  const stamps = useStamps();
  useEffect(() => {
    let alive = true;
    let unsub: (() => void) | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    getStatsStore()
      .then((store) => {
        const load = () =>
          store
            .slice(allRange(dayNumber(dayKey(Date.now()))))
            .then((slice) => alive && setRead({ slice, dev: devFlag('medals') }))
            .catch(() => {});
        void load();
        unsub = store.subscribe(() => {
          if (timer) return;
          timer = setTimeout(() => {
            timer = undefined;
            void load();
          }, 2000);
        });
      })
      .catch(() => {});
    return () => {
      alive = false;
      unsub?.();
      if (timer) clearTimeout(timer);
    };
  }, []);
  const metrics = useMemo(() => metricsOf(read?.slice ?? EMPTY), [read]);
  // Dev mode never reads or writes the real dates.
  const states = useMemo(() => medalStates(metrics, read?.dev ? ALL_STAMPS : stamps), [metrics, stamps, read]);
  useEffect(() => {
    if (read && !read.dev && !isDevMode()) stampMedals(states.filter((s) => s.earned).map((s) => s.id), Math.floor(Date.now() / 1000));
  }, [read, states]);
  const rank = useMemo(() => rankOf(states), [states]);
  return { states, metrics, rank };
}
