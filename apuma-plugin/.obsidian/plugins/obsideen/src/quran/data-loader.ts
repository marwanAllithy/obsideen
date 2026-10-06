import { requestUrl, type App } from "obsidian";
import type {
	QuranInfo,
	EditionsCatalog,
	EditionMeta,
	QuranEditionData,
	ChapterInfo,
	VerseInfo,
	VerseKey,
	PageCatalog,
	PageReference,
	QuranWord,
	QcfLineData,
	QcfPageData,
	MushafLineData,
	MushafLineSegment
} from "../shared/types";
import { readJsonFile } from "../shared/utils/file";

export const BUNDLED_EDITIONS = [
	"ara-quransimple",
	"ara-quranuthmanihaf",
	"eng-mustafakhattaba",
	"eng-abdullahyusufal",
	"eng-abdelhaleem"
];

export function getDataPath(manifestDir: string, filename: string): string {
	return `${manifestDir}/data/${filename}`;
}

export async function loadQuranInfo(app: App, manifestDir: string): Promise<QuranInfo | null> {
	return readJsonFile<QuranInfo>(app, getDataPath(manifestDir, "info.json"));
}

export async function loadEditionsCatalog(
	app: App,
	manifestDir: string
): Promise<EditionsCatalog | null> {
	return readJsonFile<EditionsCatalog>(app, getDataPath(manifestDir, "editions.json"));
}

export async function loadPageCatalog(app: App, manifestDir: string): Promise<PageCatalog | null> {
	return readJsonFile<PageCatalog>(app, getDataPath(manifestDir, "pages.json"));
}

export async function loadBundledTranslation(
	app: App,
	manifestDir: string,
	editionName: string
): Promise<QuranEditionData | null> {
	if (!BUNDLED_EDITIONS.includes(editionName)) return null;
	return readJsonFile<QuranEditionData>(
		app,
		getDataPath(manifestDir, `translations/${editionName}.json`)
	);
}

export async function loadExternalTranslation(
	app: App,
	externalDataPath: string,
	editionName: string
): Promise<QuranEditionData | null> {
	if (!externalDataPath) return null;
	const minPath = `${externalDataPath}/editions/${editionName}.min.json`;
	const fullPath = `${externalDataPath}/editions/${editionName}.json`;
	return (await readJsonFile<QuranEditionData>(app, minPath)) ??
		(await readJsonFile<QuranEditionData>(app, fullPath));
}

export async function loadTranslation(
	app: App,
	manifestDir: string,
	externalDataPath: string,
	editionName: string
): Promise<QuranEditionData | null> {
	return (
		(await loadBundledTranslation(app, manifestDir, editionName)) ??
		(await loadExternalTranslation(app, externalDataPath, editionName))
	);
}

export function buildVerseMap(data: QuranEditionData | null): Map<string, string> {
	const map = new Map<string, string>();
	if (!data) return map;
	for (const item of data.quran) {
		map.set(`${item.chapter}:${item.verse}`, item.text);
	}
	return map;
}

export function getEditionMeta(
	catalog: EditionsCatalog | null,
	editionName: string
): EditionMeta | undefined {
	if (!catalog) return undefined;
	return Object.values(catalog).find((m) => m.name === editionName);
}

export function listEditions(catalog: EditionsCatalog | null): EditionMeta[] {
	if (!catalog) return [];
	const bundled = new Set(BUNDLED_EDITIONS);
	const all = Object.values(catalog).filter((m) => m.name);
	return [
		...all.filter((m) => bundled.has(m.name)),
		...all.filter((m) => !bundled.has(m.name))
	];
}

export function isArabicEdition(meta: EditionMeta | undefined, editionName: string): boolean {
	return meta?.language === "Arabic" || editionName.startsWith("ara-");
}

async function readLineByLineFile(app: App, path: string): Promise<string[] | null> {
	try {
		const content = await app.vault.adapter.read(path);
		if (!content) return null;
		// The line-by-line files have edition metadata appended as JSON after the text.
		// The metadata object starts on its own line, so look for a newline followed by '{'.
		const jsonStart = content.indexOf("\n{");
		const textPart = jsonStart >= 0 ? content.slice(0, jsonStart) : content;
		return textPart
			.split("\n")
			.map((line) => line.replace(/\r$/, ""))
			.filter((line) => line.length > 0);
	} catch (e) {
		console.error("Obsideen: failed to load line-by-line text", path, e);
		return null;
	}
}

