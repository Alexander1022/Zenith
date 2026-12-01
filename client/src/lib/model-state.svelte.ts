import { browser } from '$app/environment';
import type { LanguageModel } from './types';
import { STORAGE_KEYS, PARAMETER_CONFIG } from './constants';

function readStored(key: string): string | null {
	if (!browser) return null;
	try {
		return localStorage.getItem(key);
	} catch {
		return null;
	}
}

function writeStored(key: string, value: string) {
	if (browser) {
		try {
			localStorage.setItem(key, value);
		} catch {
			/* Keep settings in memory. */
		}
	}
}

function readModel(): LanguageModel | null {
	try {
		const model = JSON.parse(readStored(STORAGE_KEYS.SELECTED_MODEL) || 'null');
		return model &&
			typeof model.model === 'string' &&
			typeof model.name === 'string' &&
			model.details
			? model
			: null;
	} catch {
		return null;
	}
}

function readNumber(
	key: string,
	config: { MIN: number; MAX: number; DEFAULT: number },
	unlimited = false
) {
	const stored = readStored(key);
	const value = stored?.trim() ? Number(stored) : config.DEFAULT;
	if (unlimited && value === -1) return value;
	return Number.isFinite(value) && value >= config.MIN && value <= config.MAX
		? value
		: config.DEFAULT;
}

class ModelState {
	#currentModel = $state<LanguageModel | null>(readModel());
	#systemPrompt = $state(readStored(STORAGE_KEYS.SYSTEM_PROMPT) || '');
	#temperature = $state(readNumber(STORAGE_KEYS.TEMPERATURE, PARAMETER_CONFIG.TEMPERATURE));
	#numCtx = $state(readNumber(STORAGE_KEYS.NUM_CTX, PARAMETER_CONFIG.NUM_CTX));
	#numPredict = $state(readNumber(STORAGE_KEYS.NUM_PREDICT, PARAMETER_CONFIG.NUM_PREDICT, true));

	get currentModel() {
		return this.#currentModel;
	}

	set currentModel(value: LanguageModel | null) {
		this.#currentModel = value;
		if (browser) {
			writeStored(STORAGE_KEYS.SELECTED_MODEL, JSON.stringify(value ?? null));
		}
	}

	get systemPrompt() {
		return this.#systemPrompt;
	}

	set systemPrompt(value: string) {
		this.#systemPrompt = value;
		if (browser) {
			writeStored(STORAGE_KEYS.SYSTEM_PROMPT, value);
		}
	}

	get temperature() {
		return this.#temperature;
	}

	set temperature(value: number) {
		this.#temperature = value;
		if (browser) {
			writeStored(STORAGE_KEYS.TEMPERATURE, value.toString());
		}
	}

	get numCtx() {
		return this.#numCtx;
	}

	set numCtx(value: number) {
		this.#numCtx = value;
		if (browser) {
			writeStored(STORAGE_KEYS.NUM_CTX, value.toString());
		}
	}

	get numPredict() {
		return this.#numPredict;
	}

	set numPredict(value: number) {
		this.#numPredict = value;
		if (browser) {
			writeStored(STORAGE_KEYS.NUM_PREDICT, value.toString());
		}
	}
}

export const modelState = new ModelState();
