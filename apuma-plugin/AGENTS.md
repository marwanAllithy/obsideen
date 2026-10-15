# Obsideen Obsidian Quran Reader — Agent Notes

This repository is an Obsidian vault (`apuma-plugin/`) containing the **Obsideen** Quran reader plugin.

## Where the code lives

- Obsidian vault root: `apuma-plugin/`
- Plugin source: `apuma-plugin/.obsidian/plugins/obsideen/`
- Plugin entry point after build: `apuma-plugin/.obsidian/plugins/obsideen/main.js`
- Source files: `apuma-plugin/.obsidian/plugins/obsideen/src/`
- Bundled Quran data: `apuma-plugin/.obsidian/plugins/obsideen/data/`
- Bundled Arabic font files: `apuma-plugin/.obsidian/plugins/obsideen/fonts/`

## Build

```bash
cd apuma-plugin/.obsidian/plugins/obsideen
npm install   # only first time
npm run build # generates main.js
```

- Build tool: `esbuild` + `esbuild-svelte`.
- Output is a single CommonJS bundle: `main.js`.
- `styles.css` is loaded directly by Obsidian; it is **not** processed by the build.

## Architecture

- `src/main.ts` — minimal Obsidian `Plugin` class. Registers the Quran reader view, hadith library view, ribbon icons, commands, settings tab, and injects the Arabic font faces at runtime.
- `src/quran/view.ts` — Obsidian `ItemView` that mounts the Quran reader Svelte component (`quran/components/ReaderView.svelte`).
- `src/hadith/view.ts` — Obsidian `ItemView` that mounts the hadith library Svelte component (`hadith/components/HadithView.svelte`).
- `src/quran/components/` — Svelte UI for the Quran reader: reader shell, toolbar, surah header, controls, QCF word-level mode, translation mode, and verse components.
  - QCF mode (`QcfMode.svelte`) reads word-level layout from bundled `data/qcf-pages/` files and matching QCF V2 fonts from `fonts/qcf-v2/`; it does not fetch Quran data at runtime.
- `src/hadith/components/` — Svelte UI for the hadith library: book grid, single-book view, chapter filter, and hadith result cards.
- `src/quran/data-loader.ts` — pure functions for loading bundled Quran metadata, translations, and the page catalog.
- `src/hadith/loader.ts` — pure functions for discovering, loading, searching, and formatting hadith books.
- `src/quran/utils/format.ts` — pure functions for formatting copied/inserted verses.

## Bundled data convention

Quran, tafsir, and hadith datasets are bundled under `data/`; these readers do not use external data paths or fetch religious data at runtime:

- Quran metadata: `data/info.json`, `data/editions.json`, `data/pages.json`.
- Bundled translations: `data/translations/` (`ara-quransimple`, `ara-quranuthmanihaf`, `eng-mustafakhattaba`, `eng-abdullahyusufal`, `eng-abdelhaleem`).
- Mushaf/QCF page data: `data/qcf-pages/`.
- Tafsir catalog and the bundled Arabic Tafseer Al Saadi edition: `data/tafsir/`.
- Hadith library: `data/hadith/by_book/` (contains `the_9_books`, `other_books`, `forties`). A generated `books.json` manifest lists all books so the plugin does not need directory-listing support at runtime.

- `src/shared/types.ts` — shared TypeScript interfaces for Quran, hadith, and settings data.
- `src/shared/utils/arabic.ts` — shared Arabic helpers such as Arabic-Indic digit conversion.
- `src/shared/utils/file.ts` — shared file I/O helpers such as `readJsonFile`.

## Data conventions

- `editions.json` keys use underscores (e.g. `ara_quransimple`), but the file names and the `name` field use hyphens (`ara-quransimple`). The plugin always uses the hyphenated `name` value.
- Bundled translations are pre-copied into `data/translations/`:
  - `ara-quransimple`, `ara-quranuthmanihaf`
  - `eng-mustafakhattaba`, `eng-abdullahyusufal`, `eng-abdelhaleem`
- Only the five bundled editions listed above are available in the reader.
- `pages.json` is a bundled, page-oriented view of the Quran: each of the 604 Mushaf pages lists the `chapter:verse` references it contains. It is generated from the Quran.com API `verses/by_page/{page}` endpoint (Madani Mushaf / QCF V2 pagination).
- Tafsir is loaded from the bundled `data/tafsir/` catalog and per-surah files; the bundled edition is Tafseer Al Saadi in Arabic.
- Hadith books are loaded only from the bundled `data/hadith/by_book/` directory, which contains `the_9_books`, `other_books`, and `forties`.

## Fonts

- Quranic Arabic text is forced to **Uthmanic Hafs** (`fonts/UthmanicHafs.ttf`).
- **Noto Naskh Arabic** is kept as a fallback for non-Quranic Arabic text and Latin fallback.
- TTF files live in `fonts/`.
- `@font-face` rules are injected at runtime in `src/main.ts` using `app.vault.adapter.getResourcePath()` so Obsidian resolves the correct `app://` URLs.

## Testing / quality

- No test runner, linter, or formatter is configured.
- Verification: run `node --check apuma-plugin/.obsidian/plugins/obsideen/main.js` after building.

## Enabling the plugin

The plugin is already enabled in `apuma-plugin/.obsidian/community-plugins.json`. To use it, open the `apuma-plugin` vault in Obsidian and click the book-open ribbon icon (Quran reader) or search icon (Hadith library), or run **Obsideen: Open Quran reader** / **Obsideen: Open Hadith library** / **Obsideen: Insert selected verses into active note**.
