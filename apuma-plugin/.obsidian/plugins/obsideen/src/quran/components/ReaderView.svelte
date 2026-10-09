<script lang="ts">
	import type { App, Notice } from "obsidian";
	import type {
		QuranInfo,
		EditionsCatalog,
		ChapterInfo,
		VerseText,
		ReaderSettings,
		EditionMeta,
		MushafLineData,
		PageCatalog
	} from "../../shared/types";
	import {
		loadQuranInfo,
		loadEditionsCatalog,
		loadPageCatalog,
		loadTranslation,
		buildVerseMap,
		getEditionMeta,
		listEditions,
		isArabicEdition,
		loadLineByLineText,
		buildMushafLineMap,
		groupMushafLinesByPage
	} from "../data-loader";
	import { formatVersesForInsert } from "../utils/format";
	import { tick } from "svelte";
	import Toolbar from "./Toolbar.svelte";
	import SurahHeader from "./SurahHeader.svelte";
	import Controls from "./Controls.svelte";
	import MoshafMode from "./MoshafMode.svelte";
	import TranslationMode from "./TranslationMode.svelte";
	import QcfMode from "./QcfMode.svelte";

	export let app: App;
	export let manifestDir: string;
	export let settings: ReaderSettings;
	export let onSettingsChange: (settings: ReaderSettings) => void;

	let quranInfo: QuranInfo | null = null;
	let catalog: EditionsCatalog | null = null;
	let pageCatalog: PageCatalog | null = null;
	let currentSurah = 1;
	let primaryEdition = settings.primaryEdition;
	let secondaryEdition = settings.secondaryEdition;
	let readerMode: "moshaf" | "translation" | "qcf" = settings.readerMode;
	let primaryMap = new Map<string, string>();
	let secondaryMap = new Map<string, string>();
	let selectedVerses = new Set<number>();
	let verseTexts = new Map<number, VerseText>();
	let versesContainer: HTMLDivElement;
	let lineTexts = new Map<string, string[]>();
	let mushafLineMap = new Map<number, MushafLineData>();
	let mushafPages = new Map<number, MushafLineData[]>();
	let jumpTargetVerse = 0;

	$: chapters = quranInfo?.chapters ?? [];
	$: chapter = chapters.find((c) => c.chapter === currentSurah);
	$: editions = listEditions(catalog);
	$: primaryMeta = getEditionMeta(catalog, primaryEdition);
	$: secondaryMeta = getEditionMeta(catalog, secondaryEdition);
	$: isMoshaf = readerMode === "moshaf";
	$: isQcf = readerMode === "qcf";

	$: {
		verseTexts = buildVerseTexts(chapter, primaryMap, secondaryMap);
		mushafLineMap = buildMushafLineMapForChapter(chapter, verseTexts, lineTexts.get(primaryEdition));
		mushafPages = groupMushafLinesByPage(mushafLineMap);
	}

	function buildMushafLineMapForChapter(
		chapter: ChapterInfo | undefined,
		vTexts: Map<number, VerseText>,
		editionLineTexts: string[] | undefined
	): Map<number, MushafLineData> {
		if (!chapter || !editionLineTexts || editionLineTexts.length === 0) {
			return new Map();
		}
		// Line-by-line mushaf layout is only meaningful for Arabic editions.
		if (!isArabicEdition(primaryMeta, primaryEdition)) {
			return new Map();
		}
		const primaryOnly = new Map<number, string>();
		for (const [verse, texts] of vTexts) {
			if (texts.primary) primaryOnly.set(verse, texts.primary);
		}
		return buildMushafLineMap(chapter, primaryOnly, editionLineTexts);
	}

	function buildVerseTexts(
		chapter: ChapterInfo | undefined,
		primary: Map<string, string>,
		secondary: Map<string, string>
	): Map<number, VerseText> {
		const result = new Map<number, VerseText>();
		if (!chapter) return result;
		for (const v of chapter.verses) {
			const key = `${chapter.chapter}:${v.verse}`;
			const primaryText = primary.get(key);
			const secondaryText = secondary.get(key);
			if (primaryText !== undefined || secondaryText !== undefined) {
				result.set(v.verse, { primary: primaryText, secondary: secondaryText });
			}
		}
		return result;
	}

	export async function initialize() {
		[quranInfo, catalog, pageCatalog] = await Promise.all([
			loadQuranInfo(app, manifestDir),
			loadEditionsCatalog(app, manifestDir),
			loadPageCatalog(app, manifestDir)
		]);
		currentSurah = 1;
		await loadEditions();
	}

	async function loadEditions() {
		const primaryData = await loadTranslation(
			app,
			manifestDir,
			settings.externalDataPath,
			primaryEdition
		);
		const secondaryData = await loadTranslation(
			app,
			manifestDir,
			settings.externalDataPath,
			secondaryEdition
		);
		primaryMap = buildVerseMap(primaryData);
		secondaryMap = buildVerseMap(secondaryData);
		await ensureLineByLineLoaded(primaryEdition);
	}

	async function ensureLineByLineLoaded(name: string) {
		if (lineTexts.has(name)) return;
		const texts = await loadLineByLineText(app, manifestDir, settings.externalDataPath, name);
		if (texts) {
			lineTexts = new Map(lineTexts);
			lineTexts.set(name, texts);
		}
	}

	async function changeSurah(surah: number) {
		const max = chapters.length;
		let next = surah;
		if (next < 1) next = 1;
		if (next > max) next = max;
		if (next === currentSurah) return;
		currentSurah = next;
		selectedVerses = new Set();
	}

	async function handlePrimaryChange(name: string) {
		primaryEdition = name;
		settings = { ...settings, primaryEdition: name };
		onSettingsChange(settings);
		const [data] = await Promise.all([
			loadTranslation(app, manifestDir, settings.externalDataPath, name),
			ensureLineByLineLoaded(name)
		]);
		primaryMap = buildVerseMap(data);
	}

	async function handleSecondaryChange(name: string) {
		secondaryEdition = name;
		settings = { ...settings, secondaryEdition: name };
		onSettingsChange(settings);
		const data = await loadTranslation(app, manifestDir, settings.externalDataPath, name);
		secondaryMap = buildVerseMap(data);
	}

	function toggleMode() {
		if (readerMode === "moshaf") {
			readerMode = "qcf";
		} else if (readerMode === "qcf") {
			readerMode = "translation";
		} else {
			readerMode = "moshaf";
		}
		settings = { ...settings, readerMode };
		onSettingsChange(settings);
	}

	function toggleVerse(verse: number) {
		const next = new Set(selectedVerses);
		if (next.has(verse)) next.delete(verse);
		else next.add(verse);
		selectedVerses = next;
	}

	function selectAll() {
		const next = new Set<number>();
		if (chapter) {
			for (const v of chapter.verses) next.add(v.verse);
		}
		selectedVerses = next;
	}

	function clearSelection() {
		selectedVerses = new Set();
	}

	async function jumpToVerse(num: number) {
		if (!chapter) return;
		let target = num;
		if (target < 1) target = 1;
		if (target > chapter.verses.length) target = chapter.verses.length;

		// Ask the active reader mode to render the page containing the target verse.
		jumpTargetVerse = target;
		await tick();

		const selector = isMoshaf
			? `.obsideen-moshaf-verse-flow[data-verse="${target}"]`
			: `.obsideen-verse[data-verse="${target}"]`;

		// Give async modes (e.g. QCF) a moment to load data before looking for the element.
		let el = versesContainer?.querySelector<HTMLElement>(selector);
		let attempts = 0;
		while (!el && attempts < 30) {
			await new Promise((r) => setTimeout(r, 100));
			el = versesContainer?.querySelector<HTMLElement>(selector);
			attempts++;
		}

		if (el) {
			el.scrollIntoView({ behavior: "smooth", block: "start" });
			el.classList.add("obsideen-highlight");
			setTimeout(() => el!.classList.remove("obsideen-highlight"), 1500);
		}

		jumpTargetVerse = 0;
	}

	function getSelectedSorted(): number[] {
		return Array.from(selectedVerses).sort((a, b) => a - b);
	}

	function buildInsertText(): string {
		return formatVersesForInsert(
			chapter,
			getSelectedSorted(),
			verseTexts,
			primaryMeta,
			secondaryMeta,
			settings.insertFormat
		);
	}

	export async function copySelectedVerses() {
		const text = buildInsertText();
		if (!text) {
			new Notice("No verses selected.");
			return;
		}
		await navigator.clipboard.writeText(text);
		new Notice("Selected verses copied to clipboard.");
	}

	export async function insertSelectedVerses() {
		const text = buildInsertText();
		if (!text) {
			new Notice("No verses selected.");
			return;
		}

		const activeFile = app.workspace.getActiveFile();
		if (!activeFile) {
			new Notice("No active note to insert into.");
			return;
		}

		const editor = app.workspace.activeEditor?.editor;
		if (editor) {
			editor.replaceSelection(text);
			new Notice("Verses inserted into active note.");
		} else {
			const current = await app.vault.read(activeFile);
			await app.vault.modify(activeFile, current + "\n\n" + text);
			new Notice("Verses appended to active note.");
		}
	}
