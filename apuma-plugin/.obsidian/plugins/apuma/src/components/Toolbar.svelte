<script lang="ts">
	import type { ChapterInfo } from "../types";

	export let chapters: ChapterInfo[];
	export let currentSurah: number;
	export let readerMode: "moshaf" | "translation" | "qcf";
	export let onChangeSurah: (surah: number) => void;
	export let onJumpToVerse: (verse: number) => void;
	export let onToggleMode: () => void;

	let jumpValue = "";

	function handleSurahChange(event: Event) {
		const target = event.target as HTMLSelectElement;
		onChangeSurah(parseInt(target.value, 10));
	}

	function handleJump() {
		const num = parseInt(jumpValue, 10);
		if (num) onJumpToVerse(num);
	}

	function handleKeyDown(event: KeyboardEvent) {
		if (event.key === "Enter") handleJump();
	}

	function prev() {
		onChangeSurah(currentSurah - 1);
	}

	function next() {
		onChangeSurah(currentSurah + 1);
	}
</script>

<div class="apuma-toolbar">
	<button class="apuma-nav-btn" on:click={prev}>‹ Prev</button>

	<select class="apuma-surah-select" value={currentSurah} on:change={handleSurahChange}>
		{#each chapters as ch}
			<option value={ch.chapter}>{ch.chapter}. {ch.englishname} — {ch.arabicname}</option>
		{/each}
	</select>

	<button class="apuma-nav-btn" on:click={next}>Next ›</button>

	<input
		class="apuma-jump-input"
		type="number"
		min="1"
		placeholder="Verse"
		bind:value={jumpValue}
		on:keydown={handleKeyDown}
	/>
	<button class="apuma-nav-btn" on:click={handleJump}>Go</button>

	<button class="apuma-nav-btn" on:click={onToggleMode}>
		{#if readerMode === "moshaf"}
			QCF layout
		{:else if readerMode === "qcf"}
			With translation
		{:else}
			Moshaf only
		{/if}
	</button>
</div>
