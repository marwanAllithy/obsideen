import { ItemView, type WorkspaceLeaf, type App } from "obsidian";
import HadithSearchView from "./components/HadithSearchView.svelte";
import type { ReaderSettings } from "./types";

export const VIEW_TYPE_APUMA_HADITH = "apuma-hadith-search";

export function createApumaHadithView(
	leaf: WorkspaceLeaf,
	app: App,
	settings: ReaderSettings
): ApumaHadithView {
	return new ApumaHadithView(leaf, app, settings);
}

export class ApumaHadithView extends ItemView {
	private component: HadithSearchView | null = null;

	constructor(
		leaf: WorkspaceLeaf,
		private appRef: App,
		private settings: ReaderSettings
	) {
		super(leaf);
	}

	getViewType(): string {
		return VIEW_TYPE_APUMA_HADITH;
	}

	getDisplayText(): string {
		return "APUMA Hadith Search";
	}

	getIcon(): string {
		return "search";
	}

	async onOpen(): Promise<void> {
		this.containerEl.empty();

		this.component = new HadithSearchView({
			target: this.containerEl,
			props: {
				app: this.appRef,
				settings: this.settings
			}
		});

		await this.component.initialize();
	}

	onClose(): Promise<void> {
		this.component?.$destroy();
		this.component = null;
		return Promise.resolve();
	}
}
