/** "This is big and you are on mobile data": one question, asked by the add screens before they start. */
import { mobileAsk } from './prefs/extras';

export const BIG_MOBILE_BYTES = 200 * 1024 * 1024;

export interface MobileQuestion {
  bytes: number;
  answer: (start: boolean) => void;
}

const listeners = new Set<() => void>();
let open: MobileQuestion | null = null;
const tell = () => listeners.forEach((l) => l());

export const subscribeMobileAsk = (cb: () => void) => {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
};
export const mobileQuestion = () => open;

/** True to go ahead. Only asks on mobile data, with Wi-Fi only off, for a known size of 200 MB or more. */
export function askMobile(onMetered: boolean, wifiOnly: boolean, bytes: number | null | undefined): Promise<boolean> {
  if (!onMetered || wifiOnly || !mobileAsk.get() || bytes == null || !(bytes >= BIG_MOBILE_BYTES)) return Promise.resolve(true);
  return new Promise((resolve) => {
    open?.answer(false);
    open = {
      bytes,
      answer: (start) => {
        open = null;
        tell();
        resolve(start);
      },
    };
    tell();
  });
}
