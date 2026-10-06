import { PluginSettingTab, Setting, type App, type Plugin } from "obsidian";
import type { ReaderSettings } from "./shared/types";

export class ObsideenSettingTab extends PluginSettingTab {
	private settings: ReaderSettings;

	constructor(
		app: App,
		plugin: Plugin,
		private getSettings: () => ReaderSettings,
		private onChange: (settings: ReaderSettings) => Promise<void>
	) {
		super(app, plugin);
		this.settings = getSettings();
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();

		this.settings = this.getSettings();

		containerEl.createEl("h2", { text: "Obsideen Quran Reader Settings" });

		new Setting(containerEl)
			.setName("External Quran API path")
			.setDesc("Optional override path to a local quran-api folder. Leave blank to use bundled data (editions and line-by-line text shipped with the plugin).")
			.addText((text) =>
				text
					.setPlaceholder("/path/to/quran-api")
					.setValue(this.settings.externalDataPath)
					.onChange(async (value) => {
						this.settings = { ...this.settings, externalDataPath: value };
						await this.onChange(this.settings);
					})
			);

		new Setting(containerEl)
			.setName("Hadith JSON data path")
			.setDesc("Optional override path to a directory containing the hadith category folders (the_9_books, other_books, forties). Leave blank to use bundled hadith books shipped with the plugin.")
			.addText((text) =>
				text
					.setPlaceholder("/path/to/hadith-json")
					.setValue(this.settings.hadithDataPath)
					.onChange(async (value) => {
						this.settings = { ...this.settings, hadithDataPath: value };
						await this.onChange(this.settings);
					})
			);

		new Setting(containerEl)
			.setName("Primary edition")
			.setDesc("Default Arabic / primary text edition.")
			.addText((text) =>
				text
					.setPlaceholder("ara-quranuthmanihaf")
					.setValue(this.settings.primaryEdition)
					.onChange(async (value) => {
						this.settings = { ...this.settings, primaryEdition: value };
						await this.onChange(this.settings);
					})
			);

		new Setting(containerEl)
			.setName("Secondary edition")
			.setDesc("Default translation edition.")
			.addText((text) =>
				text
					.setPlaceholder("eng-mustafakhattaba")
					.setValue(this.settings.secondaryEdition)
					.onChange(async (value) => {
						this.settings = { ...this.settings, secondaryEdition: value };
						await this.onChange(this.settings);
					})
			);

		new Setting(containerEl)
			.setName("Default mode")
			.setDesc("Choose the reading mode that opens by default.")
			.addDropdown((dropdown) =>
				dropdown
					.addOption("moshaf", "Moshaf — Arabic only")
					.addOption("translation", "Translation — Arabic + translation")
					.setValue(this.settings.readerMode)
					.onChange(async (value) => {
						this.settings = { ...this.settings, readerMode: value as "moshaf" | "translation" };
						await this.onChange(this.settings);
					})
			);

		new Setting(containerEl)
			.setName("Insert format")
			.setDesc("How selected verses are formatted when copied or inserted.")
			.addDropdown((dropdown) =>
				dropdown
					.addOption("quote", "Blockquote")
					.addOption("plain", "Plain text")
					.setValue(this.settings.insertFormat)
					.onChange(async (value) => {
						this.settings = { ...this.settings, insertFormat: value as "quote" | "plain" };
						await this.onChange(this.settings);
					})
			);
	}
}
