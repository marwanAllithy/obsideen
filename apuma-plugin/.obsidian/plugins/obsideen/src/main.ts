import { Plugin, type WorkspaceLeaf, Notice } from "obsidian";
import type { ReaderSettings } from "./shared/types";
import { DEFAULT_SETTINGS, mergeSettings } from "./settings";
import { ObsideenSettingTab } from "./settings-tab";
import { createObsideenView, ObsideenQuranView, VIEW_TYPE_OBSIDEEN } from "./quran/view";
import { createObsideenHadithView, ObsideenHadithView, VIEW_TYPE_OBSIDEEN_HADITH } from "./hadith/view";
import { createObsideenAdkarView, VIEW_TYPE_OBSIDEEN_ADKAR } from "./adhkar/view";
import {
	createObsideenOmniSearchView,
	ObsideenOmniSearchView,
	VIEW_TYPE_OBSIDEEN_OMNI_SEARCH
} from "./omni-search/view";
import {
	createObsideenSalahView,
	ObsideenSalahView,
	VIEW_TYPE_OBSIDEEN_SALAH
} from "./salah/view";
import { YoutubePlaylistImportModal } from "./youtube/import-modal";
import {
	createObsideenDashboardView,
	VIEW_TYPE_OBSIDEEN_DASHBOARD,
	type DashboardAction
} from "./dashboard/view";

export default class ObsideenPlugin extends Plugin {
	settings: ReaderSettings = DEFAULT_SETTINGS;