export async function loadLineByLineText(
	app: App,
	manifestDir: string,
	externalDataPath: string,
	editionName: string
): Promise<string[] | null> {
	const bundled = await readLineByLineFile(
		app,
		`${manifestDir}/data/linebyline/${editionName}.txt`
	);
	if (bundled) return bundled;
	if (!externalDataPath) return null;
	return readLineByLineFile(
		app,
		`${externalDataPath}/database/linebyline/${editionName}.txt`
	);
}

export function buildMushafLineMap(
	chapter: ChapterInfo,
	verseTexts: Map<number, string>,
	lineTexts: string[]
): Map<number, MushafLineData> {
	const result = new Map<number, MushafLineData>();
	const verses = chapter.verses;
	if (verses.length === 0) return result;

	// Map from line number to page number based on verse starts.
	const verseStartToPage = new Map<number, number>();
	for (const v of verses) {
		verseStartToPage.set(v.line, v.page);
	}

	let vIdx = 0;
	let vPos = 0;
	let currentPage = verses[0].page;
	const startLine = verses[0].line - 1;

	for (let lineIdx = startLine; lineIdx < lineTexts.length && vIdx < verses.length; lineIdx++) {
		const lineNum = lineIdx + 1;
		if (verseStartToPage.has(lineNum)) {
			currentPage = verseStartToPage.get(lineNum)!;
		}

		const lineText = lineTexts[lineIdx] ?? "";
		const segments: MushafLineSegment[] = [];
		let linePos = 0;

		while (linePos < lineText.length && vIdx < verses.length) {
			const verseNum = verses[vIdx].verse;
			const verseText = verseTexts.get(verseNum) ?? "";
			const vRem = verseText.substring(vPos);
			const lRem = lineText.substring(linePos);

			if (lRem.startsWith(vRem)) {
				// The current verse ends within this line (or exactly at the line end).
				segments.push({ text: vRem, verse: verseNum, isEnd: true });
				linePos += vRem.length;
				vIdx++;
				vPos = 0;
			} else if (vRem.startsWith(lRem)) {
				// The remainder of this line belongs to the current verse.
				segments.push({ text: lRem, verse: verseNum, isEnd: false });
				vPos += lRem.length;
				linePos = lineText.length;
			} else {
				// Mismatch between line text and verse text. This can happen if the
				// line-by-line file and the edition text diverge. Break the line as
				// a single segment so rendering can continue gracefully.
				console.error("Obsideen: mushaf line/verse mismatch", {
					chapter: chapter.chapter,
					line: lineNum,
					verse: verseNum,
					vRem: vRem.slice(0, 40),
					lRem: lRem.slice(0, 40)
				});
				segments.push({ text: lRem, verse: verseNum, isEnd: false });
				linePos = lineText.length;
			}
		}

		if (segments.length > 0) {
			result.set(lineNum, {
				lineNumber: lineNum,
				pageNumber: currentPage,
				segments
			});
		}
	}

	return result;
}

export function groupMushafLinesByPage(
	lines: Map<number, MushafLineData>
): Map<number, MushafLineData[]> {
	const pages = new Map<number, MushafLineData[]>();
	for (const line of lines.values()) {
		if (!pages.has(line.pageNumber)) pages.set(line.pageNumber, []);
		pages.get(line.pageNumber)!.push(line);
	}
	for (const pageLines of pages.values()) {
		pageLines.sort((a, b) => a.lineNumber - b.lineNumber);
	}
	return pages;
}

export function groupChapterVersesByPage(chapter: ChapterInfo): Map<number, VerseInfo[]> {
	const pages = new Map<number, VerseInfo[]>();
	for (const verse of chapter.verses) {
		if (!pages.has(verse.page)) pages.set(verse.page, []);
		pages.get(verse.page)!.push(verse);
	}
	for (const pageVerses of pages.values()) {
		pageVerses.sort((a, b) => a.verse - b.verse);
	}
	return pages;
}

export function buildPageMap(catalog: PageCatalog | null): Map<number, PageReference> {
	const map = new Map<number, PageReference>();
	if (!catalog) return map;
	for (const page of catalog.pages) {
		map.set(page.page, page);
	}
	return map;
}

export function getPageForVerse(
	catalog: PageCatalog | null,
	key: VerseKey
): PageReference | undefined {
	if (!catalog) return undefined;
	// pages.json stores verses in order, so a binary search is sufficient, but
	// a small linear scan over 604 entries is also fine and keeps the code simple.
	for (const page of catalog.pages) {
		const first = page.verses[0];
		const last = page.verses[page.verses.length - 1];
		const afterFirst =
			key.chapter > first.chapter ||
			(key.chapter === first.chapter && key.verse >= first.verse);
		const beforeLast =
			key.chapter < last.chapter ||
			(key.chapter === last.chapter && key.verse <= last.verse);
		if (afterFirst && beforeLast) return page;
	}
	return undefined;
}

