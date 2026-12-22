/** What a scanned QR code holds, for the Add menu's scanner. Only web links and magnet links are accepted. */
export type QrResult =
  | { kind: 'magnet'; link: string }
  | { kind: 'web'; link: string; host: string }
  | { kind: 'unsupported' };

const MAGNET = /^magnet:\?(?:[^#\s]*&)?xt=urn:(?:btih|btmh):[^#\s]+$/i;

/** Checks the scanned text. A QR code can hold anything, so nothing here opens or starts anything. */
export function classifyQr(raw: string | null | undefined): QrResult {
  const text = (raw ?? '').trim();
  if (!text || text.length > 4096) return { kind: 'unsupported' };
  if (MAGNET.test(text)) return { kind: 'magnet', link: text };
  if (/^https?:\/\//i.test(text) && !/\s/.test(text)) {
    try {
      const u = new URL(text);
      if (u.hostname) return { kind: 'web', link: text, host: u.hostname.replace(/^www\./, '') };
    } catch {
      // Falls through to unsupported.
    }
  }
  return { kind: 'unsupported' };
}
