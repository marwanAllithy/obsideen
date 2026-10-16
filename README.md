# Obsideen Quran Reader

An Obsidian plugin for reading and studying the Quran, translations, tafsir, and hadith.

## Development

```bash
npm ci
npm run build
node --check main.js
```

The plugin reads its bundled resources from `data/` and `fonts/`; keep those directories beside `manifest.json`, `main.js`, and `styles.css` when installing the complete plugin folder.

## BRAT note

BRAT releases install `manifest.json`, `main.js`, and `styles.css`. This plugin also requires `data/` and `fonts/`, so a release containing only those three standard files is incomplete. Provide the extra runtime resources through a BRAT-compatible packaging approach before distributing it through BRAT.