</script>

<div class="obsideen-reader" class:obsideen-moshaf={isMoshaf || isQcf}>
	<Toolbar
		{chapters}
		{currentSurah}
		{readerMode}
		onChangeSurah={changeSurah}
		onJumpToVerse={jumpToVerse}
		onToggleMode={toggleMode}
	/>

	<SurahHeader {chapter} />

	{#if readerMode === "translation"}
		<Controls
			{editions}
			{primaryEdition}
			{secondaryEdition}
			onPrimaryChange={handlePrimaryChange}
			onSecondaryChange={handleSecondaryChange}
		/>
	{/if}

	<div class="obsideen-verses" bind:this={versesContainer}>
		{#if !chapter}
			<div class="obsideen-empty">No chapter data.</div>
		{:else if isQcf}
			<QcfMode {chapter} {pageCatalog} {app} {manifestDir} {jumpTargetVerse} />
		{:else if verseTexts.size === 0}
			<div class="obsideen-loading">Loading verses…</div>
		{:else if isMoshaf}
			<MoshafMode
				{chapter}
				{verseTexts}
				{primaryMeta}
				{primaryEdition}
				{selectedVerses}
				{mushafPages}
				onToggleVerse={toggleVerse}
				{jumpTargetVerse}
			/>
		{:else}
			<TranslationMode
				{chapter}
				{verseTexts}
				{primaryMeta}
				{primaryEdition}
				{jumpTargetVerse}
			/>
		{/if}
	</div>
</div>
