<script lang="ts">
	import type { ChapterInfo, VerseInfo, VerseText, EditionMeta, MushafLineData } from "../../shared/types";
import { toArabicIndicDigits } from "../../shared/utils/arabic";
import { groupChapterVersesByPage } from "../data-loader";
	import MoshafVerse from "./MoshafVerse.svelte";
	import MoshafPageFlow from "./MoshafPageFlow.svelte";
	import LazySentinel from "../../shared/components/LazySentinel.svelte";

	interface PageView {
		pageNumber: number;
		lines?: MushafLineData[];
		verses?: VerseInfo[];
	}

	const PAGES_PER_BATCH = 5;

	export let chapter: ChapterInfo | undefined;
	export let verseTexts: Map<number, VerseText>;
	export let primaryMeta: EditionMeta | undefined;
	export let primaryEdition: string;
	export let selectedVerses: Set<number>;
	export let mushafPages: Map<number, MushafLineData[]>;
	export let onToggleVerse: (verse: number) => void;
	export let jumpTargetVerse = 0;

	let visiblePageCount = PAGES_PER_BATCH;
	let lastChapter = 0;
	let lastHasLineData = false;

	$: hasLineData = mushafPages.size > 0;

	// Reset pagination when the chapter or layout data changes.
	$: if (chapter && (chapter.chapter !== lastChapter || hasLineData !== lastHasLineData)) {
		lastChapter = chapter.chapter;
		lastHasLineData = hasLineData;
		visiblePageCount = PAGES_PER_BATCH;
	}

	// Ensure the target verse is rendered when jumping.
	$: if (jumpTargetVerse > 0 && chapter && pages.length > 0) {
		const targetInfo = chapter.verses.find((v) => v.verse === jumpTargetVerse);
		if (targetInfo) {
			const targetIndex = pages.findIndex((p) => p.pageNumber === targetInfo.page);
			if (targetIndex >= 0) {
				visiblePageCount = Math.max(visiblePageCount, targetIndex + 1);
			}
		}
	}

	$: pages = ((): PageView[] => {
		if (hasLineData) {
			return Array.from(mushafPages.entries())
				.sort((a, b) => a[0] - b[0])
				.map(([pageNumber, lines]) => ({ pageNumber, lines }));
		}
		if (!chapter) return [];
		return Array.from(groupChapterVersesByPage(chapter).entries())
			.sort((a, b) => a[0] - b[0])
			.map(([pageNumber, verses]) => ({ pageNumber, verses }));
	})();
	$: visiblePages = pages.slice(0, visiblePageCount);
	$: hasMorePages = visiblePageCount < pages.length;

	function loadMorePages() {
		if (visiblePageCount >= pages.length) return;
		visiblePageCount = Math.min(visiblePageCount + PAGES_PER_BATCH, pages.length);
	}
</script>

<div class="obsideen-moshaf-page">
	{#if chapter && pages.length > 0}
		{#each visiblePages as page (page.pageNumber)}
			<div class="obsideen-moshaf-sheet">
				{#if page.lines}
					<MoshafPageFlow
						lines={page.lines}
						{chapter}
						{selectedVerses}
						onToggle={onToggleVerse}
					/>
				{:else if page.verses}
					<div class="obsideen-moshaf-fallback-flow">
						{#each page.verses as verse (verse.verse)}
							{@const texts = verseTexts.get(verse.verse)}
							{#if texts?.primary}
								<MoshafVerse
									{verse}
									{texts}
									{primaryMeta}
									{primaryEdition}
									selected={selectedVerses.has(verse.verse)}
									onToggle={onToggleVerse}
								/>
							{/if}
						{/each}
					</div>
				{/if}
				<div class="obsideen-moshaf-page-number">{toArabicIndicDigits(page.pageNumber)}</div>
			</div>
		{/each}
		{#if hasMorePages}
			<LazySentinel onVisible={loadMorePages} />
		{/if}
	{/if}
</div>
