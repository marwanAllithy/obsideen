<script lang="ts">
	import type { App } from "obsidian";
	import type { ChapterInfo, PageCatalog, QcfPageData, QuranWord } from "../../shared/types";
import { toArabicIndicDigits } from "../../shared/utils/arabic";
import { isCenterAlignedLine } from "../utils/mushaf";
	import { loadQcfPageData, getQcfFontUrl, getPagesForChapter } from "../data-loader";

	export let chapter: ChapterInfo | undefined;
	export let pageCatalog: PageCatalog | null;
	export let app: App;
	export let manifestDir: string;

	let qcfPages: QcfPageData[] = [];
	let loading = false;
	let error = "";
	let loadedFonts = new Set<number>();

	$: chapterPages = chapter ? getPagesForChapter(pageCatalog, chapter.chapter) : [];

	$: if (chapter && app && manifestDir) {
		loadChapterPages();
	}

	async function loadChapterPages() {
		if (chapterPages.length === 0) {
			qcfPages = [];
			return;
		}
		loading = true;
		error = "";

		const chapterNumber = chapter!.chapter;
		const results = await Promise.all(
			chapterPages.map(async (pageRef) => {
				const pageData = await loadQcfPageData(app, manifestDir, pageRef.page);
				if (!pageData) return null;

				const fontUrl = getQcfFontUrl(app, manifestDir, pageRef.page);
				injectQcfFontStyle(pageRef.page, fontUrl);

			const filteredLines = pageData.lines.map((line) => ({
				lineNumber: line.lineNumber,
				words: line.words.filter(
					(w) => parseInt(w.verse_key.split(":")[0], 10) === chapterNumber
				),
				isPartial: isCenterAlignedLine(pageRef.page, line.lineNumber)
			}));

				await loadQcfFont(pageRef.page);
				return { page: pageRef.page, lines: filteredLines };
			})
		);

		const failed = results.findIndex((r) => r === null);
		if (failed >= 0) {
			error = `Failed to load page ${chapterPages[failed].page} data.`;
			qcfPages = [];
		} else {
			qcfPages = results as QcfPageData[];
		}
		loading = false;
	}

	function fontFamily(page: number): string {
		return `QCFp${page}`;
	}

	function injectQcfFontStyle(page: number, fontUrl: string) {
		const id = `obsideen-qcf-font-${page}`;
		if (document.getElementById(id)) return;
		const style = document.createElement("style");
		style.id = id;
		style.textContent = `
			@font-face {
				font-family: "${fontFamily(page)}";
				src: url("${fontUrl}") format("woff2");
				font-display: block;
			}
		`;
		document.head.appendChild(style);
	}

	async function loadQcfFont(page: number) {
		if (loadedFonts.has(page)) return;
		try {
			await document.fonts.load(`1em ${fontFamily(page)}`);
			loadedFonts = new Set(loadedFonts);
			loadedFonts.add(page);
		} catch (e) {
			console.error("Obsideen: failed to load QCF font for page", page, e);
		}
	}

	function wordDisplay(word: QuranWord, page: number): string {
		// Only use the QCF glyph code if the per-page font actually loaded;
		// otherwise the glyph code renders as tofu/boxes.
		if (word.code_v2 && loadedFonts.has(page)) return word.code_v2;
		return word.text_uthmani;
	}

	function isMarker(word: QuranWord): boolean {
		return word.char_type_name === "end";
	}
</script>

<div class="obsideen-qcf-page">
	{#if loading}
		<div class="obsideen-loading">Loading Mushaf layout…</div>
	{:else if error}
		<div class="obsideen-empty">{error}</div>
	{:else if qcfPages.length === 0}
		<div class="obsideen-empty">No page data.</div>
	{:else}
		{#each qcfPages as page (page.page)}
			<div class="obsideen-qcf-sheet">
				<div class="obsideen-qcf-lines">
					{#each page.lines as line (line.lineNumber)}
						<div
							class="obsideen-qcf-line"
							class:partial={line.isPartial}
							data-line={line.lineNumber}
						>
							{#each line.words as word (word.id)}
								<span
									class="obsideen-qcf-word"
									class:marker={isMarker(word)}
									style="font-family: '{fontFamily(page.page)}', var(--obsideen-font-moshaf);"
								>
									{wordDisplay(word, page.page)}
								</span>
							{/each}
						</div>
					{/each}
				</div>
				<div class="obsideen-qcf-page-number">{toArabicIndicDigits(page.page)}</div>
			</div>
		{/each}
	{/if}
</div>
