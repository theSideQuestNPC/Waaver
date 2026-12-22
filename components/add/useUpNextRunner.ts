import { useEffect } from 'react';
import { AppState } from 'react-native';
import { maglevEngine } from 'maglev-engine';
import { runDueUpNext } from '../../utils/upNextRunner';

/** Starts scheduled downloads whose time has come: every 15 seconds while the app is open, and at once when it comes back to the front. */
export function useUpNextRunner(): void {
  useEffect(() => {
    const run = () => void runDueUpNext(Date.now(), maglevEngine as never).catch(() => {});
    run();
    const id = setInterval(run, 15_000);
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') run(); });
    return () => { clearInterval(id); sub.remove(); };
  }, []);
}
