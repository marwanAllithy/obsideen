import type { ReaderSettings } from "./shared/types";

export const DEFAULT_SETTINGS: ReaderSettings = {
	externalDataPath: "",
	primaryEdition: "ara-quranuthmanihaf",
	secondaryEdition: "eng-mustafakhattaba",
	insertFormat: "quote",
	readerMode: "translation",
	hadithDataPath: ""
};

export function mergeSettings(saved: Partial<ReaderSettings>): ReaderSettings {
	return { ...DEFAULT_SETTINGS, ...saved };
}
