# APUMA Obsidian Quran Reader — Agent Notes

This repository is an Obsidian vault (`apuma-plugin/`) containing the **APUMA** Quran reader plugin.

## Where the code lives

- Obsidian vault root: `apuma-plugin/`
- Plugin source: `apuma-plugin/.obsidian/plugins/apuma/`
- Plugin entry point after build: `apuma-plugin/.obsidian/plugins/apuma/main.js`
- Source files: `apuma-plugin/.obsidian/plugins/apuma/src/`
- Bundled Quran data: `apuma-plugin/.obsidian/plugins/apuma/data/`
- Bundled Arabic font files: `apuma-plugin/.obsidian/plugins/apuma/fonts/`
- External Quran API (not bundled): `/home/abulayth/coding/APUMA/project_quran/quran-api`
- External Hadith data (not bundled): `/home/abulayth/coding/APUMA/project_quran/hadith-json`

## Build

```bash
cd apuma-plugin/.obsidian/plugins/apuma
npm install   # only first time
npm run build # generates main.js
```

- Build tool: `esbuild` + `esbuild-svelte`.
- Output is a single CommonJS bundle: `main.js`.
- `styles.css` is loaded directly by Obsidian; it is **not** processed by the build.

## Architecture

- `src/main.ts` — minimal Obsidian `Plugin` class. Registers the Quran reader view, hadith search view, ribbon icons, commands, settings tab, and injects the Arabic font faces at runtime.
- `src/view.ts` — Obsidian `ItemView` that mounts the Quran reader Svelte component (`ReaderView.svelte`).
- `src/hadith-view.ts` — Obsidian `ItemView` that mounts the hadith search Svelte component (`HadithSearchView.svelte`).
- `src/components/` — Svelte UI: reader shell, toolbar, surah header, controls, moshaf mode, QCF word-level mode, translation mode, verse components, hadith search and result cards.
  - Moshaf mode renders Arabic verses grouped into Mushaf pages, flowing like a book page with inline ayah markers and justified text. It uses `MoshafPageFlow.svelte` for the page content.
  - QCF mode (`QcfMode.svelte`) fetches word-level layout data from the Quran.com API (`verses/by_page/{page}`), groups words by Mushaf line, and renders each line with `justify-content: space-between` so full lines stretch edge-to-edge like the printed Mushaf. It attempts to load the matching QCF V2 per-page font for the exact glyph shapes.
- `src/data-loader.ts` — pure functions for loading Quran metadata, translations, the page catalog, and (for moshaf mode) the external line-by-line text.
- `src/hadith-loader.ts` — pure functions for discovering, loading, searching, and formatting hadith books.
- `src/utils/format.ts` — pure functions for formatting copied/inserted verses and Arabic-Indic digits.

## Data conventions

- `editions.json` keys use underscores (e.g. `ara_quransimple`), but the file names and the `name` field use hyphens (`ara-quransimple`). The plugin always uses the hyphenated `name` value.
- Bundled translations are pre-copied into `data/translations/`:
  - `ara-quransimple`, `ara-quranuthmanihaf`
  - `eng-mustafakhattaba`, `eng-abdullahyusufal`, `eng-abdelhaleem`
- Other editions are loaded on demand from the external Quran API path configured in settings.
- `pages.json` is a bundled, page-oriented view of the Quran: each of the 604 Mushaf pages lists the `chapter:verse` references it contains. It is generated from the Quran.com API `verses/by_page/{page}` endpoint (Madani Mushaf / QCF V2 pagination).
- For moshaf mode, the line-by-line Arabic text is loaded from the external Quran API at `database/linebyline/{edition}.txt`. The file contains the Quranic text as 6236 verse lines, followed by edition metadata JSON.

## Fonts

- Quranic Arabic text is forced to **Uthmanic Hafs** (`fonts/UthmanicHafs.ttf`).
- Moshaf mode uses **Al Mushaf** (`fonts/AlMushaf.ttf`) for a more authentic Mushaf appearance, with Uthmanic Hafs as fallback.
- **Noto Naskh Arabic** is kept as a fallback for non-Quranic Arabic text and Latin fallback.
- TTF files live in `fonts/`.
- `@font-face` rules are injected at runtime in `src/main.ts` using `app.vault.adapter.getResourcePath()` so Obsidian resolves the correct `app://` URLs.

## Testing / quality

- No test runner, linter, or formatter is configured.
- Verification: run `node --check apuma-plugin/.obsidian/plugins/apuma/main.js` after building.

## Enabling the plugin

The plugin is already enabled in `apuma-plugin/.obsidian/community-plugins.json`. To use it, open the `apuma-plugin` vault in Obsidian and click the book-open ribbon icon (Quran reader) or search icon (Hadith search), or run **APUMA: Open Quran reader** / **APUMA: Open Hadith search**.
