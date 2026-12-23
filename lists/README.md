# Source lists

`sources.json` is the file Maglev checks once a day for search source addresses, on/off switches and warnings, the default trackers and the default ad block list addresses. The format is in `docs/NATIVE_CONTRACT.md` section 31.1.

## Editing

1. Change `sources.json` in a pull request. A provider id that Maglev doesn't know is ignored, and so is a field that fails its check.
2. Raise `serial` (UTC `yyyymmddNN`, for example `2026111402`). An app only applies a file whose serial is higher than the one it already has, so a lower serial never takes effect.
3. Set `generatedAt` to the time of the change.

## Publishing

The app reads the list from `SOURCES_URL` in `utils/lists/check.ts`. Whoever hosts that URL signs `sources.json` with the private key that matches `ListKeys.kt` and serves the file with its `sources.json.sig`. An app drops a file whose signature doesn't verify.
