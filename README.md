<p align="center">
  <picture><img src=".github/readme/hero.svg" alt="Waaver: download almost any link" width="100%"></picture>
</p>

<p align="center">
  <picture><img src=".github/readme/chips.svg" alt="Material 3 Expressive, Android, no ads, no trackers, open source" width="100%"></picture>
</p>

<p align="center">
  <a href="#installation"><img src=".github/readme/btn-build.svg" alt="Build it" height="48"></a>
  <a href="#features"><img src=".github/readme/btn-features.svg" alt="All features" height="48"></a>
  <a href="https://github.com/theSideQuestNPC/Waaver/issues"><img src=".github/readme/btn-bug.svg" alt="Report a bug" height="48"></a>
  <a href="https://github.com/Kaos599/Maglev"><img src=".github/readme/btn-maglev.svg" alt="Built on Maglev" height="48"></a>
</p>

<p align="center">
  <picture><img src=".github/readme/badges.svg" alt="Version 0.9.0, Android 8.0 or later, GPL-3.0, 7 sound packs, 9 palettes" width="100%"></picture>
</p>

<p align="center">
  <picture><img src=".github/readme/about.svg" alt="Waaver is an open-source Android app that downloads almost any link: video pages, files, magnet links and torrents. It is a fork of Maglev by Kaos599, released under GPL-3.0." width="100%"></picture>
</p>

<p align="center">
  <a href="#known-limitations"><img src=".github/readme/status.svg" alt="Version 0.9.0. No release APK yet. Checked in Expo Go only. Read the known limitations." width="100%"></a>
</p>

<a id="a-quick-look"></a>
<p align="center">
  <picture><img src=".github/readme/h-screens.svg" alt="A quick look" width="100%"></picture>
</p>

<p align="center">
  <picture><img src=".github/readme/phone-waves.svg" alt="Waves screen" width="200"></picture>
  <picture><img src=".github/readme/phone-download.svg" alt="Download screen" width="200"></picture>
  <picture><img src=".github/readme/phone-appearance.svg" alt="Appearance screen" width="200"></picture>
  <picture><img src=".github/readme/phone-settings.svg" alt="Settings screen" width="200"></picture>
</p>

<p align="center">
  <picture><img src=".github/readme/voyage.svg" alt="Pull down to refresh: a ship races across the water to an anchor" width="100%"></picture>
</p>

<a id="what-waaver-does"></a><a id="features"></a>
<p align="center">
  <picture><img src=".github/readme/h-features.svg" alt="What it does" width="100%"></picture>
</p>

<p align="center">
  <picture><img src=".github/readme/card-waves.svg" alt="Waves" width="400"></picture>
  <picture><img src=".github/readme/card-torrents.svg" alt="Torrents" width="400"></picture>
  <picture><img src=".github/readme/card-video.svg" alt="Video sites" width="400"></picture>
  <picture><img src=".github/readme/card-browser.svg" alt="Browser" width="400"></picture>
  <picture><img src=".github/readme/card-search.svg" alt="Search" width="400"></picture>
  <picture><img src=".github/readme/card-feeds.svg" alt="Feeds and Radar" width="400"></picture>
  <picture><img src=".github/readme/card-rules.svg" alt="Rules" width="400"></picture>
  <picture><img src=".github/readme/card-looks.svg" alt="Looks" width="400"></picture>
  <picture><img src=".github/readme/card-sounds.svg" alt="Sounds and haptics" width="400"></picture>
  <picture><img src=".github/readme/card-private.svg" alt="Yours and private" width="400"></picture>
</p>

<details>
<summary><picture><img src=".github/readme/row-what-waaver-does-in-short.svg" alt="What Waaver does, in short" width="94%" align="middle"></picture></summary>
<br>

