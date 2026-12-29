// The no-key OpenSubtitles source: the title picks its IMDb id and only the feed's own files come through.
(async () => {
  const P = await import('../utils/subtitles/providers/stremio.ts');
  const metas = JSON.stringify({ metas: [{ id: 'tt1', name: 'Sintel Returns', releaseInfo: '2010' }, { id: 'tt2', name: 'Sintel', releaseInfo: '2010' }] });
  const list = JSON.stringify({ subtitles: [{ id: '1', lang: 'eng', url: 'https://subs5.strem.io/x', subtitleFileName: 'a.srt' }, { id: '2', lang: 'eng', url: 'https://elsewhere.example/x' }, { id: '3', lang: 'fre', url: 'https://subs5.strem.io/y' }] });
  const rows = P.parseList(list, ['en']);
  if (P.pickId(metas, 'sintel', 2010) !== 'tt2' || P.pickId(metas, 'sintel', 1999) !== null || rows.length !== 1 || rows[0].language !== 'en') {
    console.error('stremio subtitles: FAILED', rows);
    process.exit(1);
  }
  console.log('stremio subtitles: all passed');
})();
