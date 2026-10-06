<script lang="ts">
	import type { VerseInfo, VerseText, EditionMeta } from "../../shared/types";
import { isArabicEdition } from "../data-loader";
import { toArabicIndicDigits } from "../../shared/utils/arabic";

	export let verse: VerseInfo;
	export let texts: VerseText;
	export let primaryMeta: EditionMeta | undefined;
	export let primaryEdition: string;
	export let selected: boolean;
	export let onToggle: (verse: number) => void;

	function toggle() {
		onToggle(verse.verse);
	}

	$: primaryIsArabic = isArabicEdition(primaryMeta, primaryEdition);
	$: verseNumber = toArabicIndicDigits(verse.verse);
</script>

<span
	class="obsideen-moshaf-verse"
	class:selected
	class:sajda={verse.sajda}
	on:click|stopPropagation={toggle}
	role="button"
	tabindex="0"
>
	<span class="obsideen-moshaf-text" class:arabic={primaryIsArabic}>
		{texts.primary ?? ""}
	</span>{"\u00A0"}<span
		class="obsideen-moshaf-end"
		title={`Verse ${verse.verse}${verse.sajda ? " — verse of prostration" : ""}`}
	>
		<span class="obsideen-moshaf-marker">
			<span class="obsideen-moshaf-number">{verseNumber}</span>
		</span>
		{#if verse.sajda}
			<span class="obsideen-moshaf-sajda">۩</span>
		{/if}
	</span>
</span>