export function getVersesForPage(page: PageReference): string[] {
	return page.verses.map((v) => `${v.chapter}:${v.verse}`);
}

const QCF_API_BASE = "https://api.quran.com/api/v4";
const QCF_WORD_FIELDS = "code_v2,line_number,position,char_type_name,text_uthmani";

export async function loadPageWords(pageNumber: number): Promise<QuranWord[] | null> {
	try {
		const response = await requestUrl({
			url: `${QCF_API_BASE}/verses/by_page/${pageNumber}?words=true&per_page=50&word_fields=${QCF_WORD_FIELDS}`,
			method: "GET"
		});
		const json = response.json;
		if (!json || !Array.isArray(json.verses)) return null;
		const words: QuranWord[] = [];
		for (const verse of json.verses) {
			const verseKey = verse.verse_key as string;
			if (!verse.words) continue;
			for (const word of verse.words) {
				words.push({ ...word, verse_key: verseKey });
			}
		}
		return words;
	} catch (e) {
		console.error("Obsideen: failed to load page words", pageNumber, e);
		return null;
	}
}

export function groupWordsByLine(words: QuranWord[]): Map<number, QuranWord[]> {
	const lines = new Map<number, QuranWord[]>();
	for (const word of words) {
		const line = word.line_number;
		if (!lines.has(line)) lines.set(line, []);
		lines.get(line)!.push(word);
	}
	for (const lineWords of lines.values()) {
		lineWords.sort((a, b) => {
			// `position` is per-verse; order by verse first so words from the
			// end of one verse and the start of the next do not interleave.
			const verseCmp = a.verse_key.localeCompare(b.verse_key);
			if (verseCmp !== 0) return verseCmp;
			return a.position - b.position;
		});
	}
	return new Map([...lines.entries()].sort((a, b) => a[0] - b[0]));
}

function getChapterFromVerseKey(key: string): number {
	return parseInt(key.split(":")[0], 10);
}

export function buildQcfPageData(
	pageNumber: number,
	words: QuranWord[]
): QcfPageData {
	const lineMap = groupWordsByLine(words);
	const sortedLineNumbers = Array.from(lineMap.keys()).sort((a, b) => a - b);

	// Detect partial (centered) lines:
	// 1. trailing lines with few words
	// 2. the first line of a new surah on this page
	const partialLines = new Set<number>();
	let lastChapter = 0;
	for (const lineNum of sortedLineNumbers) {
		const lineWords = lineMap.get(lineNum)!;
		const chapters = new Set(lineWords.map((w) => getChapterFromVerseKey(w.verse_key)));
		const chapter = chapters.values().next().value as number;
		if (lastChapter !== 0 && chapter !== lastChapter) {
			partialLines.add(lineNum);
		}
		lastChapter = chapter;
	}
	// Walk backwards; short trailing lines are partial.
	for (let i = sortedLineNumbers.length - 1; i >= 0; i--) {
		const lineNum = sortedLineNumbers[i];
		if (lineMap.get(lineNum)!.length <= 6) {
			partialLines.add(lineNum);
		} else {
			break;
		}
	}

	const lines: QcfLineData[] = sortedLineNumbers.map((lineNum) => ({
		lineNumber: lineNum,
		words: lineMap.get(lineNum)!,
		isPartial: partialLines.has(lineNum)
	}));

	return { page: pageNumber, lines };
}

export function getPagesForChapter(
	catalog: PageCatalog | null,
	chapterNumber: number
): PageReference[] {
	if (!catalog) return [];
	return catalog.pages.filter((page) => {
		return (
			page.start.chapter <= chapterNumber && page.end.chapter >= chapterNumber
		);
	});
}

export function getQcfPageDataPath(manifestDir: string, pageNumber: number): string {
	return `${manifestDir}/data/qcf-pages/${pageNumber}.json`;
}

export async function loadQcfPageData(
	app: App,
	manifestDir: string,
	pageNumber: number
): Promise<QcfPageData | null> {
	return readJsonFile<QcfPageData>(app, getQcfPageDataPath(manifestDir, pageNumber));
}

export function getQcfFontUrl(
	app: App,
	manifestDir: string,
	pageNumber: number
): string {
	const fontPath = `${manifestDir}/fonts/qcf-v2/p${pageNumber}.woff2`;
	const adapter = app.vault.adapter;
	return "getResourcePath" in adapter
		? (adapter as any).getResourcePath(fontPath)
		: `file://${fontPath}`;
}
