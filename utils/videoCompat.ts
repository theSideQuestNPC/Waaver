import type { CodecSupport, PlaybackSupport } from 'maglev-engine';

/** What can be said about a video on this phone. Never "will play": only what the phone's decoders and the known metadata allow. */
export type CompatVerdict = 'compatible' | 'issue' | 'unsupported' | 'unknown';

export interface CompatResult {
  verdict: CompatVerdict;
  /** A short title for the verdict. */
  title: string;
  /** One plain sentence per finding, worst first. Empty for "compatible". */
  reasons: string[];
  /** Where the facts came from: the stream's own codec list, or only the file name. */
  basis: 'stream' | 'name' | 'none';
}

export interface VideoFacts {
  /** The stream's codec list, e.g. "avc1.640028,mp4a.40.2". Reliable: it comes from the stream itself. */
  codecs?: string | null;
  /** The container's file extension without the dot, e.g. "mkv". Known from the stream or the file name. */
  container?: string | null;
  height?: number | null;
  /** A file name, for hints only. A name is not metadata: results from it are marked as such. */
  name?: string | null;
}

type Family = 'avc' | 'hevc' | 'hevc10' | 'av1' | 'av1_10' | 'vp9' | 'dolbyVision';

const FAMILY_LABEL: Record<Family, string> = {
  avc: 'H.264',
  hevc: 'HEVC (H.265)',
  hevc10: 'HEVC 10-bit',
  av1: 'AV1',
  av1_10: 'AV1 10-bit',
  vp9: 'VP9',
  dolbyVision: 'Dolby Vision',
};

/** Video codec families found in an RFC 6381 codec list. Profile checks only where the string says it. */
export function videoFamilies(codecs: string | null | undefined): Family[] {
  if (!codecs) return [];
  const found: Family[] = [];
  for (const raw of codecs.split(',')) {
    const c = raw.trim().toLowerCase();
    if (c.startsWith('avc1') || c.startsWith('avc3')) found.push('avc');
    else if (c.startsWith('hvc1') || c.startsWith('hev1')) {
      // hvc1.<profile>.<compat>.<tier+level>: profile 2 is Main 10.
      found.push(c.split('.')[1] === '2' ? 'hevc10' : 'hevc');
    } else if (c.startsWith('av01')) {
      // av01.<profile>.<level+tier>.<bit depth>
      found.push(c.split('.')[3] === '10' ? 'av1_10' : 'av1');
    } else if (c.startsWith('vp09') || c === 'vp9' || c.startsWith('vp9')) found.push('vp9');
    else if (c.startsWith('dvh1') || c.startsWith('dvhe')) found.push('dolbyVision');
  }
  return found;
}

/** Audio codecs in the list that Android doesn't guarantee. `null` when none of them is named. */
function riskyAudio(codecs: string | null | undefined): string[] {
  if (!codecs) return [];
  const out: string[] = [];
  for (const raw of codecs.split(',')) {
    const c = raw.trim().toLowerCase();
    if (c.startsWith('ac-3') || c === 'ac3') out.push('Dolby Digital (AC-3)');
    else if (c.startsWith('ec-3') || c === 'eac3') out.push('Dolby Digital Plus (E-AC-3)');
    else if (c.startsWith('dts')) out.push('DTS');
    else if (c.startsWith('mlpa')) out.push('Dolby TrueHD');
  }
  return out;
}

const CONTAINER_OK = new Set(['mp4', 'm4v', 'webm', 'mkv', '3gp', 'ts', 'mov', 'm4a', 'mp3', 'ogg', 'opus', 'flac', 'wav', 'aac']);
const CONTAINER_RISKY = new Set(['avi', 'wmv', 'flv', 'mpg', 'mpeg', 'rmvb', 'vob', 'divx']);

