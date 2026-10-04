<script lang="ts">
	import type { App, Notice } from "obsidian";
	import type { Hadith, HadithBookRef, HadithBookFile, HadithChapter, ReaderSettings } from "../types";
	import {
		discoverHadithBooks,
		loadHadithBook,
		matchesHadith,
		formatHadithForInsert,
		getExternalHadithPath
	} from "../hadith-loader";
	import HadithResult from "./HadithResult.svelte";

	export let app: App;
	export let settings: ReaderSettings;

	let basePath = getExternalHadithPath(settings.hadithDataPath);
	let books: HadithBookRef[] = [];
	let selectedBookIds = new Set<number>();
	let query = "";
	let searchIn: "english" | "arabic" | "both" = "both";
	let searching = false;
	let results: { hadith: Hadith; bookRef: HadithBookRef; chapter: HadithChapter | undefined }[] = [];
	let bookCache = new Map<number, HadithBookFile>();
	let status = "";

	const MAX_RESULTS = 200;

	$: allSelected = selectedBookIds.size === books.length && books.length > 0;

	export async function initialize() {
		await refreshBooks();
	}

	async function refreshBooks() {
		books = await discoverHadithBooks(app, basePath);
		selectedBookIds = new Set(books.map((b) => b.id));
		if (books.length === 0) {
			status = `No hadith books found at ${basePath}/db/by_book. Check the Hadith JSON data path in settings.`;
		}
	}

	function toggleBook(id: number) {
		const next = new Set(selectedBookIds);
		if (next.has(id)) next.delete(id);
		else next.add(id);
		selectedBookIds = next;
	}

	function toggleAll() {
		if (allSelected) {
			selectedBookIds = new Set();
		} else {
			selectedBookIds = new Set(books.map((b) => b.id));
		}
	}

	async function ensureBookLoaded(ref: HadithBookRef): Promise<HadithBookFile | null> {
		const cached = bookCache.get(ref.id);
		if (cached) return cached;
		const data = await loadHadithBook(app, basePath, ref);
		if (data) {
			bookCache.set(ref.id, data);
		}
		return data;
	}

	async function performSearch() {
		if (!query.trim()) {
			new Notice("Enter a search term.");
			return;
		}
		if (selectedBookIds.size === 0) {
			new Notice("Select at least one book to search.");
			return;
		}

		searching = true;
		results = [];
		status = "Searching…";

		try {
			const selectedBooks = books.filter((b) => selectedBookIds.has(b.id));
			let searchedCount = 0;

			for (const ref of selectedBooks) {
				status = `Loading ${ref.englishTitle}…`;
				const data = await ensureBookLoaded(ref);
				if (!data) continue;

				const chapterMap = new Map<number, HadithChapter>();
				for (const ch of data.chapters) {
					chapterMap.set(ch.id, ch);
				}

				status = `Searching ${ref.englishTitle}…`;
				for (const hadith of data.hadiths) {
					if (matchesHadith(hadith, query, searchIn)) {
						results = [
							...results,
							{
								hadith,
								bookRef: ref,
								chapter: chapterMap.get(hadith.chapterId)
							}
						];
						if (results.length >= MAX_RESULTS) {
							status = `Showing first ${MAX_RESULTS} results.`;
							searching = false;
							return;
						}
					}
				}
				searchedCount++;
			}

			status = `Found ${results.length} result${results.length === 1 ? "" : "s"}.`;
		} finally {
			searching = false;
		}
	}

	function handleKeyDown(event: KeyboardEvent) {
		if (event.key === "Enter" && !searching) {
			performSearch();
		}
	}

	function getBookRefById(id: number): HadithBookRef | undefined {
		return books.find((b) => b.id === id);
	}

	function copyHadith(hadith: Hadith) {
		const ref = getBookRefById(hadith.bookId);
		if (!ref) return;
		const data = bookCache.get(hadith.bookId);
		const chapter = data?.chapters.find((c) => c.id === hadith.chapterId);
		const text = formatHadithForInsert(hadith, ref, chapter, settings.insertFormat);
		navigator.clipboard.writeText(text);
		new Notice("Hadith copied to clipboard.");
	}

	async function insertHadith(hadith: Hadith) {
		const ref = getBookRefById(hadith.bookId);
		if (!ref) return;
		const data = bookCache.get(hadith.bookId);
		const chapter = data?.chapters.find((c) => c.id === hadith.chapterId);
		const text = formatHadithForInsert(hadith, ref, chapter, settings.insertFormat);

		const activeFile = app.workspace.getActiveFile();
		if (!activeFile) {
			new Notice("No active note to insert into.");
			return;
		}

		const editor = app.workspace.activeEditor?.editor;
		if (editor) {
			editor.replaceSelection(text);
			new Notice("Hadith inserted into active note.");
		} else {
			const current = await app.vault.read(activeFile);
			await app.vault.modify(activeFile, current + "\n\n" + text);
			new Notice("Hadith appended to active note.");
		}
	}
</script>

<div class="apuma-hadith-search">
	<div class="apuma-hadith-toolbar">
		<input
			class="apuma-hadith-query"
			type="text"
			placeholder="Search hadith in Arabic or English…"
			bind:value={query}
			on:keydown={handleKeyDown}
		/>

		<select class="apuma-hadith-language" bind:value={searchIn}>
			<option value="both">Arabic & English</option>
			<option value="english">English only</option>
			<option value="arabic">Arabic only</option>
		</select>

		<button class="apuma-action-btn mod-cta" on:click={performSearch} disabled={searching}>
			{searching ? "Searching…" : "Search"}
		</button>
	</div>

	<div class="apuma-hadith-book-selector">
		<div class="apuma-hadith-book-header">
			<label class="apuma-hadith-check-all">
				<input type="checkbox" checked={allSelected} on:change={toggleAll} />
				<span>Select all books</span>
			</label>
			<span class="apuma-hadith-book-count">{selectedBookIds.size} selected</span>
		</div>
		<div class="apuma-hadith-book-list">
			{#each books as book}
				<label class="apuma-hadith-book-item">
					<input
						type="checkbox"
						checked={selectedBookIds.has(book.id)}
						on:change={() => toggleBook(book.id)}
					/>
					<span class="apuma-hadith-book-title">{book.englishTitle}</span>
					<span class="apuma-hadith-book-meta">{book.length} hadiths</span>
				</label>
			{/each}
		</div>
	</div>

	{#if status}
		<div class="apuma-hadith-status">{status}</div>
	{/if}

	<div class="apuma-hadith-results">
		{#each results as result (result.hadith.id)}
			<HadithResult
				hadith={result.hadith}
				bookRef={result.bookRef}
				chapter={result.chapter}
				onCopy={copyHadith}
				onInsert={insertHadith}
			/>
		{/each}
	</div>
</div>
