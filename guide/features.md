[← Waaver](../README.md)

# Every feature

- Downloads **files, videos and torrents** from one place and shows each as a wave card with live progress, speed and an estimated time left.
- Saves videos and audio from many video sites with **yt-dlp**, and streams (HLS and DASH) it finds in its own **browser**.
- Runs torrents with the **librqbit** engine: pick files, set priorities, watch peers and trackers, and play a file while it downloads.
- Obeys **rules**: Wi-Fi only, VPN only, battery and charging limits, time schedules, speed limits, queue size.
- Keeps working in the background through an Android foreground service.

Supported platform: **Android**. Check the built APK's manifest for the minimum version. iOS is not a target of this project.

The tables below cover the main features, both the ones from Maglev and the ones Waaver added.

Where to find each feature is given as the tab or Settings page. Tabs by default are **Waves**, **Search**, **Browser** and **Settings**, plus **Assistant** (when switched on). **Feeds** is available but hidden by default (Settings, Appearance, tabs).

## Downloads and waves

| Feature | What it does | Where |
|---|---|---|
| Waves list | Every download as a card: name, progress wave, speed, time left. Filter (All, Downloading, Seeding, Paused, Done, Errors), sort, search by name, select several, pause all, clear finished, undo a removal. | Waves tab |
| Add a link | Paste or type a link; Waaver checks it, shows the name, size and where it saves, and adds it. Recognises Google Drive, MediaFire and OneDrive share links. | Add button, "Paste link" or "Type a link" |
| Add several links | Paste many links at once. | Add button, "Add multiple links" |
| Copied-link prompt | Offers to add a link you just copied. | Waves tab |
| Share into Waaver | In any app, Share, choose Waaver. A magnet, `.torrent`, file link or web page is added or opens a card. The default is to download right away when the link is a video and notifications are on. | Android share sheet; Settings, Adding and finishing |
| Ticket actions | Tap or pull the ticket's stubs to paste a link or to pause or resume all. A ship on the ticket sails as far as your downloads have got. | Waves tab |
| Swipe actions | Swipe a card right to pause or resume, left to remove it from the list (files are kept). What each side does can be changed. | Waves tab; Settings, Appearance |
| Hold a card | Opens a menu (open, share, details, remove). | Waves tab |
| Estimated time left | Shown on active cards and on the detail screen, from the bytes left and the download speed, with "Calculating", "Almost complete" and a paused or stalled state. | Cards and detail |
| Up next | Queue downloads without starting them, move them up and down, start one by hand, or schedule a start. Scheduled starts run only while Waaver is open. | Add screens ("Add to queue", "Schedule"); Settings, Adding and finishing, Up next |
| Queue profiles, download presets, filename templates, site rules | Save named queue setups, reusable download settings, rules for how files are named, and per-website settings. | Settings, Adding and finishing |
| Quick actions, clipboard history, link inspector | Shortcuts, a history of copied text and links, and a tool that inspects a URL before acting on it. | Settings, Adding and finishing |
| Export downloads | Save your download records as JSON or CSV. | Settings, Adding and finishing |
| Resume after restart, close when done | Continue after the phone restarts or Waaver updates; exit Waaver after the last download. | Settings, Adding and finishing |
| Free space check | Warns when a download will not fit and offers ways to free space. | When adding; the "Free space" screen |

## Torrents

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

## Browser and video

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

## Finding things

| Feature | What it does | Where |
|---|---|---|
| Search | Searches many sources at once and adds a result in one tap. Sources can be turned on and off, and failing sources are shown, not hidden. | Search tab; Settings, Search sources |
| Feeds and auto-download | Follow RSS feeds and add items that match your rules automatically. | Feeds tab; Settings, Auto-download |
| Radar | Watch a title and be told when new matches appear. | Settings, Radar |

## Settings, rules and background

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

| Quick controls | Forty switches and shortcuts at the top of Settings. The pencil adds and removes them. | Settings |
| Announcements | News and update notes, with a red dot when something is new. | Settings, the horn |

## Appearance

| Feature | What it does | Where |
|---|---|---|
| Expressive look | Material 3 Expressive shapes, springs and colour, with nine palettes (Ocean, Lagoon, Fern, Rose, Plum, Dried coral, Abyss, Sea glass, Pearl), light and dark, and the default set to dark. | Settings, Appearance |
| Your own colours | A colour wheel for the three source colours, and presets you can save and delete. A wallpaper-colours option takes them from your wallpaper (Android 12 and later, in an installed build). | Settings, Appearance |
| Classic look | Maglev's original interface, kept intact. | Settings, Appearance |
| Hero tiles | Swipe the Waves header between the speed tile, a storage tile, an overview and a network speed test; reorder or hide them. | Waves tab; Settings, Appearance |
| Settings pages | Each group of settings has its own colour and soft shape, with explanations in tinted slices between the rows. | Settings |
| Speed units | Show speeds in bytes, bits, kibibytes and more. | Settings, Appearance |
| Home screen widgets | Downloads, paste and add on the home screen, in your colours with your ride and landmark. | Home screen |
| Tablet layout | Resizable side pane, a second dock for Search and Add, and keyboard shortcuts. | Tablets |
| Tabs, font, app icon | Choose and order tabs, the font style and the app icon. | Settings, Appearance |

## Assistant (experimental)

An optional chat assistant that uses an AI provider you set up yourself (your own key or a sign-in code). It can propose actions, which only run after you confirm. It is off until you turn it on in Settings, Assistant, and it is labelled experimental in the app.
