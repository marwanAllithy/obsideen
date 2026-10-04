import type { ReaderSettings } from "./types";

export const DEFAULT_SETTINGS: ReaderSettings = {
	externalDataPath: "/home/abulayth/coding/APUMA/project_quran/quran-api",
	primaryEdition: "ara-quranuthmanihaf",
	secondaryEdition: "eng-mustafakhattaba",
	insertFormat: "quote",
	readerMode: "translation",
	hadithDataPath: "/home/abulayth/coding/APUMA/project_quran/hadith-json"
};

export function mergeSettings(saved: Partial<ReaderSettings>): ReaderSettings {
	return { ...DEFAULT_SETTINGS, ...saved };
}
