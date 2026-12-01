import type { LanguageModel, Message } from '$lib/types';

// https://docs.ollama.com/api/

const OLLAMA_BASE_URL = 'http://localhost:11434/api';

export const ollamaApi = {
	async getModels(includeCapabilities = false): Promise<LanguageModel[]> {
		const response = await fetch(`${OLLAMA_BASE_URL}/tags`);

		if (!response.ok) {
			throw new Error('Failed to fetch models from Ollama');
		}

		const data = await response.json();
		const models: LanguageModel[] = data.models || [];
		if (!includeCapabilities) return models;
		return Promise.all(
			models.map(async (model) => {
				if (Array.isArray(model.capabilities)) return model;
				try {
					const capabilities = await ollamaApi.getModelCapabilities(model.model);
					return { ...model, capabilities };
				} catch {
					// A metadata lookup failure must not prevent selecting the model.
					return model;
				}
			})
		);
	},

	async getModelCapabilities(model: string): Promise<string[] | undefined> {
		const response = await fetch(`${OLLAMA_BASE_URL}/show`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ model }),
			signal: AbortSignal.timeout(5000)
		});
		if (!response.ok) throw new Error('Failed to fetch model capabilities');
		const data = await response.json();
		return Array.isArray(data.capabilities) &&
			data.capabilities.every((value: unknown) => typeof value === 'string')
			? data.capabilities
			: undefined;
	},

	async generate(model: string, prompt: string, signal?: AbortSignal) {
		const response = await fetch(`${OLLAMA_BASE_URL}/generate`, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json'
			},
			body: JSON.stringify({ model, prompt, stream: false }),
			signal
		});
		if (!response.ok) throw new Error(`Generation request failed with status ${response.status}`);
		const data = await response.json();
		if (data.error) throw new Error(data.error);
		return data;
	},

	async chat(
		model: string,
		messages: Message[],
		onToken: (token: string) => void,
		signal?: AbortSignal,
		options?: Record<string, number>,
		onThinking?: (token: string) => void
	): Promise<Message> {
		const response = await fetch(`${OLLAMA_BASE_URL}/chat`, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json'
			},
			body: JSON.stringify({
				model,
				messages: messages.map(({ role, content }) => ({ role, content })),
				stream: true,
				options
			}),
			signal
		});

		if (!response.ok) throw new Error(`Chat request failed with status ${response.status}`);
		if (!response.body) throw new Error('ReadableStream is not supported in this environment');

		const reader = response.body.getReader();
		const decoder = new TextDecoder('utf-8');

		let buffer = '';
		let fullContent = '';
		let fullThinking = '';

		function processLine(line: string) {
			const trimmed = line.trim();
			if (!trimmed) return false;

			const chunk = JSON.parse(trimmed);
			if (chunk.error) throw new Error(chunk.error);
			const thinkingToken = chunk.message?.thinking ?? '';
			if (thinkingToken) {
				fullThinking += thinkingToken;
				onThinking?.(thinkingToken);
			}
			const token = chunk.message?.content ?? '';
			if (token) {
				fullContent += token;
				onToken(token);
			}
			return Boolean(chunk.done);
		}

		try {
			while (true) {
				const { value, done } = await reader.read();

				if (done) break;

				buffer += decoder.decode(value, { stream: true });

				const lines = buffer.split('\n');
				buffer = lines.pop() ?? '';

				for (const line of lines) {
					const isDone = processLine(line);

					if (isDone) {
						return {
							role: 'assistant',
							content: fullContent,
							...(fullThinking && { thinking: fullThinking })
						};
					}
				}
			}

			buffer += decoder.decode();
			if (!buffer.trim() || !processLine(buffer)) {
				throw new Error('The response stream ended before generation completed.');
			}
		} finally {
			await reader.cancel().catch(() => {});
			reader.releaseLock();
		}

		return {
			role: 'assistant',
			content: fullContent,
			...(fullThinking && { thinking: fullThinking })
		};
	}
};