	async onload(): Promise<void> {
		await this.loadSettings();

		this.injectArabicFontFaces();

		this.registerView(VIEW_TYPE_OBSIDEEN, (leaf: WorkspaceLeaf) =>
			createObsideenView(
				leaf,
				this.app,
				this.manifest.dir,
				this.settings,
				this.saveSettings.bind(this)
			)
		);

		this.registerView(VIEW_TYPE_OBSIDEEN_DASHBOARD, (leaf: WorkspaceLeaf) =>
			createObsideenDashboardView(leaf, (action) => {
				void this.openDashboardAction(action);
			})
		);

		this.registerView(VIEW_TYPE_OBSIDEEN_HADITH, (leaf: WorkspaceLeaf) =>
			createObsideenHadithView(leaf, this.app, this.manifest.dir, this.settings)
		);

		this.registerView(VIEW_TYPE_OBSIDEEN_ADKAR, (leaf: WorkspaceLeaf) =>
			createObsideenAdkarView(leaf, this.app, this.manifest.dir)
		);

		this.registerView(VIEW_TYPE_OBSIDEEN_OMNI_SEARCH, (leaf: WorkspaceLeaf) =>
			createObsideenOmniSearchView(
				leaf,
				this.app,
				this.manifest.dir,
				this.settings,
				(chapter, verse) => this.openQuranVerse(chapter, verse)
			)
		);

		this.registerView(VIEW_TYPE_OBSIDEEN_SALAH, (leaf: WorkspaceLeaf) =>
			createObsideenSalahView(leaf, this.settings, this.saveSettings.bind(this))
		);

		this.addRibbonIcon("home", "Open Obsideen Dashboard", () => {
			this.activateDashboard();
		});

		this.addRibbonIcon("book-open", "Open Obsideen Quran Reader", () => {
			this.activateView();
		});

		this.addRibbonIcon("search", "Search Quran and Hadith", () => {
			this.activateOmniSearch();
		});

		this.addRibbonIcon("library", "Open Obsideen Hadith Library", () => {
			this.activateHadithView();
		});

		this.addRibbonIcon("sun", "Open Obsideen Daily Adkar", () => {
			this.activateAdkarView();
		});

		this.addRibbonIcon("clock", "Open Salah Times & Tracker", () => {
			this.activateSalahView();
		});

		this.addCommand({
			id: "open-obsideen-dashboard",
			name: "Obsideen: Open dashboard",
			callback: () => this.activateDashboard()
		});

		this.addCommand({
			id: "open-obsideen-quran-reader",
			name: "Obsideen: Open Quran reader",
			callback: () => this.activateView()
		});

		this.addCommand({
			id: "open-obsideen-hadith-search",
			name: "Obsideen: Open Hadith library",
			callback: () => this.activateHadithView()
		});

		this.addCommand({
			id: "open-obsideen-daily-adkar",
			name: "Obsideen: Open Daily Adkar",
			callback: () => this.activateAdkarView()
		});

		this.addCommand({
			id: "open-obsideen-omni-search",
			name: "Obsideen: Search Quran and Hadith",
			callback: () => this.activateOmniSearch()
		});

		this.addCommand({
			id: "open-obsideen-salah-times",
			name: "Obsideen: Open Salah times and tracker",
			callback: () => this.activateSalahView()
		});

		this.addCommand({
			id: "import-youtube-playlist-notes",
			name: "Obsideen: Create notes from a YouTube playlist",
			callback: () => new YoutubePlaylistImportModal(this.app).open()
		});

		this.addCommand({
			id: "obsideen-insert-selected-verses",
			name: "Obsideen: Insert selected verses into active note",
			callback: () => {
				const leaf = this.app.workspace.getLeavesOfType(VIEW_TYPE_OBSIDEEN)[0];
				const view = leaf?.view;
				if (view instanceof ObsideenQuranView) {
					view.insertSelectedVerses();
				} else {
					new Notice("Open the Obsideen Quran reader first.");
				}
			}
		});

		this.addSettingTab(
			new ObsideenSettingTab(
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
		for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE_OBSIDEEN)) {
			if (leaf.view instanceof ObsideenQuranView) leaf.view.updateSettings(settings);
		}
		for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE_OBSIDEEN_OMNI_SEARCH)) {
			if (leaf.view instanceof ObsideenOmniSearchView) leaf.view.updateSettings(settings);
		}
		for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE_OBSIDEEN_SALAH)) {
			if (leaf.view instanceof ObsideenSalahView) leaf.view.updateSettings(settings);
		}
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
		style.id = "obsideen-arabic-fonts";
		style.textContent = css;
		document.head.appendChild(style);
	}

	async activateView(): Promise<void> {
		const { workspace } = this.app;
		let leaf = workspace.getLeavesOfType(VIEW_TYPE_OBSIDEEN)[0];
		if (!leaf) {
			leaf = workspace.getRightLeaf(false);
			await leaf.setViewState({ type: VIEW_TYPE_OBSIDEEN, active: true });
		} else {
			workspace.revealLeaf(leaf);
		}
	}

	async activateDashboard(): Promise<void> {
		const { workspace } = this.app;
		let leaf = workspace.getLeavesOfType(VIEW_TYPE_OBSIDEEN_DASHBOARD)[0];
		if (!leaf) {
			leaf = workspace.getRightLeaf(false);
			await leaf.setViewState({ type: VIEW_TYPE_OBSIDEEN_DASHBOARD, active: true });
		} else {
			workspace.revealLeaf(leaf);
		}
	}

	private async openDashboardAction(action: DashboardAction): Promise<void> {
		switch (action) {
			case "quran":
				await this.activateView();
				break;
			case "search":
				await this.activateOmniSearch();
				break;
			case "hadith":
				await this.activateHadithView();
				break;
			case "adkar":
				await this.activateAdkarView();
				break;
			case "salah":
				await this.activateSalahView();
				break;
			case "youtube":
				new YoutubePlaylistImportModal(this.app).open();
				break;
		}
	}

	async activateHadithView(): Promise<void> {
		const { workspace } = this.app;
		let leaf = workspace.getLeavesOfType(VIEW_TYPE_OBSIDEEN_HADITH)[0];
		if (!leaf) {
			leaf = workspace.getRightLeaf(false);
			await leaf.setViewState({ type: VIEW_TYPE_OBSIDEEN_HADITH, active: true });
		} else {
			workspace.revealLeaf(leaf);
		}
	}

	async activateAdkarView(): Promise<void> {
		const { workspace } = this.app;
		let leaf = workspace.getLeavesOfType(VIEW_TYPE_OBSIDEEN_ADKAR)[0];
		if (!leaf) {
			leaf = workspace.getRightLeaf(false);
			await leaf.setViewState({ type: VIEW_TYPE_OBSIDEEN_ADKAR, active: true });
		} else {
			workspace.revealLeaf(leaf);
		}
	}

	async activateOmniSearch(): Promise<void> {
		const { workspace } = this.app;
		let leaf = workspace.getLeavesOfType(VIEW_TYPE_OBSIDEEN_OMNI_SEARCH)[0];
		if (!leaf) {
			leaf = workspace.getRightLeaf(false);
			await leaf.setViewState({ type: VIEW_TYPE_OBSIDEEN_OMNI_SEARCH, active: true });
		} else {
			workspace.revealLeaf(leaf);
		}
	}

	async activateSalahView(): Promise<void> {
		const { workspace } = this.app;
		let leaf = workspace.getLeavesOfType(VIEW_TYPE_OBSIDEEN_SALAH)[0];
		if (!leaf) {
			leaf = workspace.getRightLeaf(false);
			await leaf.setViewState({ type: VIEW_TYPE_OBSIDEEN_SALAH, active: true });
		} else {
			workspace.revealLeaf(leaf);
		}
	}

	async openQuranVerse(chapter: number, verse: number): Promise<void> {
		await this.activateView();
		const leaf = this.app.workspace.getLeavesOfType(VIEW_TYPE_OBSIDEEN)[0];
		if (leaf?.view instanceof ObsideenQuranView) {
			await leaf.view.openVerse(chapter, verse);
		} else {
			new Notice("The Quran reader could not be opened.");
		}
	}
}
