<script lang="ts">
	import type { HadithBookRef, HadithBookFile, Hadith } from "../../shared/types";
	import HadithResult from "./HadithResult.svelte";

	export let bookRef: HadithBookRef;
	export let bookData: HadithBookFile;
	export let onBack: () => void;
	export let onCopy: (hadith: Hadith) => void;
	export let onInsert: (hadith: Hadith) => void;

	let chapterFilter: number | "all" = "all";
	let query = "";

	$: chapterMap = new Map(bookData.chapters.map((c) => [c.id, c]));
	$: filteredHadiths = ((): Hadith[] => {
		let list = bookData.hadiths;
		if (chapterFilter !== "all") {
			list = list.filter((h) => h.chapterId === chapterFilter);
		}
		if (query.trim()) {
			const q = query.trim().toLowerCase();
			list = list.filter((h) => {
				const en = `${h.english.narrator} ${h.english.text}`.toLowerCase();
				const ar = h.arabic.toLowerCase();
				return en.includes(q) || ar.includes(q);
			});
		}
		return list;
	})();

	function chapterName(chapterId: number): string {
		const ch = chapterMap.get(chapterId);
		return ch ? ch.english : `Chapter ${chapterId}`;
	}
</script>

<div class="obsideen-hadith-book">
	<div class="obsideen-hadith-book-header">
		<button class="obsideen-nav-btn" on:click={onBack}>‹ Back to books</button>
		<div class="obsideen-hadith-book-title">{bookRef.englishTitle}</div>
		<div class="obsideen-hadith-book-subtitle">{bookRef.arabicTitle}</div>
		<div class="obsideen-hadith-book-meta">{bookRef.englishAuthor} · {bookRef.length} hadiths</div>
	</div>

	<div class="obsideen-hadith-book-filters">
		<select class="obsideen-hadith-chapter-select" bind:value={chapterFilter}>
			<option value="all">All chapters</option>
			{#each bookData.chapters as chapter (chapter.id)}
				<option value={chapter.id}>{chapter.english}</option>
			{/each}
		</select>

		<input
			class="obsideen-hadith-query"
			type="text"
			placeholder="Filter hadiths in this book…"
			bind:value={query}
		/>
	</div>

	<div class="obsideen-hadith-book-results">
		{#if filteredHadiths.length === 0}
			<div class="obsideen-empty">No hadiths match the current filter.</div>
		{:else}
			{#each filteredHadiths as hadith (hadith.id)}
				<HadithResult
					{hadith}
					{bookRef}
					chapter={chapterMap.get(hadith.chapterId)}
					onCopy={onCopy}
					onInsert={onInsert}
				/>
			{/each}
		{/if}
	</div>
</div>
