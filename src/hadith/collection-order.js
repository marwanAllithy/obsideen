/**
 * Relative order follows the works' appearance in Sunnah.com's collection selector.
 * The Qudsi and Shah Waliullah forty-hadith collections have no standalone
 * entries in the selector, so they follow the selector-listed collections.
 * Reference: https://sunnah.com/
 */
export const HADITH_BOOK_DISPLAY_ORDER = [
	"bukhari",
	"muslim",
	"nasai",
	"abudawud",
	"tirmidhi",
	"ibnmajah",
	"malik",
	"ahmed",
	"darimi",
	"aladab_almufrad",
	"shamail_muhammadiyah",
	"nawawi40",
	"riyad_assalihin",
	"mishkat_almasabih",
	"bulugh_almaram",
	"qudsi40",
	"shahwaliullah40"
];

const specialChapterLabels = new Map([
	[8.2, "Book 8b"],
	[35.2, "Book 35b"]
]);

const bookOrder = new Map(HADITH_BOOK_DISPLAY_ORDER.map((fileName, index) => [fileName, index]));

/**
 * @param {number} chapterId
 * @returns {string}
 */
export function getHadithChapterLabel(chapterId) {
	if (chapterId === 0) return "Introduction";
	return specialChapterLabels.get(chapterId) || `Book ${chapterId}`;
}

/**
 * @template {{ fileName: string; id: number }} T
 * @param {T[]} books
 * @returns {T[]}
 */
export function orderHadithBooks(books) {
	return [...books].sort((a, b) => {
		const aOrder = bookOrder.get(a.fileName);
		const bOrder = bookOrder.get(b.fileName);

		if (aOrder !== undefined && bOrder !== undefined) return aOrder - bOrder;
		if (aOrder !== undefined) return -1;
		if (bOrder !== undefined) return 1;
		return a.id - b.id;
	});
}

/**
 * Sunnah.com places each collection's introduction (chapter ID 0) before its
 * numbered books. The bundled files append that entry, so normalize the order
 * when loading rather than changing the source hadith IDs.
 *
 * @template {{ id: number }} T
 * @param {T[]} chapters
 * @returns {T[]}
 */
export function orderHadithChapters(chapters) {
	return [...chapters].sort((a, b) => {
		if (a.id === 0 && b.id !== 0) return -1;
		if (b.id === 0 && a.id !== 0) return 1;
		return a.id - b.id;
	});
}
