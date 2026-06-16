import { browser } from '$app/environment';
import type { LanguageModel } from './types';
import { STORAGE_KEYS, PARAMETER_CONFIG } from './constants';

class ModelState {
	#currentModel = $state<LanguageModel | null>(
		browser ? JSON.parse(localStorage.getItem(STORAGE_KEYS.SELECTED_MODEL) || 'null') : null
	);

	#systemPrompt = $state<string>(browser ? localStorage.getItem(STORAGE_KEYS.SYSTEM_PROMPT) || '' : '');

	#temperature = $state<number>(
		browser ? parseFloat(localStorage.getItem(STORAGE_KEYS.TEMPERATURE) || `${PARAMETER_CONFIG.TEMPERATURE.DEFAULT}`) : PARAMETER_CONFIG.TEMPERATURE.DEFAULT
	);
	#numCtx = $state<number>(
		browser ? parseInt(localStorage.getItem(STORAGE_KEYS.NUM_CTX) || `${PARAMETER_CONFIG.NUM_CTX.DEFAULT}`) : PARAMETER_CONFIG.NUM_CTX.DEFAULT
	);
	#numPredict = $state<number>(
		browser ? parseInt(localStorage.getItem(STORAGE_KEYS.NUM_PREDICT) || `${PARAMETER_CONFIG.NUM_PREDICT.DEFAULT}`) : PARAMETER_CONFIG.NUM_PREDICT.DEFAULT
	);

	get currentModel() {
		return this.#currentModel;
	}

	set currentModel(value: LanguageModel | null) {
		this.#currentModel = value;
		if (browser) {
			localStorage.setItem(STORAGE_KEYS.SELECTED_MODEL, JSON.stringify(value ?? null));
		}
	}

	get systemPrompt() {
		return this.#systemPrompt;
	}

	set systemPrompt(value: string) {
		this.#systemPrompt = value;
		if (browser) {
			localStorage.setItem(STORAGE_KEYS.SYSTEM_PROMPT, value);
		}
	}

	get temperature() {
		return this.#temperature;
	}

	set temperature(value: number) {
		this.#temperature = value;
		if (browser) {
			localStorage.setItem(STORAGE_KEYS.TEMPERATURE, value.toString());
		}
	}

	get numCtx() {
		return this.#numCtx;
	}

	set numCtx(value: number) {
		this.#numCtx = value;
		if (browser) {
			localStorage.setItem(STORAGE_KEYS.NUM_CTX, value.toString());
		}
	}

	get numPredict() {
		return this.#numPredict;
	}

	set numPredict(value: number) {
		this.#numPredict = value;
		if (browser) {
			localStorage.setItem(STORAGE_KEYS.NUM_PREDICT, value.toString());
		}
	}
}

export const modelState = new ModelState();
