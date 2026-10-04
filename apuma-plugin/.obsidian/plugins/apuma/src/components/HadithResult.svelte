<script lang="ts">
	import type { Hadith, HadithBookRef, HadithChapter } from "../types";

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

<div class="apuma-hadith-result">
	<div class="apuma-hadith-header">
		<div class="apuma-hadith-title">
			{bookRef.englishTitle}
			{#if chapter}
				— {chapter.english}
			{/if}
		</div>
		<div class="apuma-hadith-ref">
			Hadith {hadith.idInBook} · {bookRef.arabicTitle}
		</div>
	</div>

	{#if hadith.english.narrator}
		<div class="apuma-hadith-narrator">{hadith.english.narrator}</div>
	{/if}

	<div class="apuma-hadith-arabic">{hadith.arabic}</div>

	<div class="apuma-hadith-english">{hadith.english.text}</div>

	<div class="apuma-hadith-actions">
		<button class="apuma-action-btn" on:click={handleCopy}>Copy</button>
		<button class="apuma-action-btn mod-cta" on:click={handleInsert}>Insert</button>
	</div>
</div>
