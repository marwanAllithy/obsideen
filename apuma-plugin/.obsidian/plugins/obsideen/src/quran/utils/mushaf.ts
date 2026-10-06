/**
 * Mushaf layout helpers inspired by quran.com-frontend-next.
 *
 * In the Madani Mushaf, some pages/lines are intentionally centered instead
 * of stretched edge-to-edge. The data below is taken from
 * quran.com-frontend-next/src/components/Verse/pageUtils.ts.
 */

// Pages where the entire page is center-aligned (e.g. Surah Al-Faatiha
// and the opening of Al-Baqarah in the Madani Mushaf).
const CENTER_ALIGNED_PAGES = new Set<number>([1, 2]);

// Specific lines within a page that should be center-aligned. These are
// typically the final, short lines of a surah on the last page it appears.
const CENTER_ALIGNED_PAGE_LINES: Record<number, number[]> = {
	255: [2], // 13(Ar-Ra'd), last ayah
	528: [9], // 67 (Al Qalam) last ayah
	534: [6], // 55(Ar-Rahman) last ayah
	545: [6], // 58(Al-Mujadila) last ayah
	586: [1], // 80('Abasa) last ayah
	593: [2], // 88(Al-Ghashiyah) last 2 ayah
	594: [5], // 89(Al-Fajr) last 2 ayah
	600: [10], // 100(Al-'Adiyat) last 2 ayah
	602: [5, 15], // 106(Quraysh) last ayah, 108(Al-Kawthar) last ayah
	603: [10, 15], // 110(An-Nasr) last ayah, 111(Al-Masad) last ayah
	604: [4, 9, 14, 15] // 112(Al-Ikhlas) last ayah, 113(Al-Falaq) last ayah, 114(An-Nas) last 2 ayah
};

const BISMILLAH = "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ";

export function isCenterAlignedPage(pageNumber: number): boolean {
	return CENTER_ALIGNED_PAGES.has(pageNumber);
}

/**
 * Check whether a specific physical Mushaf line on a page should be centered.
 * This uses the exact line numbers from quran.com's data.
 */
export function isCenterAlignedLine(pageNumber: number, lineNumber: number): boolean {
	if (isCenterAlignedPage(pageNumber)) return true;
	const centerLines = CENTER_ALIGNED_PAGE_LINES[pageNumber];
	return centerLines ? centerLines.includes(lineNumber) : false;
}

/**
 * Decide whether a rendered line on a given Mushaf page should be centered
 * rather than stretched edge-to-edge.
 *
 * Because the local line-by-line data contains one verse per logical line,
 * `lineIndex` and `lineCount` refer to the verse lines displayed on this page,
 * not to the physical Mushaf line numbers. We approximate quran.com's rules by
 * treating the last N lines of a page with center-aligned lines as partial,
 * where N is the number of entries in the quran.com map for that page.
 */
export function isPartialMushafLine(
	pageNumber: number,
	lineIndex: number,
	lineCount: number
): boolean {
	if (lineCount === 0) return true;

	if (isCenterAlignedPage(pageNumber)) {
		return true;
	}

	const centerLines = CENTER_ALIGNED_PAGE_LINES[pageNumber];
	if (centerLines) {
		const partialCount = centerLines.length;
		return lineIndex >= lineCount - partialCount;
	}

	return false;
}

export function isBismillahLine(text: string): boolean {
	const trimmed = text.replace(/\s+/g, " ").trim();
	// Account for the verse-end marker that follows the Bismillah.
	return (
		trimmed.startsWith(BISMILLAH) &&
		trimmed.length < BISMILLAH.length + 15
	);
}
