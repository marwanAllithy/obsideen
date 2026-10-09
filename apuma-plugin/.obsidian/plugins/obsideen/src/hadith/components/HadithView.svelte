<script lang="ts">
	import type { App, Notice } from "obsidian";
	import type {
		Hadith,
		HadithBookRef,
		HadithBookFile,
		HadithChapter,
		ReaderSettings
	} from "../../shared/types";
	import {
		discoverHadithBooks,
		loadHadithBook,
		matchesHadith,
		formatHadithForInsert,
		getHadithDataPath,
		getHadithBasePath
	} from "../loader";
	import HadithBookList from "./HadithBookList.svelte";
	import HadithBookView from "./HadithBookView.svelte";
	import HadithResult from "./HadithResult.svelte";
	import LazySentinel from "../../shared/components/LazySentinel.svelte";

	export let app: App;
	export let manifestDir: string;
	export let settings: ReaderSettings;

	$: basePath = getHadithDataPath(settings.hadithDataPath, manifestDir);
	$: bundledPath = getHadithBasePath(manifestDir);

	let books: HadithBookRef[] = [];
	let status = "";
	let error = "";
	let activeView: "books" | "book" | "search" = "books";
	let selectedBook: HadithBookRef | null = null;
	let bookData: HadithBookFile | null = null;
	let bookCache = new Map<number, HadithBookFile>();
	let query = "";
	let searchIn: "english" | "arabic" | "both" = "both";
	let searching = false;
	let searchResults: {
		hadith: Hadith;
		bookRef: HadithBookRef;
		chapter: HadithChapter | undefined;
	}[] = [];

	const MAX_RESULTS = 200;
	const HADITHS_PER_BATCH = 20;

	let visibleSearchCount = HADITHS_PER_BATCH;

	$: visibleSearchResults = searchResults.slice(0, visibleSearchCount);
	$: hasMoreSearchResults = visibleSearchCount < searchResults.length;

	export async function initialize() {
		await refreshBooks();
	}

	// Reload books when the configured data path changes.
	$: if (basePath) {
		void refreshBooks();
	}

	async function refreshBooks() {
		status = "Loading books…";
		error = "";
		const result = await discoverHadithBooks(app, basePath, manifestDir);
		books = result.books;
		if (result.effectivePath) {
			basePath = result.effectivePath;
		}
		if (result.error) {
			error = result.error;
			status = result.usedFallback
				? `Loaded ${books.length} book${books.length === 1 ? "" : "s"} from bundled data.`
				: "";
		} else if (books.length === 0) {
			status = "";
			error = `No hadith books found at ${basePath}. Using bundled path: ${bundledPath}. You can override it in settings.`;
		} else {
			status = `Loaded ${books.length} book${books.length === 1 ? "" : "s"}.`;
		}
	}

	async function openBook(ref: HadithBookRef) {
		selectedBook = ref;
		activeView = "book";
		bookData = await ensureBookLoaded(ref);
	}

	function backToBooks() {
		activeView = "books";
		selectedBook = null;
		bookData = null;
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
		if (books.length === 0) {
			new Notice("No hadith books loaded to search.");
			return;
		}
		activeView = "search";
		searching = true;
		searchResults = [];
		visibleSearchCount = HADITHS_PER_BATCH;
		status = "Searching…";
		error = "";

		try {
			for (const ref of books) {
				const data = await ensureBookLoaded(ref);
				if (!data) continue;
				const chapterMap = new Map(data.chapters.map((c) => [c.id, c]));
				for (const hadith of data.hadiths) {
					if (matchesHadith(hadith, query, searchIn)) {
						searchResults = [
							...searchResults,
							{
								hadith,
								bookRef: ref,
								chapter: chapterMap.get(hadith.chapterId)
							}
						];
						if (searchResults.length >= MAX_RESULTS) {
							status = `Showing first ${MAX_RESULTS} results.`;
							searching = false;
							return;
						}
					}
				}
			}
			status = `Found ${searchResults.length} result${searchResults.length === 1 ? "" : "s"}.`;
		} finally {
			searching = false;
		}
	}

	function handleKeyDown(event: KeyboardEvent) {
		if (event.key === "Enter" && !searching) {
			performSearch();
		}
	}

	function loadMoreSearchResults() {
		if (visibleSearchCount >= searchResults.length) return;
		visibleSearchCount = Math.min(visibleSearchCount + HADITHS_PER_BATCH, searchResults.length);
	}

	function getBookRefById(id: number): HadithBookRef | undefined {
		return books.find((b) => b.id === id);
	}

	function getChapterForHadith(hadith: Hadith): HadithChapter | undefined {
		const data = bookCache.get(hadith.bookId);
		return data?.chapters.find((c) => c.id === hadith.chapterId);
	}

	function copyHadith(hadith: Hadith) {
		const ref = getBookRefById(hadith.bookId);
		if (!ref) return;
		const chapter = getChapterForHadith(hadith);
		const text = formatHadithForInsert(hadith, ref, chapter, settings.insertFormat);
		navigator.clipboard.writeText(text);
		new Notice("Hadith copied to clipboard.");
	}

	async function insertHadith(hadith: Hadith) {
		const ref = getBookRefById(hadith.bookId);
		if (!ref) return;
		const chapter = getChapterForHadith(hadith);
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

<div class="obsideen-hadith-search">
	<div class="obsideen-hadith-toolbar">
		{#if activeView !== "books"}
			<button class="obsideen-nav-btn" on:click={backToBooks}>‹ Books</button>
		{/if}

		<input
			class="obsideen-hadith-query"
			type="text"
			placeholder="Search hadith in Arabic or English…"
			bind:value={query}
			on:keydown={handleKeyDown}
		/>

		<select class="obsideen-hadith-language" bind:value={searchIn}>
			<option value="both">Arabic & English</option>
			<option value="english">English only</option>
			<option value="arabic">Arabic only</option>
		</select>

		<button class="obsideen-action-btn mod-cta" on:click={performSearch} disabled={searching}>
			{searching ? "Searching…" : "Search"}
		</button>

		<button class="obsideen-nav-btn" on:click={refreshBooks} title="Reload books from disk">
			Reload
		</button>
	</div>

	{#if status}
		<div class="obsideen-hadith-status">{status}</div>
	{/if}

	{#if error}
		<div class="obsideen-hadith-error">
			<div>{error}</div>
			<div class="obsideen-hadith-path">Resolved path: {basePath}</div>
		</div>
	{/if}

	<div class="obsideen-hadith-results">
		{#if activeView === "books"}
			<HadithBookList {books} onOpen={openBook} />
		{:else if activeView === "book" && selectedBook && bookData}
			<HadithBookView
				bookRef={selectedBook}
				{bookData}
				onBack={backToBooks}
				onCopy={copyHadith}
				onInsert={insertHadith}
			/>
		{:else if activeView === "search"}
			{#if searching}
				<div class="obsideen-loading">Searching…</div>
			{:else if searchResults.length === 0}
				<div class="obsideen-empty">No hadiths matched your search.</div>
			{:else}
				{#each visibleSearchResults as result (result.hadith.id)}
					<HadithResult
						hadith={result.hadith}
						bookRef={result.bookRef}
						chapter={result.chapter}
						onCopy={copyHadith}
						onInsert={insertHadith}
					/>
				{/each}
				{#if hasMoreSearchResults}
					<LazySentinel onVisible={loadMoreSearchResults} />
				{/if}
			{/if}
		{/if}
	</div>
</div>
