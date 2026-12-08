# Obsideen Quran Reader

An Obsidian plugin for reading and studying the Quran, translations, tafsir, and hadith.

## Development

The project uses npm directly; `mise` is optional and only provides shortcuts for common tasks. Use your preferred way to install Node.js and npm:

```bash
mise run setup
mise run dev
```

Use `mise run build` for a production build, `mise run check` to build and syntax-check it, `mise run resources` to package the data and font ZIPs, or `mise run package-release` to run the checks and package those release resources.

Without mise, the equivalent npm commands are:

```bash
npm ci
npm run dev
```

To build and verify the production plugin:

```bash
npm run build
node --check main.js
```

The plugin reads runtime resources from `data/` and `fonts/`. When installed through BRAT or the Community Plugin Store without those folders, Obsideen opens a setup screen and keeps its feature views locked until both resource packs have been downloaded and verified.

## Publish resource packs

Before creating a GitHub release, run `mise run resources` (or `npm run package:resources`):

```bash
npm run package:resources
```

This creates `dist/resources/obsideen-resources-<version>-data.zip` and `dist/resources/obsideen-resources-<version>-fonts.zip`. Create a GitHub release whose tag exactly matches the `manifest.json` version, then attach both ZIPs along with the standard `main.js`, `manifest.json`, and `styles.css` files. BRAT and Obsidian install the standard files; the plugin's **Install Obsideen offline resources** command downloads and verifies the two ZIPs directly from that release.

The release must be public for users to download the resource packs without authentication. Keep the per-dataset license and source notices in the packs.
