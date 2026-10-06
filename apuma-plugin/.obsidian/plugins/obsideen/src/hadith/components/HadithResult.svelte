<script lang="ts">
	import type { Hadith, HadithBookRef, HadithChapter } from "../../shared/types";

	export let hadith: Hadith;
	export let bookRef: HadithBookRef;
	export let chapter: HadithChapter | undefined;
	export let onCopy: (hadith: Hadith) => void;
	export let onInsert: (hadith: Hadith) => void;

	function handleCopy() {
		onCopy(hadith);
	}

	function handleInsert() {
		onInsert(hadith);
	}
</script>

<div class="obsideen-hadith-result">
	<div class="obsideen-hadith-header">
		<div class="obsideen-hadith-title">
			{bookRef.englishTitle}
			{#if chapter}
				— {chapter.english}
			{/if}
		</div>
		<div class="obsideen-hadith-ref">
			Hadith {hadith.idInBook} · {bookRef.arabicTitle}
		</div>
	</div>

	{#if hadith.english.narrator}
		<div class="obsideen-hadith-narrator">{hadith.english.narrator}</div>
	{/if}

	<div class="obsideen-hadith-arabic">{hadith.arabic}</div>

	<div class="obsideen-hadith-english">{hadith.english.text}</div>

	<div class="obsideen-hadith-actions">
		<button class="obsideen-action-btn" on:click={handleCopy}>Copy</button>
		<button class="obsideen-action-btn mod-cta" on:click={handleInsert}>Insert</button>
	</div>
</div>
