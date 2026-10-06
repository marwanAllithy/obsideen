# Obsideen Obsidian Quran Reader — Agent Notes

This repository is an Obsidian vault (`apuma-plugin/`) containing the **Obsideen** Quran reader plugin.

## Where the code lives

- Obsidian vault root: `apuma-plugin/`
- Plugin source: `apuma-plugin/.obsidian/plugins/obsideen/`
- Plugin entry point after build: `apuma-plugin/.obsidian/plugins/obsideen/main.js`
- Source files: `apuma-plugin/.obsidian/plugins/obsideen/src/`
- Bundled Quran data: `apuma-plugin/.obsidian/plugins/obsideen/data/`
- Bundled Arabic font files: `apuma-plugin/.obsidian/plugins/obsideen/fonts/`
- External Quran API (not bundled): `/home/abulayth/coding/APUMA/project_quran/quran-api`
- External Hadith data (not bundled): `/home/abulayth/coding/APUMA/project_quran/hadith-json`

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
- `src/quran/components/` — Svelte UI for the Quran reader: reader shell, toolbar, surah header, controls, moshaf mode, QCF word-level mode, translation mode, and verse components.
  - Moshaf mode renders Arabic verses grouped into Mushaf pages, flowing like a book page with inline ayah markers and justified text. It uses `MoshafPageFlow.svelte` for the page content.
  - QCF mode (`QcfMode.svelte`) fetches word-level layout data from the Quran.com API (`verses/by_page/{page}`), groups words by Mushaf line, and renders each line with `justify-content: space-between` so full lines stretch edge-to-edge like the printed Mushaf. It attempts to load the matching QCF V2 per-page font for the exact glyph shapes.
- `src/hadith/components/` — Svelte UI for the hadith library: book grid, single-book view, chapter filter, and hadith result cards.
- `src/quran/data-loader.ts` — pure functions for loading Quran metadata, translations, the page catalog, and (for moshaf mode) the line-by-line text.
- `src/hadith/loader.ts` — pure functions for discovering, loading, searching, and formatting hadith books.
- `src/quran/utils/format.ts` — pure functions for formatting copied/inserted verses.

## Bundled data convention

All data that the plugin needs is bundled under `data/` so it works out of the box without external paths:

- Quran metadata: `data/info.json`, `data/editions.json`, `data/pages.json`.
- Bundled translations: `data/translations/` (`ara-quransimple`, `ara-quranuthmanihaf`, `eng-mustafakhattaba`, `eng-abdullahyusufal`, `eng-abdelhaleem`).
- Mushaf/QCF page data: `data/qcf-pages/`.
- Line-by-line Arabic text for moshaf mode: `data/linebyline/`.
- Hadith library: `data/hadith/by_book/` (contains `the_9_books`, `other_books`, `forties`). A generated `books.json` manifest lists all books so the plugin does not need directory-listing support at runtime.

The settings fields for external Quran/Hadith paths are optional overrides. If left blank, the plugin always falls back to the bundled `data/` directory.
- `src/shared/types.ts` — shared TypeScript interfaces for Quran, hadith, and settings data.
- `src/shared/utils/arabic.ts` — shared Arabic helpers such as Arabic-Indic digit conversion.
- `src/shared/utils/file.ts` — shared file I/O helpers such as `readJsonFile`.

## Data conventions

- `editions.json` keys use underscores (e.g. `ara_quransimple`), but the file names and the `name` field use hyphens (`ara-quransimple`). The plugin always uses the hyphenated `name` value.
- Bundled translations are pre-copied into `data/translations/`:
  - `ara-quransimple`, `ara-quranuthmanihaf`
  - `eng-mustafakhattaba`, `eng-abdullahyusufal`, `eng-abdelhaleem`
- Other editions are loaded on demand from the external Quran API path configured in settings.
- `pages.json` is a bundled, page-oriented view of the Quran: each of the 604 Mushaf pages lists the `chapter:verse` references it contains. It is generated from the Quran.com API `verses/by_page/{page}` endpoint (Madani Mushaf / QCF V2 pagination).
- For moshaf mode, the line-by-line Arabic text is loaded from the bundled `data/linebyline/{edition}.txt` (or from the external Quran API path if one is configured). The file contains the Quranic text as 6236 verse lines, followed by edition metadata JSON.
- Hadith books are loaded from the bundled `data/hadith/by_book/` directory (or from the external path override if one is configured). The override path should point directly to a directory containing `the_9_books`, `other_books`, and `forties`.

## Fonts

- Quranic Arabic text is forced to **Uthmanic Hafs** (`fonts/UthmanicHafs.ttf`).
- Moshaf mode uses **Al Mushaf** (`fonts/AlMushaf.ttf`) for a more authentic Mushaf appearance, with Uthmanic Hafs as fallback.
- **Noto Naskh Arabic** is kept as a fallback for non-Quranic Arabic text and Latin fallback.
- TTF files live in `fonts/`.
- `@font-face` rules are injected at runtime in `src/main.ts` using `app.vault.adapter.getResourcePath()` so Obsidian resolves the correct `app://` URLs.

## Testing / quality

- No test runner, linter, or formatter is configured.
- Verification: run `node --check apuma-plugin/.obsidian/plugins/obsideen/main.js` after building.

## Enabling the plugin

The plugin is already enabled in `apuma-plugin/.obsidian/community-plugins.json`. To use it, open the `apuma-plugin` vault in Obsidian and click the book-open ribbon icon (Quran reader) or search icon (Hadith library), or run **Obsideen: Open Quran reader** / **Obsideen: Open Hadith library** / **Obsideen: Insert selected verses into active note**.
