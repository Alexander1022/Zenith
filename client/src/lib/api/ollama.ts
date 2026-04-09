import type { LanguageModel } from '$lib/types';

// https://docs.ollama.com/api/

const OLLAMA_BASE_URL = 'http://localhost:11434/api';

export const ollamaApi = {
	async getModels(): Promise<LanguageModel[]> {
		const response = await fetch(`${OLLAMA_BASE_URL}/tags`);

		if (!response.ok) {
			throw new Error('Failed to fetch models from Ollama');
		}

		const data = await response.json();
		return data.models || [];
	},

	async generate(model: string, prompt: string) {
		const response = await fetch(`${OLLAMA_BASE_URL}/generate`, {
			method: 'POST',
			body: JSON.stringify({ model, prompt, stream: false })
		});
		return response.json();
	},

	async chat(model: string, messages: { role: string; content: string }[]) {
		const response = await fetch(`${OLLAMA_BASE_URL}/chat`, {
			method: 'POST',
			body: JSON.stringify({
				model,
				messages,
				stream: false
			})
		});

		if (!response.ok) throw new Error('Chat request failed');
		const data = await response.json();
		return data.message;
	}
};
