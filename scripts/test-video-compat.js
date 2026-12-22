#!/usr/bin/env node
// Video compatibility: stream codec lists against what the phone says it decodes. Pure functions.
process.removeAllListeners('warning');
let failed = 0;
function check(name, cond, extra) {
  if (cond) console.log(`  ok   ${name}`);
  else { failed++; console.error(`  FAIL ${name}${extra ? ` (${extra})` : ''}`); }
}
async function main() {
  const { checkPlayback, videoFamilies } = await import('../utils/videoCompat.ts');
  const phone = { avc: 'hardware', hevc: 'hardware', hevc10: 'software', av1: 'none', av1_10: 'none', vp9: 'hardware', dolbyVision: 'none', hdr10: true, hdr10plus: false, hlg: true };
  check('families: avc', videoFamilies('avc1.640028,mp4a.40.2').join() === 'avc');
  check('families: hevc main vs main10', videoFamilies('hvc1.1.6.L93.B0').join() === 'hevc' && videoFamilies('hvc1.2.4.L120.B0').join() === 'hevc10');
  check('families: av1 8 and 10 bit', videoFamilies('av01.0.08M.08').join() === 'av1' && videoFamilies('av01.0.08M.10').join() === 'av1_10');
  check('families: nothing named', videoFamilies(null).length === 0 && videoFamilies('mp4a.40.2').length === 0);

  let r = checkPlayback({ codecs: 'avc1.640028,mp4a.40.2', container: 'mp4', height: 1080 }, phone);
  check('H.264 + AAC in mp4: compatible', r.verdict === 'compatible' && r.reasons.length === 0 && r.basis === 'stream', JSON.stringify(r));
  r = checkPlayback({ codecs: 'av01.0.08M.08,mp4a.40.2', container: 'mp4' }, phone);
  check('AV1 with no decoder: unsupported, with the reason', r.verdict === 'unsupported' && /AV1/.test(r.reasons[0]), JSON.stringify(r));
  r = checkPlayback({ codecs: 'hvc1.2.4.L120.B0,mp4a.40.2', container: 'mp4', height: 2160 }, phone);
  check('software HEVC 10-bit at 4K: an issue, not a refusal', r.verdict === 'issue' && r.reasons.length === 2, JSON.stringify(r));
  r = checkPlayback({ codecs: 'avc1.640028,ec-3', container: 'mp4' }, phone);
  check('E-AC-3 audio: an issue that names the audio', r.verdict === 'issue' && /Plus/.test(r.reasons[0]), JSON.stringify(r));
  r = checkPlayback({ codecs: 'avc1.640028,mp4a.40.2', container: 'avi' }, phone);
  check('risky container: an issue', r.verdict === 'issue' && /\.avi/.test(r.reasons[0]));
  r = checkPlayback({ codecs: 'avc1.640028,mp4a.40.2', container: 'mp4' }, null);
  check('phone gave no codec list: unable to determine, never compatible', r.verdict === 'unknown', JSON.stringify(r));
  r = checkPlayback({ container: 'mkv' }, phone);
  check('no codec facts: unable to determine', r.verdict === 'unknown' && r.basis === 'none');
  r = checkPlayback({ name: 'Movie.2160p.x265.10bit.mkv', container: 'mkv' }, phone);
  check('a name hint of software HEVC 10-bit: an issue, said to come from the name', r.verdict === 'issue' && r.basis === 'name' && /file name/.test(r.reasons[0]), JSON.stringify(r));
  r = checkPlayback({ name: 'Movie.AV1.mkv', container: 'mkv' }, phone);
  check('a name hint of AV1 on a phone without it: unsupported, from the name', r.verdict === 'unsupported' && r.basis === 'name');
  r = checkPlayback({ name: 'Movie.1080p.x265.mkv', container: 'mkv' }, phone);
  check('a name alone never says compatible', r.verdict === 'unknown' && r.basis === 'name', JSON.stringify(r));
  if (failed) { console.error(`\n${failed} failed`); process.exit(1); }
  console.log('\nvideo-compat: all passed');
}
main();
