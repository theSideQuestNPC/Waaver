[← Waaver](../README.md)

# Privacy and limits

## Privacy and security

This section describes what the source code does; it is not a legal promise.

- **Stored on the device:** your settings, download records, search and browser history, bookmarks, Stats counts and feed state are stored locally (the app's local database and key-value store). A backup file exists only if you export one.
- **No analytics or crash-reporting SDKs** were found in the source when this was written (a search for common ones found none). The About screen can produce a bug report with logs that you choose to share yourself.
- **Network connections Waaver makes:** to the sites you download from; to torrent trackers and peers; to the search sources you enable; to feed URLs you add; to subtitle providers you enable; to the filter list and update sources in `lists/sources.json`; to GitHub for the app update check; and to the AI provider you configure for the Assistant, if you turn it on. Video extraction is done on the phone by yt-dlp.
- **Secrets:** keys and sign-ins you enter are kept in Android's secure storage (`expo-secure-store`) and are never included in a backup.
- **Updates** are checked against a signing certificate before install.
- A torrent shares data with other peers. Use a VPN rule if you need one.
- Brand logos on cards are used only to show where a link came from.

## Known limitations

- Scheduled starts need the app open. A native Android alarm is not built.
- Expo Go runs a stand-in engine; real downloads, video sites and the browser's full features need a native build.
- Tablet layouts exist (a side rail), but the tablet redesign is unfinished.
- The Assistant is experimental.
- Maglev's internal names (`maglev-engine`, `com.maglev`) remain in native code on purpose.
- Features were verified by type checks and the repository's scripts. Visual and on-device behaviour has been checked by the owner in Expo Go, not for every screen on every device.
