import { browser } from '$app/environment';
import type { LanguageModel } from './types';

const PROMPT_STORAGE_KEY = 'zenith_system_prompt';
const SELECTED_MODEL_STORAGE_KEY = 'selected-model';

class ModelState {
	#currentModel = $state<LanguageModel | null>(
		browser ? JSON.parse(localStorage.getItem(SELECTED_MODEL_STORAGE_KEY) || 'null') : null
	);

	#systemPrompt = $state<string>(browser ? localStorage.getItem(PROMPT_STORAGE_KEY) || '' : '');

	constructor() {
		if (browser) {
			$effect.root(() => {
				$effect(() => {
					localStorage.setItem(SELECTED_MODEL_STORAGE_KEY, JSON.stringify(this.#currentModel ?? null));
				});

				$effect(() => {
					localStorage.setItem(PROMPT_STORAGE_KEY, this.#systemPrompt);
				});
			});
		}
	}

	get currentModel() {
		return this.#currentModel;
	}
	
	set currentModel(value: LanguageModel | null) {
		this.#currentModel = value;
	}

	get systemPrompt() {
		return this.#systemPrompt;
	}

	set systemPrompt(value: string) {
		this.#systemPrompt = value;
	}
}

export const modelState = new ModelState();
