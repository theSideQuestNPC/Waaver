import { useEffect, useRef, useState } from 'react';
import type { SpeedPoint } from '../../utils/speedBars';

const WINDOW_MS = 60_000;

/**
 * The last minute of one transfer's real speed, one reading a second while the screen is open. Nothing is recorded
 * before the screen opened, so the bars start empty and fill from the right, as the speed is measured.
 */
export function useSpeedHistory(bps: number, running: boolean): SpeedPoint[] {
  const latest = useRef(bps);
  latest.current = bps;
  const [points, setPoints] = useState<SpeedPoint[]>([]);
  useEffect(() => {
    if (!running) return undefined;
    const tick = () => {
      const at = Date.now();
      setPoints((prev) => [...prev.filter((p) => at - p.at <= WINDOW_MS), { at, value: latest.current }]);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [running]);
  return points;
}
