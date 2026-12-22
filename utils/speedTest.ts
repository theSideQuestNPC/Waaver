/**
 * A real network test, run only when the person taps Run: round-trip time and jitter against Cloudflare's public
 * speed endpoints, then one download and one upload. Nothing is sent but test bytes, and nothing runs on its own.
 */
import { useSyncExternalStore } from 'react';

export const SPEED_TEST_HOST = 'speed.cloudflare.com';
const PING_URL = `https://${SPEED_TEST_HOST}/cdn-cgi/trace`;
const DOWN_BYTES = 10_000_000;
const UP_BYTES = 2_000_000;
const PING_ROUNDS = 6;
const STEP_TIMEOUT_MS = 20_000;

/** Roughly what one run moves, for the line under the button. */
export const SPEED_TEST_USES = '12 MB';

export interface SpeedTestResult {
  pingMs: number;
  jitterMs: number;
  /** Bytes per second; formatSpeed turns it into the person's chosen unit. */
  downBps: number;
  upBps: number;
  at: number;
}

export type SpeedTestPhase = 'idle' | 'ping' | 'down' | 'up' | 'done' | 'failed';

export interface SpeedTestState {
  phase: SpeedTestPhase;
  result: SpeedTestResult | null;
  /** The part measured so far, shown live while the rest runs. */
  live: Partial<SpeedTestResult>;
}

/** Median round trip and mean change between neighbouring samples (jitter), both in ms. Pure, so it can be tested. */
export function summarisePings(samples: number[]): { pingMs: number; jitterMs: number } {
  const s = samples.filter((x) => Number.isFinite(x) && x >= 0);
  if (s.length === 0) return { pingMs: 0, jitterMs: 0 };
  const sorted = [...s].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  let diff = 0;
  for (let i = 1; i < s.length; i++) diff += Math.abs(s[i] - s[i - 1]);
  return { pingMs: Math.round(median), jitterMs: s.length > 1 ? Math.round(diff / (s.length - 1)) : 0 };
}

export function bytesPerSecond(bytes: number, ms: number): number {
  return ms > 0 && bytes > 0 ? Math.round((bytes / ms) * 1000) : 0;
}

let state: SpeedTestState = { phase: 'idle', result: null, live: {} };
const listeners = new Set<() => void>();
let running = false;
let controller: AbortController | null = null;

function set(next: Partial<SpeedTestState>): void {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

export function getSpeedTest(): SpeedTestState {
  return state;
}

export function useSpeedTest(): SpeedTestState {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    getSpeedTest,
    getSpeedTest,
  );
}

const now = () => (typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : Date.now());

async function timed(url: string, init: RequestInit): Promise<{ ms: number; res: Response }> {
  const t0 = now();
  const res = await fetch(url, { ...init, cache: 'no-store', signal: controller?.signal });
  return { ms: now() - t0, res };
}

export function cancelSpeedTest(): void {
  controller?.abort();
}

/** Runs the whole test. Never throws: a failure leaves phase "failed" and keeps the last good result. */
export async function runSpeedTest(): Promise<void> {
  if (running) return;
  running = true;
  controller = new AbortController();
  const timer = setTimeout(() => controller?.abort(), STEP_TIMEOUT_MS * 3);
  const live: Partial<SpeedTestResult> = {};
  try {
    set({ phase: 'ping', live: {} });
    const pings: number[] = [];
    for (let i = 0; i < PING_ROUNDS; i++) {
      const { ms, res } = await timed(`${PING_URL}?r=${i}`, { method: 'GET' });
      await res.text();
      if (i > 0) pings.push(ms); // the first one pays for the connection set-up
      const sum = summarisePings(pings);
      live.pingMs = sum.pingMs;
      live.jitterMs = sum.jitterMs;
      set({ live: { ...live } });
    }

    set({ phase: 'down' });
    // Timed to the end of the body, not just to the headers.
    const d0 = now();
    const down = await fetch(`https://${SPEED_TEST_HOST}/__down?bytes=${DOWN_BYTES}`, { cache: 'no-store', signal: controller.signal });
    const body = await down.arrayBuffer();
    live.downBps = bytesPerSecond(body.byteLength, now() - d0);
    set({ live: { ...live } });

    set({ phase: 'up' });
    const payload = 'x'.repeat(UP_BYTES);
    const t0 = now();
    const up = await fetch(`https://${SPEED_TEST_HOST}/__up`, { method: 'POST', body: payload, cache: 'no-store', signal: controller.signal });
    await up.text();
    live.upBps = bytesPerSecond(UP_BYTES, now() - t0);

    const result: SpeedTestResult = {
      pingMs: live.pingMs ?? 0,
      jitterMs: live.jitterMs ?? 0,
      downBps: live.downBps ?? 0,
      upBps: live.upBps ?? 0,
      at: Date.now(),
    };
    set({ phase: 'done', result, live: {} });
  } catch {
    set({ phase: 'failed', live: {} });
  } finally {
    clearTimeout(timer);
    controller = null;
    running = false;
  }
}
