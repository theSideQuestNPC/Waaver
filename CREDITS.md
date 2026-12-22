# Credits

Waaver stands on other people's work. This file says whose, what each project is used for, and which licence it comes under. The licence and copyright notices of each component, with licence texts, are in [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md). A licence audit with open questions is at the end of this file.

## Maglev: where Waaver comes from

| | |
|---|---|
| Project | Maglev |
| Author | Kaos599 (GitHub account that owns the repository) |
| Repository | https://github.com/Kaos599/Maglev |
| Licence | GPL-3.0 (as shown by GitHub for the repository, and as stated in this repository's earlier README) |
| Relationship | Waaver is a GitHub fork of it: https://github.com/theSideQuestNPC/Waaver (GitHub marks Kaos599/Maglev as its parent) |

Waaver contains Maglev's code: the Expo Router app, the Kotlin engine module (`modules/maglev-engine`), the Rust core (`native/maglev-core`), the browser and ad blocker, the updater, the tests and the handbook (`handbook`). Waaver did not write that work. It adds a new interface, renamed terms and some features, listed in [NOTICE.md](NOTICE.md) and [README.md](README.md).

The names of individual Maglev contributors could not be verified from this repository: it carries no copyright header naming them. The Git history of the upstream repository is the place to find them. Where the upstream project thanks contributors, the file `release-notes/1.6.thanks.md` carries that list.

## Projects Waaver is built on

The table names the main ones. Authors are given as the project's own organisation or maintainer where this repository's files or links name one; otherwise as "the repository's owner". Versions are in [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md).

| Project | Author | Repository | Purpose in Waaver | Licence | Attribution |
|---|---|---|---|---|---|
| librqbit | Igor Katson | https://github.com/ikatson/rqbit | The torrent engine, vendored and patched by Maglev (`MAGLEV_PATCH.md`) | Apache-2.0 | Copyright notice kept in THIRD_PARTY_LICENSES.md; the patch notice is in the vendored folder |
| yt-dlp | yt-dlp contributors | https://github.com/yt-dlp/yt-dlp | Extracts and downloads from video sites | Unlicense | Credited here |
| youtubedl-android (JunkFood02) | JunkFood02 (repository owner) | https://github.com/JunkFood02/youtubedl-android | Runs yt-dlp, Python and QuickJS on Android | GPL-3.0 | Credited here and in the in-app licence list |
| CPython | Python Software Foundation | https://www.python.org/ | Runs yt-dlp | PSF-2.0 | Credited here |
| QuickJS | Fabrice Bellard | https://bellard.org/quickjs/ | JavaScript engine yt-dlp uses for YouTube | MIT | Credited here |
| adblock-rust | Brave Software (repository owner) | https://github.com/brave/adblock-rust | The browser's filter engine | MPL-2.0 | Source link and licence text in THIRD_PARTY_LICENSES.md |
| adblock-resources | Brave Software (repository owner) | https://github.com/brave/adblock-resources | Scriptlets and redirect resources for the filter engine | MPL-2.0 | As above |
| EasyList and EasyPrivacy | The EasyList authors | https://easylist.to/ | Filter lists for the ad blocker | GPL-3.0-or-later as recorded by Waaver (see audit) | Credited here |
| uBlock Origin lists and resources | Raymond Hill and contributors (repositories `gorhill/uBlock`, `uBlockOrigin/uAssets`) | https://github.com/uBlockOrigin/uAssets | Filter lists, scriptlets | GPL-3.0 | Credited here |
| HaGeZi DNS blocklists | hagezi (repository owner) | https://github.com/hagezi/dns-blocklists | Multi Pro domain list | GPL-3.0 | Credited here |
| StevenBlack hosts | Steven Black | https://github.com/StevenBlack/hosts | An optional list, off by default | MIT | Credited here |
| Bazarr+ provider catalog | LavX (repository owner) | https://github.com/LavX/bazarr-provider-catalog | Ports of subtitle providers | MIT | Credited here |
| LAME and mp3lame-sys | The LAME developers; the mp3lame-sys crate's authors | https://lame.sourceforge.io/ (LAME) | Encodes MP3 audio | LGPL | Licence texts in `assets/licenses/` |
| Expo and Expo Router | 650 Industries (Expo) | https://github.com/expo/expo | App framework, routing and device modules | MIT | Notice in THIRD_PARTY_LICENSES.md |
| React and React Native | Meta and contributors | https://github.com/facebook/react-native | UI framework | MIT | As above |
| React Native Reanimated, Gesture Handler, Worklets, Screens, SVG | Software Mansion | https://github.com/software-mansion | Animation, gestures and vector graphics | MIT | As above |
| FlashList | Shopify | https://github.com/Shopify/flash-list | Fast lists | MIT | As above |
| Material Color Utilities | Google | https://github.com/material-foundation/material-color-utilities | Colour roles from a seed colour | Apache-2.0 | As above |
| AndroidX, Kotlin, kotlinx-coroutines | Google and JetBrains | https://developer.android.com/jetpack/androidx, https://github.com/JetBrains/kotlin | Android libraries for the engine module | Apache-2.0 | Licence text in THIRD_PARTY_LICENSES.md |
| Rust crates (tokio, serde, reqwest, rustls, ring and others) | Their authors | https://crates.io | The engine's runtime | Mostly MIT or Apache-2.0 | Named in THIRD_PARTY_LICENSES.md |
| Material Design Icons, via @expo/vector-icons | Pictogrammers (the icon set); Expo and Joel Arvidsson (the package) | https://pictogrammers.com/library/mdi/, https://github.com/expo/vector-icons | Icons in the Expressive interface | The package is MIT. The icon set's own licence is not yet confirmed here and must be checked before a release | Package copyright line in THIRD_PARTY_LICENSES.md |
| Lucide | Lucide Icons and Contributors | https://lucide.dev | Was the icon set; the app no longer draws icons with it, but the package is still declared in `package.json` | ISC | Copyright line in THIRD_PARTY_LICENSES.md |
| Pixelarticons | halfmage (repository owner) | https://github.com/halfmage/pixelarticons | Icons in the Classic interface | MIT | Licence text in `assets/licenses/pixelarticons-LICENSE` |
| Simple Icons | Simple Icons contributors | https://github.com/simple-icons/simple-icons | Glyph outlines for the site marks | CC0-1.0 | Credited here; the logos are trademarks of their owners |
| Plus Jakarta Sans | The Plus Jakarta Sans Project Authors (Tokotype) | https://github.com/tokotype/PlusJakartaSans | Main interface font | OFL-1.1 | Copyright line in THIRD_PARTY_LICENSES.md |
| Dela Gothic One | The Dela Gothic Project Authors | https://github.com/syakuzen/DelaGothic | Large display type | OFL-1.1 | As above |
| Anton | The Anton Project Authors | https://github.com/googlefonts/AntonFont | The big "Waaver" headline | OFL-1.1 | As above |
| League Gothic | The League Gothic Project Authors | https://github.com/theleagueof/league-gothic | Download speed numbers | OFL-1.1 | As above |
| Roboto Mono | The Roboto Mono Project Authors | https://github.com/googlefonts/robotomono | Numbers and file names | OFL-1.1 or Apache-2.0 (see audit) | As above |
| Inter, Silkscreen, Space Mono | Their project authors | see THIRD_PARTY_LICENSES.md | Fonts for the Classic interface and text | OFL-1.1 | As above |
| Google Fonts packages | Expo | https://github.com/expo/google-fonts | Packages the fonts for Expo | MIT | As above |

Maglev's own credits for its dependencies are in `README.md` and the in-app list under Settings, About, Licenses. Waaver's list is generated from the same data by `scripts/gen-licenses.js`.

## Waaver's own work

The Material 3 Expressive interface, the Waves page and hero tiles, the colour wheel and presets, the sounds and haptics settings, Up next, the tracker and file-priority screens, the video compatibility check, the new error screen, the wave progress, and the renamed terms are Waaver's. The Waaver logo, icon and splash files (`waaver-logo.svg`, `waaver-icon.svg`, `waaver-splash.svg`) are the project's own brand files, added by its owner.

## Licence audit

This is a working audit, not legal advice. Nothing here confirms legal compliance. It lists what was checked, what each licence asks of Waaver, and what is still open.

**What was checked:** the licence column of the generated list (`constants/licenses.generated.ts`, 85 components), the licence and copyright lines of every component whose licence file could be read from `node_modules`, the local Cargo registry and the vendored crates, the root and `LICENSE` (byte-identical to the official GPL-3.0 text, checked against https://www.gnu.org/licenses/gpl-3.0.txt), and the Maglev repository's licence as reported by GitHub.

**What was not checked:** the full npm dependency tree beyond the direct runtime packages; every Rust crate in `Cargo.lock`; Gradle's full dependency tree; the contents of the downloaded filter lists; the origin of the images in `waaver-designs/`.

| Group | Licence | What it asks of Waaver | Open points |
|---|---|---|---|
| Maglev code | GPL-3.0 | Waaver must be GPL-3.0 (it is), keep the notices, state its changes (NOTICE.md), and offer the source of every binary it distributes. | Maglev's source files carry no per-file copyright header; the exact copyright holders could not be confirmed here. Do not remove any that a file or the upstream repository carries. |
| MIT, ISC, BSD-style | Permissive | Keep the copyright and permission text with copies. | The table gives the copyright lines found; blank cells need to be filled from each project before release. |
| Apache-2.0 (librqbit, AndroidX, Kotlin, Material Color Utilities and others) | Apache-2.0 | Keep the licence and any NOTICE file; state changes (done for librqbit in `MAGLEV_PATCH.md`). Compatible with GPL-3.0. | Whether any Apache component ships a NOTICE file that has to be reproduced was not checked. |
| MPL-2.0 (adblock-rust, adblock-resources, cssparser, selectors) | MPL-2.0 | Keep those files under MPL-2.0 and make their source available. Larger works may be GPL-3.0 when MPL's secondary-licence rule applies. | Confirm none of the files carries the "Incompatible With Secondary Licenses" notice. Not checked. |
| LGPL (LAME, mp3lame-sys) | LGPL-2.0-or-later and LGPL-3.0 | Keep the texts; allow relinking. Waaver is GPL-3.0, which meets this when the source is offered. | Confirm how it is linked in the shipped `.so` and that the texts in `assets/licenses/` ship in the build. |
| Filter lists (EasyList, EasyPrivacy, uBlock Origin, HaGeZi) | GPL-3.0 (EasyList is also published under CC BY-SA 3.0) | As data bundled with a GPL-3.0 app, fine. | Waaver records EasyList as "GPL-3.0-or-later"; the upstream states a dual licence. Check the wording before release. |
| Fonts | OFL-1.1 (and MIT for npm wrappers) | Keep the copyright and OFL text with the font files; do not sell the fonts alone. | The OFL text is in THIRD_PARTY_LICENSES.md but not inside the app. Roboto Mono is called Apache-2.0 in the maintainers' README and OFL-1.1 by its npm package. Confirm which. |
| Brand logos (Simple Icons paths) | CC0-1.0 for the paths; the logos are trademarks | None for the paths. | Trademark use of third-party logos in a free app is a legal question, not a copyright one. Needs human review. |
| yt-dlp | Unlicense | None. | Downloading from a site can breach that site's terms; this is a usage question, not a licence one. The README carries a disclaimer. |
| Vendored `rustls-platform-verifier` | MIT OR Apache-2.0 (from its Cargo.toml) | Keep the licence texts. | The vendored folder has no licence file. Copy them from the upstream crate. |
| `waaver-designs/`, logo, icon and splash files | Not stated | These are in a GPL-3.0 repository, so they are GPL-3.0 unless marked otherwise. | The owner must confirm they own or may license them. The origin of the design reference images was not verified. |
| Binaries | n/a | GPL-3.0 requires the matching source and the scripts to build it. | The Rust engine library is built by CI and not committed. Confirm that each published APK points to the tag it was built from, and that the build scripts (`.github/workflows`, `scripts`, `plugins`) are in that tag. Whether the GPL's "installation information" rule applies to an installable APK was not assessed. |

**Before a release:** resolve the open points above, rerun `node scripts/gen-licenses.js`, regenerate THIRD_PARTY_LICENSES.md, and have someone qualified review the table. Do not distribute a build while an open point is a real incompatibility.
