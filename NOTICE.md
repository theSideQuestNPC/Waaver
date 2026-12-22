# Notice

Waaver is a fork of **Maglev**, an Android download manager by Kaos599 (https://github.com/Kaos599/Maglev), released under the GNU General Public License version 3.0.

Waaver is also released under the GNU General Public License version 3.0. The licence text is in [LICENSE](LICENSE).

## What this means

- Waaver contains and is built from Maglev's source code. Waaver does not claim to be the original author of that code, and the Maglev authors' copyrights remain theirs.
- Waaver's own changes are copyright their respective contributors and are published under the same GPL-3.0 licence.
- Code under `modules/maglev-engine/` and `native/maglev-core/`, and the identifiers `maglev-engine`, `com.maglev` and `maglev://`, keep Maglev's names on purpose. They are internal names and a rename would risk breaking the working engine. They are not a claim that this is the upstream app.
- Waaver is not affiliated with, endorsed by or supported by the Maglev project.

## Modifications

This repository is a modified version of Maglev. Waaver's changes, in summary:

- A new Material 3 Expressive interface (Expressive theme) next to the original look, which is kept as Classic.
- Renamed user-facing terms (transfers are "waves", watches are "radar"), a new default folder name (`Download/Waaver`, an existing `Download/Maglev` folder is still used if it is there), and new branding.
- New features and screens listed in [README.md](README.md), such as hero tiles on the Waves page, a speed test, sounds and haptics settings, colour presets with a colour wheel, a download queue with scheduled starts ("Up next"), site logo tiles, and Waaver's own updater settings.
- Dated, line-level history is in the Git log of this repository; the first import of the upstream code is in the earliest commits.

Maglev's own notice for the vendored `librqbit` copy is kept in `native/maglev-core/vendor/librqbit/MAGLEV_PATCH.md`.

## Where the other notices are

- [CREDITS.md](CREDITS.md): who made what Waaver builds on, and a licence audit with open questions.
- [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md): the licence and copyright notice of each third-party component, with the licence texts.
- The same component list is shown in the app under Settings, About, Licenses.

## Source code

Waaver is distributed with its source under the GPL-3.0. The source for any build is at https://github.com/theSideQuestNPC/Waaver, at the tag or commit the build was made from. Whoever distributes a build is responsible for offering the matching source as the GPL requires.
