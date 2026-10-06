<script lang="ts">
	import type { ChapterInfo, VerseInfo, VerseText, EditionMeta, MushafLineData } from "../../shared/types";
import { toArabicIndicDigits } from "../../shared/utils/arabic";
import { groupChapterVersesByPage } from "../data-loader";
	import MoshafVerse from "./MoshafVerse.svelte";
	import MoshafPageFlow from "./MoshafPageFlow.svelte";

	interface PageView {
		pageNumber: number;
		lines?: MushafLineData[];
		verses?: VerseInfo[];
	}

	export let chapter: ChapterInfo | undefined;
	export let verseTexts: Map<number, VerseText>;
	export let primaryMeta: EditionMeta | undefined;
	export let primaryEdition: string;
	export let selectedVerses: Set<number>;
	export let mushafPages: Map<number, MushafLineData[]>;
	export let onToggleVerse: (verse: number) => void;

	$: hasLineData = mushafPages.size > 0;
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
</script>

<div class="obsideen-moshaf-page">
	{#if chapter && pages.length > 0}
		{#each pages as page (page.pageNumber)}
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
	{/if}
</div>
