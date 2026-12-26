[← Waaver](../README.md)

# Contribute

```sh
git clone https://github.com/theSideQuestNPC/Waaver.git
cd Waaver
npm install --legacy-peer-deps
npx tsc --noEmit        # types
npm test                # the node check scripts
npm run check           # every check, one line each
npm run models          # state-machine models (needs Java)
```

Layout: the app is at the repository root (Expo Router, React Native, TypeScript); the Kotlin engine module is `modules/maglev-engine`; the Rust core is `native/maglev-core`; text lives in `constants/copy.ts`; design tokens in `constants/`. Read [RULES.md](../RULES.md), [DESIGN.md](../DESIGN.md) and [CONTRIBUTING.md](../CONTRIBUTING.md) before a pull request. They are the rules the checks enforce (no hard-coded colours or fonts outside the design files, no borders or shadows in the Expressive look, copy in one file, every setting searchable).

Some repository checks fail on this tree: they test interface features of newer Maglev releases that Waaver's own interface does not carry. The list is kept in the maintainers' notes. Compare against a clean checkout before treating a failure as new.

**Bug reports and ideas:** open an issue on the repository. Include the Waaver version (Settings, About), your Android version, and the exact message shown.

## Licence

Waaver is free software under the **GNU General Public License v3.0**: [LICENSE](../LICENSE).

- [NOTICE.md](../NOTICE.md): what Waaver is derived from and what it changed.
- [CREDITS.md](../CREDITS.md): the people and projects behind it, and a licence audit with open questions.
- [THIRD_PARTY_LICENSES.md](../THIRD_PARTY_LICENSES.md): licence and copyright notices of every listed component, with texts.

Waaver is a tool. Only download material you have the right to.
