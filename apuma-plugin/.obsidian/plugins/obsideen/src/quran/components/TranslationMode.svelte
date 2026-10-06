<script lang="ts">
	import type { ChapterInfo, VerseText, EditionMeta } from "../../shared/types";
	import Verse from "./Verse.svelte";

	export let chapter: ChapterInfo | undefined;
	export let verseTexts: Map<number, VerseText>;
	export let primaryMeta: EditionMeta | undefined;
	export let primaryEdition: string;
</script>

<div class="obsideen-translation-list">
	{#if chapter}
		{#each chapter.verses as verse}
			{@const texts = verseTexts.get(verse.verse)}
			{#if texts && (texts.primary || texts.secondary)}
				<Verse
					{verse}
					{texts}
					{primaryMeta}
					{primaryEdition}
					showTranslation={true}
				/>
			{/if}
		{/each}
	{/if}
</div>
