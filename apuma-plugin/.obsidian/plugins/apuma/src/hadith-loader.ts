import type { App, DataAdapter } from "obsidian";
import type { HadithBookFile, HadithBookRef, Hadith } from "./types";
import { readJsonFile } from "./data-loader";

const HADITH_BOOK_CATEGORIES = ["the_9_books", "other_books", "forties"];

export function getHadithBasePath(manifestDir: string): string {
	return `${manifestDir}/data/hadith`;
}

export function getExternalHadithPath(settingsPath: string): string {
	return settingsPath || "/home/abulayth/coding/APUMA/project_quran/hadith-json";
}

function getByBookPath(basePath: string): string {
	return `${basePath}/db/by_book`;
}

async function listDir(
	adapter: DataAdapter,
	path: string
): Promise<{ files: string[]; folders: string[] }> {
	if ("list" in adapter && typeof (adapter as any).list === "function") {
		return (adapter as any).list(path);
	}
	return { files: [], folders: [] };
}

function parseBookFileName(fileName: string): { slug: string; ext: string } | null {
	const match = fileName.match(/^(.+)\.json$/);
	if (!match) return null;
	return { slug: match[1], ext: "json" };
}

export async function discoverHadithBooks(
	app: App,
	basePath: string
): Promise<HadithBookRef[]> {
	const refs: HadithBookRef[] = [];
	const byBookPath = getByBookPath(basePath);

	for (const category of HADITH_BOOK_CATEGORIES) {
		const categoryPath = `${byBookPath}/${category}`;
		const listing = await listDir(app.vault.adapter, categoryPath);
		for (const fileName of listing.files) {
			const parsed = parseBookFileName(fileName);
			if (!parsed) continue;
			const filePath = `${categoryPath}/${fileName}`;
			const data = await readJsonFile<HadithBookFile>(app, filePath);
			if (!data) continue;
			refs.push({
				id: data.metadata.id,
				fileName: parsed.slug,
				category,
				englishTitle: data.metadata.english.title,
				arabicTitle: data.metadata.arabic.title,
				englishAuthor: data.metadata.english.author,
				arabicAuthor: data.metadata.arabic.author,
				length: data.metadata.length
			});
		}
	}

	refs.sort((a, b) => a.id - b.id);
	return refs;
}

export async function loadHadithBook(
	app: App,
	basePath: string,
	ref: HadithBookRef
): Promise<HadithBookFile | null> {
	const filePath = `${getByBookPath(basePath)}/${ref.category}/${ref.fileName}.json`;
	return readJsonFile<HadithBookFile>(app, filePath);
}

export function normalizeSearchText(text: string): string {
	return text
		.toLowerCase()
		.replace(/[\u064B-\u065F\u0670\u0640]/g, "")
		.replace(/[\u0623\u0625\u0622]/g, "\u0627")
		.replace(/[\u0649]/g, "\u064A")
		.replace(/[\u0629]/g, "\u0647");
}

export function matchesHadith(
	hadith: Hadith,
	query: string,
	searchIn: "english" | "arabic" | "both"
): boolean {
	if (!query.trim()) return true;
	const trimmed = query.trim();
	const normalizedQuery = normalizeSearchText(trimmed);

	// Allow searching by hadith number (idInBook).
	const asNumber = parseInt(trimmed, 10);
	if (!isNaN(asNumber) && hadith.idInBook === asNumber) return true;

	if (searchIn === "english" || searchIn === "both") {
		const haystack = normalizeSearchText(
			`${hadith.english.narrator} ${hadith.english.text}`
		);
		if (haystack.includes(normalizedQuery)) return true;
	}

	if (searchIn === "arabic" || searchIn === "both") {
		if (normalizeSearchText(hadith.arabic).includes(normalizedQuery)) return true;
	}

	return false;
}

export function formatHadithForInsert(
	hadith: Hadith,
	bookRef: HadithBookRef,
	chapter: { english: string; arabic: string } | undefined,
	format: "quote" | "plain"
): string {
	const header = `**${bookRef.englishTitle}** — Hadith ${hadith.idInBook}`;
	const chapterLine = chapter ? `*${chapter.english}*` : "";
	const narrator = hadith.english.narrator ? `> ${hadith.english.narrator}` : "";

	const lines: string[] = [];
	if (format === "quote") {
		lines.push(`> ${header}`);
		if (chapterLine) lines.push(`> ${chapterLine}`);
		lines.push(">");
		if (narrator) lines.push(narrator);
		if (narrator) lines.push(">");
		lines.push("> **Arabic**");
		for (const line of hadith.arabic.split("\n")) {
			lines.push(`> ${line}`);
		}
		lines.push(">");
		lines.push("> **English**");
		for (const line of hadith.english.text.split("\n")) {
			lines.push(`> ${line}`);
		}
	} else {
		lines.push(header);
		if (chapterLine) lines.push(chapterLine);
		lines.push("");
		if (hadith.english.narrator) lines.push(hadith.english.narrator);
		lines.push("**Arabic**");
		lines.push(hadith.arabic);
		lines.push("");
		lines.push("**English**");
		lines.push(hadith.english.text);
	}

	return lines.join("\n");
}
