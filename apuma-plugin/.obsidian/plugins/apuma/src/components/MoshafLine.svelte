<script lang="ts">
	import type { MushafLineData, ChapterInfo } from "../types";
	import { toArabicIndicDigits } from "../utils/format";

	export let line: MushafLineData;
	export let chapter: ChapterInfo | undefined;
	export let selectedVerses: Set<number>;
	export let onToggle: (verse: number) => void;

	function toggle(verse: number) {
		onToggle(verse);
	}

	function getSelectedState(verse: number): boolean {
		return selectedVerses.has(verse);
	}

	function isVerseStart(segmentIndex: number): boolean {
		if (segmentIndex === 0) return true;
		return line.segments[segmentIndex].verse !== line.segments[segmentIndex - 1].verse;
	}

	function isSajdaVerse(verse: number): boolean {
		return chapter?.verses.some((v) => v.verse === verse && v.sajda) ?? false;
	}

	function splitWords(text: string): string[] {
		return text.split(/\s+/).filter((w) => w.length > 0);
	}
</script>

<div class="apuma-moshaf-line" data-line={line.lineNumber} data-page={line.pageNumber}>
	{#each line.segments as segment, segIndex (segIndex)}
		{@const words = splitWords(segment.text)}
		{@const isSelected = getSelectedState(segment.verse)}
		{#each words as word, wordIndex (wordIndex)}
			{@const isLastWord = wordIndex === words.length - 1}
			{@const showMarker = segment.isEnd && isLastWord}
			{#if wordIndex > 0}{" "}{/if}
			<span
				class="apuma-moshaf-word"
				class:start={isVerseStart(segIndex) && wordIndex === 0}
				class:end={showMarker}
				class:selected={isSelected}
				data-verse={segment.verse}
				on:click|stopPropagation={() => toggle(segment.verse)}
				role="button"
				tabindex="0"
				title={`Verse ${segment.verse}`}
			>
				{word}{#if showMarker}<span
						class="apuma-moshaf-end"
						class:sajda={isSajdaVerse(segment.verse)}
						title={`Verse ${segment.verse}`}
						on:click|stopPropagation={() => toggle(segment.verse)}
						role="button"
						tabindex="0"
					>
						<span class="apuma-moshaf-marker">
							<span class="apuma-moshaf-number">{toArabicIndicDigits(segment.verse)}</span>
						</span>
						{#if isSajdaVerse(segment.verse)}
							<span class="apuma-moshaf-sajda">۩</span>
						{/if}
					</span>{/if}
			</span>
		{/each}
	{/each}
</div>
