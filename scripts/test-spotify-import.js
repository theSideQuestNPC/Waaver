// Spotify list import: the three list formats and the search answer. No network.
const assert = require('assert');

(async () => {
  const S = await import('../utils/spotifyImport.ts');
  const one = [{ artist: 'Mulatu Astatke', title: 'Yekermo Sew' }];
  assert.deepStrictEqual(S.parseTrackList(JSON.stringify({ tracks: [{ artist: 'Mulatu Astatke', track: 'Yekermo Sew' }] })), one);
  assert.deepStrictEqual(S.parseTrackList(JSON.stringify({ playlists: [{ items: [{ track: { artistName: 'Mulatu Astatke', trackName: 'Yekermo Sew' } }, { track: null }] }] })), one);
  assert.deepStrictEqual(S.parseTrackList('Track URI,Track Name,Artist Name(s)\nx,"Say ""Yes"", Now",A\n'), [{ artist: 'A', title: 'Say "Yes", Now' }]);
  assert.deepStrictEqual(S.parseTrackList('Mulatu Astatke - Yekermo Sew\nmulatu astatke - yekermo sew\n\n'), one);
  assert.deepStrictEqual(S.parseTrackList('{broken'), []);
  assert.strictEqual(S.firstVideoId('..."videoRenderer":{"videoId":"abcdefghijk","x":1}'), 'abcdefghijk');
  assert.strictEqual(await S.findOnYouTube(one[0], async () => ({ ok: true, text: async () => '"videoRenderer":{"videoId":"abcdefghijk"' })), 'https://www.youtube.com/watch?v=abcdefghijk');
  assert.strictEqual(await S.findOnYouTube(one[0], async () => { throw new Error('offline'); }), null);
  if (S.spotifyTrackLink('look https://open.spotify.com/intl-de/track/4uLU6hMCjMI75M1A2tKUQC?si=x') !== 'https://open.spotify.com/intl-de/track/4uLU6hMCjMI75M1A2tKUQC' || S.spotifyTrackLink('https://open.spotify.com.evil.test/track/a') !== null) {
    console.error('spotify link: FAILED');
    process.exit(1);
  }
  console.log('spotify import: all checks passed');
})().catch((e) => { console.error(e.message); process.exit(1); });
