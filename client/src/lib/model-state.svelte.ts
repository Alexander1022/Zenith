import { browser } from '$app/environment';
import type { LanguageModel } from './types';

const PROMPT_STORAGE_KEY = 'zenith_system_prompt';
const SELECTED_MODEL_STORAGE_KEY = 'selected-model';

class ModelState {
	// Making private fields for currentModel and systemPrompt to encapsulate the state management
	#currentModel = $state<LanguageModel | null>(
		browser ? JSON.parse(localStorage.getItem(SELECTED_MODEL_STORAGE_KEY) || 'null') : null
	);

	#systemPrompt = $state<string>(browser ? localStorage.getItem(PROMPT_STORAGE_KEY) || '' : '');

	get currentModel() {
		return this.#currentModel;
	}
	
	set currentModel(value: LanguageModel | null) {
		this.#currentModel = value;
		if (browser) {
			localStorage.setItem(SELECTED_MODEL_STORAGE_KEY, JSON.stringify(value ?? null));
		}
	}

	get systemPrompt() {
		return this.#systemPrompt;
	}

	set systemPrompt(value: string) {
		this.#systemPrompt = value;
		if (browser) {
			localStorage.setItem(PROMPT_STORAGE_KEY, value);
		}
	}
}

export const modelState = new ModelState();