/** Codecs a release name tends to announce. A hint only. */
function nameHints(name: string | null | undefined): Family[] {
  if (!name) return [];
  const n = name.toLowerCase();
  const out: Family[] = [];
  const ten = /10[\s._-]?bit|hi10|main10/.test(n);
  if (/\b(x265|h[\s._-]?265|hevc)\b/.test(n)) out.push(ten ? 'hevc10' : 'hevc');
  if (/\bav1\b/.test(n)) out.push(ten ? 'av1_10' : 'av1');
  if (/\b(dolby[\s._-]?vision|dovi)\b/.test(n)) out.push('dolbyVision');
  return out;
}

function level(support: PlaybackSupport | null, family: Family): CodecSupport {
  if (!support) return 'unknown';
  return support[family];
}

/**
 * Compares what is known about a video with what this phone can decode (`getPlaybackSupport`, from the phone's own codec list).
 * - `compatible`: every video codec named is decoded by this phone and nothing risky was found.
 * - `issue`: it should open but something may go wrong (software decoding, an audio track Android may not play, a risky container).
 * - `unsupported`: this phone has no decoder for the video codec.
 * - `unknown`: not enough was known, or the phone couldn't say. Never turned into a guess.
 */
export function checkPlayback(facts: VideoFacts, support: PlaybackSupport | null): CompatResult {
  const fromStream = videoFamilies(facts.codecs);
  const fromName = fromStream.length === 0 ? nameHints(facts.name) : [];
  const families = fromStream.length > 0 ? fromStream : fromName;
  const basis: CompatResult['basis'] = fromStream.length > 0 ? 'stream' : fromName.length > 0 ? 'name' : 'none';
  const container = (facts.container ?? '').toLowerCase().replace(/^\./, '') || null;

  const worst: { unsupported: string[]; issue: string[] } = { unsupported: [], issue: [] };

  for (const f of families) {
    const l = level(support, f);
    if (l === 'none') worst.unsupported.push(`This phone can't decode ${FAMILY_LABEL[f]}.`);
    else if (l === 'software') worst.issue.push(`${FAMILY_LABEL[f]} plays without hardware help on this phone, so it may stutter or drain the battery.`);
  }
  if (facts.height && facts.height >= 2160 && fromStream.length > 0) {
    const worstLevel = fromStream.map((f) => level(support, f));
    if (worstLevel.includes('software')) worst.issue.push('4K is heavy for software decoding.');
  }
  for (const a of riskyAudio(facts.codecs)) worst.issue.push(`${a} audio isn't played by every Android player, so the picture may have no sound.`);
  if (container && CONTAINER_RISKY.has(container)) worst.issue.push(`.${container} files often need a player that supports them. The default player may not open it.`);

  const suffix = basis === 'name' ? ' This comes from the file name, not from the file.' : '';
  if (worst.unsupported.length > 0) {
    return { verdict: 'unsupported', title: 'Unsupported', reasons: [...worst.unsupported, ...worst.issue].map((r, i) => (i === 0 ? r + suffix : r)), basis };
  }
  if (worst.issue.length > 0) {
    return { verdict: 'issue', title: 'Potential compatibility issue', reasons: worst.issue.map((r, i) => (i === 0 ? r + suffix : r)), basis };
  }

  const known = basis === 'stream' && families.every((f) => level(support, f) === 'hardware' || level(support, f) === 'software');
  const containerKnown = container != null && CONTAINER_OK.has(container);
  if (known && (containerKnown || container == null)) {
    return { verdict: 'compatible', title: 'Compatible', reasons: [], basis };
  }
  const why: string[] = [];
  if (basis === 'none') why.push("The file's video format isn't known yet, so Waaver can't tell if this phone can play it.");
  else if (basis === 'name') why.push(`The file name suggests ${families.map((f) => FAMILY_LABEL[f]).join(', ')}, and this phone can decode that, but the name isn't proof.`);
  else if (!support) why.push("This phone didn't report which formats it can decode.");
  else why.push("This phone couldn't say whether it decodes this format.");
  if (container && !containerKnown && !CONTAINER_RISKY.has(container)) why.push(`.${container} isn't a container Waaver knows.`);
  return { verdict: 'unknown', title: 'Unable to determine', reasons: why, basis };
}
