import { Plugin, type WorkspaceLeaf, Notice } from "obsidian";
import type { ReaderSettings } from "./types";
import { DEFAULT_SETTINGS, mergeSettings } from "./settings";
import { ApumaSettingTab } from "./settings-tab";
import { createApumaView, ApumaQuranView, VIEW_TYPE_APUMA } from "./view";
import { createApumaHadithView, ApumaHadithView, VIEW_TYPE_APUMA_HADITH } from "./hadith-view";

export default class ApumaPlugin extends Plugin {
	settings: ReaderSettings = DEFAULT_SETTINGS;

	async onload(): Promise<void> {
		await this.loadSettings();

		this.injectArabicFontFaces();

		this.registerView(VIEW_TYPE_APUMA, (leaf: WorkspaceLeaf) =>
			createApumaView(
				leaf,
				this.app,
				this.manifest.dir,
				this.settings,
				this.saveSettings.bind(this)
			)
		);

		this.registerView(VIEW_TYPE_APUMA_HADITH, (leaf: WorkspaceLeaf) =>
			createApumaHadithView(leaf, this.app, this.settings)
		);

		this.addRibbonIcon("book-open", "Open APUMA Quran Reader", () => {
			this.activateView();
		});

		this.addRibbonIcon("search", "Open APUMA Hadith Search", () => {
			this.activateHadithView();
		});

		this.addCommand({
			id: "open-apuma-quran-reader",
			name: "Open Quran reader",
			callback: () => this.activateView()
		});

		this.addCommand({
			id: "open-apuma-hadith-search",
			name: "Open Hadith search",
			callback: () => this.activateHadithView()
		});

		this.addCommand({
			id: "apuma-insert-selected-verses",
			name: "Insert selected verses into active note",
			callback: () => {
				const leaf = this.app.workspace.getLeavesOfType(VIEW_TYPE_APUMA)[0];
				const view = leaf?.view;
				if (view instanceof ApumaQuranView) {
					view.insertSelectedVerses();
				} else {
					new Notice("Open the APUMA Quran reader first.");
				}
			}
		});

		this.addSettingTab(
			new ApumaSettingTab(
				this.app,
				this,
				() => this.settings,
				this.saveSettings.bind(this)
			)
		);
	}

	async loadSettings(): Promise<void> {
		this.settings = mergeSettings(await this.loadData());
	}

	async saveSettings(settings: ReaderSettings): Promise<void> {
		this.settings = settings;
		await this.saveData(this.settings);
	}

	private injectArabicFontFaces(): void {
		const adapter = this.app.vault.adapter;
		const fontDir = `${this.manifest.dir}/fonts/`;

		function fontUrl(file: string): string {
			const path = `${fontDir}${file}`;
			return "getResourcePath" in adapter
				? (adapter as any).getResourcePath(path)
				: `file://${path}`;
		}

		const css = `
			@font-face {
				font-family: "Uthmanic Hafs";
				src: local("Uthmanic Hafs"), url("${fontUrl("UthmanicHafs.ttf")}") format("truetype");
				font-weight: 400;
				font-style: normal;
				font-display: swap;
			}
			@font-face {
				font-family: "Al Mushaf";
				src: local("Al Mushaf"), url("${fontUrl("AlMushaf.ttf")}") format("truetype");
				font-weight: 400;
				font-style: normal;
				font-display: swap;
			}
			@font-face {
				font-family: "Noto Naskh Arabic";
				src: local("Noto Naskh Arabic"), url("${fontUrl("NotoNaskhArabic-Regular.ttf")}") format("truetype");
				font-weight: 400;
				font-style: normal;
				font-display: swap;
			}
			@font-face {
				font-family: "Noto Naskh Arabic";
				src: local("Noto Naskh Arabic Medium"), url("${fontUrl("NotoNaskhArabic-Medium.ttf")}") format("truetype");
				font-weight: 500;
				font-style: normal;
				font-display: swap;
			}
			@font-face {
				font-family: "Noto Naskh Arabic";
				src: local("Noto Naskh Arabic SemiBold"), url("${fontUrl("NotoNaskhArabic-SemiBold.ttf")}") format("truetype");
				font-weight: 600;
				font-style: normal;
				font-display: swap;
			}
			@font-face {
				font-family: "Noto Naskh Arabic";
				src: local("Noto Naskh Arabic Bold"), url("${fontUrl("NotoNaskhArabic-Bold.ttf")}") format("truetype");
				font-weight: 700;
				font-style: normal;
				font-display: swap;
			}
		`;

		const style = document.createElement("style");
		style.id = "apuma-arabic-fonts";
		style.textContent = css;
		document.head.appendChild(style);
	}

	async activateView(): Promise<void> {
		const { workspace } = this.app;
		let leaf = workspace.getLeavesOfType(VIEW_TYPE_APUMA)[0];
		if (!leaf) {
			leaf = workspace.getRightLeaf(false);
			await leaf.setViewState({ type: VIEW_TYPE_APUMA, active: true });
		} else {
			workspace.revealLeaf(leaf);
		}
	}

	async activateHadithView(): Promise<void> {
		const { workspace } = this.app;
		let leaf = workspace.getLeavesOfType(VIEW_TYPE_APUMA_HADITH)[0];
		if (!leaf) {
			leaf = workspace.getRightLeaf(false);
			await leaf.setViewState({ type: VIEW_TYPE_APUMA_HADITH, active: true });
		} else {
			workspace.revealLeaf(leaf);
		}
	}
}
