<script lang="ts">
	import type { ChapterInfo } from "../types";

	export let chapter: ChapterInfo | undefined;
</script>

{#if chapter}
	<div class="apuma-header">
		<div class="apuma-header-arabic">{chapter.arabicname}</div>
		<div class="apuma-header-english">{chapter.englishname}</div>
		<div class="apuma-header-meta">
			<span>{chapter.revelation}</span>
			<span>• {chapter.verses.length} verses</span>
			<span>• Surah {chapter.chapter}</span>
		</div>
	</div>
	{#if chapter.chapter !== 9}
		<div class="apuma-bismillah">
			<span>بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</span>
		</div>
	{/if}
{/if}
