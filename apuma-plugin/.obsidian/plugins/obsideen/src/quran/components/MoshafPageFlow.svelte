<script lang="ts">
	import type { MushafLineData, ChapterInfo } from "../../shared/types";
import { toArabicIndicDigits } from "../../shared/utils/arabic";
import { isPartialMushafLine, isBismillahLine } from "../utils/mushaf";
	import { onMount, afterUpdate } from "svelte";

	export let lines: MushafLineData[];
	export let chapter: ChapterInfo | undefined;
	export let selectedVerses: Set<number>;
	export let onToggle: (verse: number) => void;

	let flowEl: HTMLDivElement;

	function toggle(verse: number) {
		onToggle(verse);
	}

	function isSelected(verse: number): boolean {
		return selectedVerses.has(verse);
	}

	function isSajdaVerse(verse: number): boolean {
		return chapter?.verses.some((v) => v.verse === verse && v.sajda) ?? false;
	}

	function verseText(line: MushafLineData): string {
		return line.segments.map((s) => s.text).join("");
	}

	function endingVerse(line: MushafLineData): number | undefined {
		for (let i = line.segments.length - 1; i >= 0; i--) {
			if (line.segments[i].isEnd) return line.segments[i].verse;
		}
		return undefined;
	}

	function spaceCount(text: string): number {
		return (text.match(/\s+/g) || []).length;
	}

	function fitLines() {
		if (!flowEl || lines.length === 0) return;
		const containerWidth = flowEl.clientWidth;
		const lineEls = flowEl.querySelectorAll<HTMLElement>(".obsideen-moshaf-verse-flow");
		const pageNumber = lines[0].pageNumber;
		const lineCount = lines.length;

		for (let i = 0; i < lineEls.length; i++) {
			const el = lineEls[i];
			el.style.wordSpacing = "";
			el.classList.remove("partial");

			const text = el.textContent || "";
			const naturalWidth = el.scrollWidth;
			const spaces = spaceCount(text);
			const fillRatio = naturalWidth / containerWidth;

			// Quran.com explicitly centers some pages/short lines of the Madani
			// Mushaf (e.g. the final ayah of a surah). Honor that first.
			const quranComPartial = isPartialMushafLine(pageNumber, i, lineCount);
			const bismillahLine = isBismillahLine(text);
			if (quranComPartial || bismillahLine) {
				el.classList.add("partial");
				continue;
			}

			// Already filling the line — nothing to do.
			if (fillRatio >= 0.97) continue;

			// If the line is too short or has no word gaps, treat it as a
			// partial Mushaf line and center it (like Quran.com does).
			if (spaces <= 1 || fillRatio < 0.55) {
				el.classList.add("partial");
				continue;
			}

			// Distribute the leftover width as extra word spacing.
			const leftover = containerWidth - naturalWidth;
			const extraPerGap = leftover / spaces;
			const maxExtra = containerWidth * 0.08;
			if (extraPerGap <= maxExtra) {
				el.style.wordSpacing = `${Math.max(0, extraPerGap)}px`;
			} else {
				el.classList.add("partial");
			}
		}
	}

	afterUpdate(() => {
		// Wait for fonts/layout to settle before measuring.
		document.fonts.ready.then(fitLines);
	});

	onMount(() => {
		document.fonts.ready.then(fitLines);
		const ro = new ResizeObserver(() => fitLines());
		if (flowEl) ro.observe(flowEl);
		return () => ro.disconnect();
	});
</script>

<div class="obsideen-moshaf-page-flow" bind:this={flowEl}>
	{#each lines as line, lineIndex (line.lineNumber)}
		{@const text = verseText(line)}
		{@const endVerse = endingVerse(line)}
		{@const verse = endVerse ?? line.segments[line.segments.length - 1]?.verse ?? 0}
		{@const selected = isSelected(verse)}
		<span
			class="obsideen-moshaf-verse-flow"
			class:selected
			data-verse={verse}
			on:click|stopPropagation={() => toggle(verse)}
			role="button"
			tabindex="0"
			title={`Verse ${verse}`}
		>
			{text}
			{#if endVerse}
				<span
					class="obsideen-moshaf-end"
					class:sajda={isSajdaVerse(endVerse)}
					title={`Verse ${endVerse}`}
					on:click|stopPropagation={() => toggle(endVerse)}
					role="button"
					tabindex="0"
				>
					<span class="obsideen-moshaf-marker">
						<span class="obsideen-moshaf-number">{toArabicIndicDigits(endVerse)}</span>
					</span>
					{#if isSajdaVerse(endVerse)}
						<span class="obsideen-moshaf-sajda">۩</span>
					{/if}
				</span>
			{/if}
		</span>{#if lineIndex < lines.length - 1}{" "}{/if}
	{/each}
</div>