- Downloads **files, videos and torrents** from one place and shows each as a wave card with live progress, speed and an estimated time left.
- Saves videos and audio from many video sites with **yt-dlp**, and streams (HLS and DASH) it finds in its own **browser**.
- Runs torrents with the **librqbit** engine: pick files, set priorities, watch peers and trackers, and play a file while it downloads.
- Obeys **rules**: Wi-Fi only, VPN only, battery and charging limits, time schedules, speed limits, queue size.
- Keeps working in the background through an Android foreground service.

Supported platform: **Android**. The build plugins in this repository set the minimum Android version (`plugins/lovable-android-min-sdk.js` raises it to Android 8.0, API 26; Maglev's own scripts speak of Android 7.0). Check the built APK's manifest for the exact value. iOS is not a target of this project.

</details>

<details>
<summary><picture><img src=".github/readme/row-every-feature-in-tables.svg" alt="Every feature, in tables" width="94%" align="middle"></picture></summary>
<br>

The tables below cover the main features, both the ones from Maglev and the ones Waaver added.

Where to find each feature is given as the tab or Settings page. Tabs by default are **Waves**, **Search**, **Browser** and **Settings**, plus **Assistant** (when switched on). **Feeds** is available but hidden by default (Settings, Appearance, tabs).

### Downloads and waves

| Feature | What it does | Where |
|---|---|---|
| Waves list | Every download as a card: name, progress wave, speed, time left. Filter (All, Downloading, Seeding, Paused, Done, Errors), sort, search by name, select several, pause all, clear finished, undo a removal. | Waves tab |
| Add a link | Paste or type a link; Waaver checks it, shows the name, size and where it saves, and adds it. Recognises Google Drive, MediaFire and OneDrive share links. | Add button, "Paste link" or "Type a link" |
| Add several links | Paste many links at once. | Add button, "Add multiple links" |
| Copied-link prompt | Offers to add a link you just copied. | Waves tab |
| Share into Waaver | In any app, Share, choose Waaver. A magnet, `.torrent`, file link or web page is added or opens a card. The default is to download right away when the link is a video and notifications are on. | Android share sheet; Settings, Adding and finishing |
| Ticket actions | Pull the ticket's left stub to paste a link, the right one to pause or resume all, or tap them. A ship on the ticket sails as far as your downloads have got. | Waves tab |
| Swipe actions | Swipe a card right to pause or resume, left to remove it from the list (files are kept). What each side does can be changed. | Waves tab; Settings, Appearance |
| Hold a card | Opens a menu (open, share, details, remove). | Waves tab |
| Estimated time left | Shown on active cards and on the detail screen, from the bytes left and the download speed, with "Calculating", "Almost complete" and a paused or stalled state. | Cards and detail |
| Up next | Queue downloads without starting them, move them up and down, start one by hand, or schedule a start. Scheduled starts run only while Waaver is open. | Add screens ("Add to queue", "Schedule"); Settings, Adding and finishing, Up next |
| Queue profiles, download presets, filename templates, site rules | Save named queue setups, reusable download settings, rules for how files are named, and per-website settings. | Settings, Adding and finishing |
| Quick actions, clipboard history, link inspector | Shortcuts, a history of copied text and links, and a tool that inspects a URL before acting on it. | Settings, Adding and finishing |
| Export downloads | Save your download records as JSON or CSV. | Settings, Adding and finishing |
| Resume after restart, close when done | Continue after the phone restarts or Waaver updates; exit Waaver after the last download. | Settings, Adding and finishing |
| Free space check | Warns when a download will not fit and offers ways to free space. | When adding; the "Free space" screen |

### Torrents

| Feature | What it does | Where |
|---|---|---|
| Add a torrent | From a magnet link or `.torrent` file. Shows the files before you start and lets you choose which to download, by folder. | Add button, "Open a .torrent file" or paste a magnet |
| Torrent details | Four tabs: Files, Peers, Trackers, Pieces. Open, share, move or remove files. | Tap a torrent card |
| File priority | Set High, Normal, Low or Skip for each file, with multi-select, Select all and Clear. These change what the engine downloads. | Torrent detail, Files |
| Tracker manager | See trackers and their status as the engine reports it, add, remove and refresh trackers, with URL checks. | Torrent detail, Trackers |
| Play while downloading | Open or stream a file before the torrent finishes. | Torrent detail |
| Continue from existing files | Use files already in the folder instead of downloading again. | Torrent and download detail |
| Seed limits and "Stop when done" | Limit sharing, or stop sharing a finished torrent. | Settings, Speed and sharing; torrent menu |
| Speed limits and queue | Cap download and upload speed and set how many run at once. | Settings, Speed and sharing |
| Debrid accounts | Use a debrid service account for links. | Settings, Debrid services |

### Browser and video

| Feature | What it does | Where |
|---|---|---|
| Browser | Tabs, tab groups, private browsing, find in page, https first, bookmarks (import and export) and history. | Browser tab |
| Found files | The browser lists files and streams it finds on a page, and hands one or several to downloads. | Browser tab |
| Ad blocking | Blocks ads, trackers and pop-ups with filter lists that update themselves; per-site rules and a log of blocked pop-ups. | Settings, Browser |
| Video sites | Saves video or audio from many sites with yt-dlp. Choose video quality or audio format and quality, sign in to a site, update the extractor. | Add screen; Settings, Video sites |
| Choose videos | Pick which videos of a playlist or page to save. A playlist gets its own numbered folder. | Choose videos screen |
| Saving streams | Saves HLS and DASH streams and joins video and audio parts. | Browser, found streams |
| Video compatibility check | Reads a video's container and codecs and compares them with what the phone can play, with the results Compatible, Possible issue, Unsupported or Unable to determine. | Add and detail screens |
| Subtitles | Finds subtitles for movies and series from sources you choose, by language. | Settings, Subtitles |
| Social site marks | Cards and add screens show a tile for the site a link came from (YouTube, X, Instagram, Telegram, WhatsApp, TikTok and others). | Cards |

### Finding things

| Feature | What it does | Where |
|---|---|---|
| Search | Searches many sources at once and adds a result in one tap. Sources can be turned on and off, and failing sources are shown, not hidden. | Search tab; Settings, Search sources |
| Feeds and auto-download | Follow RSS feeds and add items that match your rules automatically. | Feeds tab; Settings, Auto-download |
| Radar | Watch a title and be told when new matches appear. | Settings, Radar |

### Settings, rules and background

| Feature | What it does | Where |
|---|---|---|
| Network rules | Wi-Fi only, VPN only, and a restart prompt for network changes. | Settings, Network |
| Power rules | Pause below a battery level, or download only while charging. | Settings, Power |
| Schedules | Pause or slow downloads at set times. | Settings, Scheduling |
| Notifications | A progress notification while downloading, finished and failed alerts, new feed items, low storage, and reminders; a live progress notification where Android supports it. | Settings, Notifications |
| Sounds and haptics | Separate switches for sound and for vibration, a volume, and seven sound packs (Ripple, Glass, Bubble, Pulse, Bell, Kalimba, Spark) that can differ for each event. | Settings, Sounds |
| Storage | Choose the download folder (default `Download/Waaver`), sort files into folders by type, or pick a folder with Android's picker. | Settings, Storage |
| Backup and restore | Export and restore settings and, if you choose, downloads. | Settings, Backup |
| Updates | A daily update check, and lists (search sources, trackers, filters) that update themselves. | Settings, Updates |
| Stats | Daily counts of finished, failed and cancelled downloads, and a year card you can share. | Stats screen |
| Tips and What's new | A short set of tips and the notes for each version. | Settings, Tips; Settings, What's new |
| About, Licenses | Version, a bug report with logs, and the open-source licence list. | Settings, About |

### Appearance

| Feature | What it does | Where |
|---|---|---|
| Expressive look | Material 3 Expressive shapes, springs and colour, with nine palettes (Ocean, Lagoon, Fern, Rose, Plum, Dried coral, Abyss, Sea glass, Pearl), light and dark, and the default set to dark. | Settings, Appearance |
| Your own colours | A colour wheel for the three source colours, and presets you can save and delete. A wallpaper-colours option takes them from your wallpaper (Android 12 and later, in an installed build). | Settings, Appearance |
| Classic look | Maglev's original interface, kept intact. | Settings, Appearance |
| Hero tiles | Swipe the Waves header between the speed tile, a storage tile, an overview and a network speed test; reorder or hide them. | Waves tab; Settings, Appearance |
| Settings pages | Each group of settings has its own colour and soft shape, with explanations in tinted slices between the rows. | Settings |
| Speed units | Show speeds in bytes, bits, kibibytes and more. | Settings, Appearance |
| Tabs, font, app icon | Choose and order tabs, the font style and the app icon. | Settings, Appearance |

### Assistant (experimental)

An optional chat assistant that uses an AI provider you set up yourself (your own key or a sign-in code). It can propose actions, which only run after you confirm. It is off until you turn it on in Settings, Assistant, and it is labelled experimental in the app.

</details>

<p align="center">
  <picture><img src=".github/readme/h-sources.svg" alt="Download from" width="100%"></picture>
</p>

<p align="center">
  <picture><img src=".github/readme/sources.svg" alt="YouTube, TikTok, Instagram, X, magnet links, torrents, direct files, HLS and DASH and many more sites" width="100%"></picture>
</p>

<p align="center">
  <picture><img src=".github/readme/stack.svg" alt="Built with React Native, Kotlin, Rust, TypeScript, yt-dlp, librqbit and Expo" width="100%"></picture>
</p>

<a id="installation"></a>
<p align="center">
  <picture><img src=".github/readme/h-start.svg" alt="Get started" width="100%"></picture>
</p>

<p align="center">
  <picture><img src=".github/readme/step1.svg" alt="Step 1: get the code" width="265"></picture>
  <picture><img src=".github/readme/step2.svg" alt="Step 2: install" width="265"></picture>
  <picture><img src=".github/readme/step3.svg" alt="Step 3: run" width="265"></picture>
</p>

```sh
git clone https://github.com/theSideQuestNPC/Waaver.git
cd Waaver
npm install --legacy-peer-deps
npx expo start --go --lan
```

<details>
<summary><picture><img src=".github/readme/row-expo-go-real-builds-permissions-and-updating.svg" alt="Expo Go, real builds, permissions and updating" width="94%" align="middle"></picture></summary>
<br>

There is no published release yet. Options:

**Expo Go (interface only).** Needs Node 22. Expo Go has no download engine, so it runs a stand-in that shows simulated data, never real downloads.

```sh
npm install --legacy-peer-deps
npx expo start --go --lan
```

Scan the QR code with Expo Go on a phone on the same network. To start with no sample downloads, put `EXPO_PUBLIC_WAAVER_SAMPLE_DATA=0` in `.env.local`.

**A real build.** Needs the Android SDK and a development build (`npx expo run:android`). Rust is not needed on your machine because CI builds the engine library (`libmaglev_core.so`); unpack a `jniLibs-<abi>` artifact from CI into `modules/maglev-engine/android/src/main/jniLibs/`. Without it the app shows "The downloader didn't start". The CI workflows are in `.github/workflows/`.

**Permissions** the app asks for (from `app.json` and the engine module's manifest): internet and network state, wake lock, foreground service (data sync and special use), notifications, ignoring battery optimisation, vibrate, boot receiver, storage on older Android, install packages (for its own updater), and a few that its dependencies declare (such as biometric and system alert window). Android asks for the sensitive ones when they are first needed.

**Updating.** Settings, Updates checks the release feed of the Waaver repository and verifies the signature before installing. With no published release there is nothing to update to yet.

**If something fails to install or start:** check that the engine library is present (see above); check Android's storage permission and battery settings; look at Settings, About for the log.

</details>

<a id="user-guide"></a>
<p align="center">
  <picture><img src=".github/readme/h-guide.svg" alt="User guide" width="100%"></picture>
</p>

<details>
<summary><picture><img src=".github/readme/row-first-launch.svg" alt="First launch" width="94%" align="middle"></picture></summary>
<br>

1. The first-run screens introduce Waaver and ask about notifications, a download folder, background use (battery) and mobile data. Each has a reason and each can be refused. A refusal leaves a way to change it later in Settings.
2. Allow notifications if you want progress and finished alerts (Android 13 and later asks).
3. The default folder is `Download/Waaver`. If a `Download/Maglev` folder from the original app already exists, it keeps being used. To use another folder, pick it with Android's folder picker in Settings, Storage.

</details>

<details>
<summary><picture><img src=".github/readme/row-add-a-download.svg" alt="Add a download" width="94%" align="middle"></picture></summary>
<br>

1. Tap the round **Add** button next to the dock. A menu opens with: Paste link, Type a link, Add multiple links, Open a .torrent file, Find on Search, Open the browser.
2. For a link, check the name, size and where it saves, then add it. For a video page you may be asked for quality. "Add to queue" or "Schedule" start it later instead of now.
3. For a torrent, tick the files you want and add it.
4. Or use **Share** in another app and choose Waaver.

</details>

<details>
<summary><picture><img src=".github/readme/row-manage-waves.svg" alt="Manage waves" width="94%" align="middle"></picture></summary>
<br>

- Tap a card for details. Swipe it right to pause or resume, left to remove it. Hold it for a menu.
- Use the pills at the top to filter. Use the sort and search icons for order and name search. The three-dot menu has Pause all, Select, Clear finished and Open downloads.
- A removed wave can be undone from the message that appears. Removing does not delete your files unless you choose to.
- Pull down on the list to refresh: a ship races across the water to the anchor.
- On the ticket at the top, pull the left stub to paste a link, or the right one to pause all. Tapping works too.

</details>

<details>
<summary><picture><img src=".github/readme/row-torrents.svg" alt="Torrents" width="94%" align="middle"></picture></summary>
<br>

Open a torrent card. The Files tab sets each file's priority or skips it, Trackers adds or refreshes trackers, Peers shows who you are connected to, and Pieces shows progress by piece. Stop when done and seed limits are in the torrent's menu and in Settings, Speed and sharing.

</details>

<details>
<summary><picture><img src=".github/readme/row-browser-downloads.svg" alt="Browser downloads" width="94%" align="middle"></picture></summary>
<br>

Open the Browser tab and go to a page. Files and streams found on the page appear in a tray. Tap one to add it, or add several. Ad blocking is on by default and can be changed in Settings, Browser. Phones without Android's WebView show a notice instead of the browser.

</details>

<details>
<summary><picture><img src=".github/readme/row-feeds.svg" alt="Feeds" width="94%" align="middle"></picture></summary>
<br>

Turn on the Feeds tab (Settings, Appearance), add a feed, then add rules in Settings, Auto-download so matching items are added for you.

</details>

<details>
<summary><picture><img src=".github/readme/row-rules-and-schedules.svg" alt="Rules and schedules" width="94%" align="middle"></picture></summary>
<br>

Set Wi-Fi only and VPN only under Network, battery limits under Power, time windows under Scheduling, and speed and queue size under Speed and sharing.

</details>

<details>
<summary><picture><img src=".github/readme/row-change-the-look.svg" alt="Change the look" width="94%" align="middle"></picture></summary>
<br>

Settings, Appearance: pick Expressive or Classic, light or dark, a palette, or your own colours with the colour wheel. Save a set of colours as a preset to use again.

</details>

<details>
<summary><picture><img src=".github/readme/row-back-up.svg" alt="Back up" width="94%" align="middle"></picture></summary>
<br>

Settings, Backup: export settings (and downloads if you tick them) to a file, restore from it later.

</details>

<a id="faq"></a>
<p align="center">
  <picture><img src=".github/readme/h-faq.svg" alt="Questions" width="100%"></picture>
</p>

<details>
<summary><picture><img src=".github/readme/row-a-link-fails.svg" alt="A link fails." width="94%" align="middle"></picture></summary>
<br>

Open it with the link inspector (Settings, Adding and finishing) to see what Waaver reads. Some pages need the browser: open them in the Browser tab and use the found files tray. Video sites change often; Settings, Video sites can update the extractor.

</details>

<details>
<summary><picture><img src=".github/readme/row-video-sites-aren-t-available.svg" alt="&quot;Video sites aren't available.&quot;" width="94%" align="middle"></picture></summary>
<br>

That appears when the native engine is missing, which is always the case in Expo Go. Use a real build.

</details>

<details>
<summary><picture><img src=".github/readme/row-torrent-stuck-on-checking-or-no-peers.svg" alt="Torrent stuck on &quot;checking&quot; or no peers." width="94%" align="middle"></picture></summary>
<br>

Check Wi-Fi only and VPN only rules, add or refresh trackers in the torrent's Trackers, and check the tracker status. Waaver shows the status the engine reports, not a guess.

</details>

<details>
<summary><picture><img src=".github/readme/row-files-are-saved-where.svg" alt="Files are saved where?" width="94%" align="middle"></picture></summary>
<br>

In the folder shown in Settings, Storage (default `Download/Waaver`).

</details>

<details>
<summary><picture><img src=".github/readme/row-downloads-stop-in-the-background.svg" alt="Downloads stop in the background." width="94%" align="middle"></picture></summary>
<br>

Allow Waaver to ignore battery optimisation (the first-run screen asks), and keep notifications on so the foreground service can run.

</details>

<details>
<summary><picture><img src=".github/readme/row-no-notifications.svg" alt="No notifications." width="94%" align="middle"></picture></summary>
<br>

Check Android's notification permission for Waaver and Settings, Notifications.

</details>

<details>
<summary><picture><img src=".github/readme/row-does-a-scheduled-start-work-with-the-app-closed.svg" alt="Does a scheduled start work with the app closed?" width="94%" align="middle"></picture></summary>
<br>

No. Scheduled starts in Up next run only while Waaver is open.

</details>

<details>
<summary><picture><img src=".github/readme/row-is-it-free-which-licence.svg" alt="Is it free? Which licence?" width="94%" align="middle"></picture></summary>
<br>

GPL-3.0. You may use, study, change and share it under that licence. See [LICENSE](LICENSE).

</details>

<a id="privacy-and-security"></a><a id="known-limitations"></a>
<p align="center">
  <picture><img src=".github/readme/h-trust.svg" alt="Privacy and limits" width="100%"></picture>
</p>

<details>
<summary><picture><img src=".github/readme/row-privacy-and-security.svg" alt="Privacy and security" width="94%" align="middle"></picture></summary>
<br>

This section describes what the source code does; it is not a legal promise.

- **Stored on the device:** your settings, download records, search and browser history, bookmarks, Stats counts and feed state are stored locally (the app's local database and key-value store). A backup file exists only if you export one.
- **No analytics or crash-reporting SDKs** were found in the source when this was written (a search for common ones found none). The About screen can produce a bug report with logs that you choose to share yourself.
- **Network connections Waaver makes:** to the sites you download from; to torrent trackers and peers; to the search sources you enable; to feed URLs you add; to subtitle providers you enable; to the filter list and update sources in `lists/sources.json`; to GitHub for the app update check; and to the AI provider you configure for the Assistant, if you turn it on. Video extraction is done on the phone by yt-dlp.
- **Secrets:** keys and sign-ins you enter are kept in Android's secure storage (`expo-secure-store`) and are never included in a backup.
- **Updates** are checked against a signing certificate before install.
- A torrent shares data with other peers. Use a VPN rule if you need one.
- Brand logos on cards are used only to show where a link came from.

</details>

<details>
<summary><picture><img src=".github/readme/row-known-limitations.svg" alt="Known limitations" width="94%" align="middle"></picture></summary>
<br>

- Scheduled starts need the app open. A native Android alarm is not built.
- Expo Go runs a stand-in engine; real downloads, video sites and the browser's full features need a native build.
- Tablet layouts exist (a side rail), but the tablet redesign is unfinished.
- The Assistant is experimental.
- Maglev's internal names (`maglev-engine`, `com.maglev`) remain in native code on purpose.
- Features were verified by type checks and the repository's scripts. Visual and on-device behaviour has been checked by the owner in Expo Go, not for every screen on every device.

</details>

<a id="development-and-contributing"></a>
<p align="center">
  <picture><img src=".github/readme/h-dev.svg" alt="Build with us" width="100%"></picture>
</p>

<details>
<summary><picture><img src=".github/readme/row-commands-layout-and-contributing.svg" alt="Commands, layout and contributing" width="94%" align="middle"></picture></summary>
<br>

```sh
git clone https://github.com/theSideQuestNPC/Waaver.git
cd Waaver
npm install --legacy-peer-deps
npx tsc --noEmit        # types
npm test                # the node check scripts
npm run check           # every check, one line each
npm run models          # state-machine models (needs Java)
```

Layout: the app is at the repository root (Expo Router, React Native, TypeScript); the Kotlin engine module is `modules/maglev-engine`; the Rust core is `native/maglev-core`; text lives in `constants/copy.ts`; design tokens in `constants/`. Read [AGENTS.md](AGENTS.md), [DESIGN.md](DESIGN.md) and [CONTRIBUTING.md](CONTRIBUTING.md) before a pull request. They are the rules the checks enforce (no hard-coded colours or fonts outside the design files, no borders or shadows in the Expressive look, copy in one file, every setting searchable).

Some repository checks fail on this tree: they test interface features of newer Maglev releases that Waaver's own interface does not carry. The list is kept in the maintainers' notes. Compare against a clean checkout before treating a failure as new.

**Bug reports and ideas:** open an issue on the repository. Include the Waaver version (Settings, About), your Android version, and the exact message shown.

</details>

<a id="licence-and-credits"></a>
<p align="center">
  <picture><img src=".github/readme/h-licence.svg" alt="Licence and credits" width="100%"></picture>
</p>

<p align="center">
  <picture><img src=".github/readme/licence.svg" alt="Free software under the GNU General Public License v3.0. Only download material you have the right to." width="100%"></picture>
</p>

<p align="center">
  <a href="LICENSE"><img src=".github/readme/btn-licence.svg" alt="Licence" height="48"></a>
  <a href="NOTICE.md"><img src=".github/readme/btn-notice.svg" alt="Notice" height="48"></a>
  <a href="CREDITS.md"><img src=".github/readme/btn-credits.svg" alt="Credits" height="48"></a>
  <a href="THIRD_PARTY_LICENSES.md"><img src=".github/readme/btn-third.svg" alt="Third-party licences" height="48"></a>
</p>

<details>
<summary><picture><img src=".github/readme/row-the-licence-files.svg" alt="The licence files" width="94%" align="middle"></picture></summary>
<br>

Waaver is free software under the **GNU General Public License v3.0**: [LICENSE](LICENSE).

- [NOTICE.md](NOTICE.md): what Waaver is derived from and what it changed.
- [CREDITS.md](CREDITS.md): the people and projects behind it, and a licence audit with open questions.
- [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md): licence and copyright notices of every listed component, with texts.

Waaver is a tool. Only download material you have the right to.

</details>

<p align="center">
  <picture><img src=".github/readme/footer.svg" alt="Waaver: free software, made in Addis Ababa" width="100%"></picture>
</p>
