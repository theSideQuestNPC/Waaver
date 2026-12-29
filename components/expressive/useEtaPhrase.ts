import { useEffect, useRef, useState } from 'react';
import { etaLabelSecs, etaPhrase, etaSecs, formatEta, smoothRate } from '../../utils/rates';

/**
 * The time-left sentence for one transfer, from its real remaining bytes and the speed it reports. The speed is averaged
 * over a few seconds so a spike doesn't swing the answer, the words only change when the time moves by 10%, and a
 * transfer that should be running but gets no bytes for 30 seconds says it is waiting instead of guessing.
 */
export function useEtaPhrase(remainingBytes: number | null, bps: number, running: boolean, finishWord?: (at: string) => string): string | null {
  const smooth = useRef<number | null>(null);
  const lastAt = useRef(Date.now());
  const lastByte = useRef(Date.now());
  const prevLabel = useRef<string | null>(null);
  const [, tick] = useState(0);
  useEffect(() => {
    if (!running) {
      smooth.current = null;
      return undefined;
    }
    const id = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, [running]);
  const now = Date.now();
  if (running) {
    smooth.current = smoothRate(smooth.current, bps, now - lastAt.current);
    if (bps > 0) lastByte.current = now;
  } else {
    lastByte.current = now;
  }
  lastAt.current = now;
  const secs = remainingBytes != null ? etaSecs(remainingBytes, smooth.current ?? 0) : -1;
  const label = formatEta(secs, prevLabel.current);
  prevLabel.current = Number.isFinite(etaLabelSecs(label)) ? label : null;
  const phrase = etaPhrase({
    remainingBytes,
    smoothedBps: smooth.current ?? 0,
    running,
    idleSecs: running ? (now - lastByte.current) / 1000 : null,
    prevLabel: prevLabel.current,
  });
  // The clock time, from the same steady estimate as the words. None past a day, or with no estimate.
  const left = prevLabel.current ? etaLabelSecs(prevLabel.current) : NaN;
  if (!finishWord || !phrase || !running || !(left > 0 && left < 86400)) return phrase;
  return `${phrase} · ${finishWord(new Date(now + left * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))}`;
}
