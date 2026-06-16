import type { LanguageModel, Message } from '$lib/types';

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
			headers: {
				'Content-Type': 'application/json'
			},
			body: JSON.stringify({ model, prompt, stream: false })
		});
		return response.json();
	},

	async chat(
		model: string,
		messages: Message[],
		onToken: (token: string) => void,
		signal?: AbortSignal,
		options?: Record<string, any>
	): Promise<Message> {
		const response = await fetch(`${OLLAMA_BASE_URL}/chat`, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json'
			},
			body: JSON.stringify({
				model,
				messages,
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

		function processLine(line: string) {
			const trimmed = line.trim();
			if (!trimmed) return false;

			try {
				const chunk = JSON.parse(trimmed);

				if (chunk.error) {
					throw new Error(chunk.error);
				}

				const token = chunk.message?.content ?? '';

				if (token) {
					fullContent += token;
					onToken(token);
				}

				return Boolean(chunk.done);
			} catch (err) {
				if (err instanceof Error && err.message === 'Chat request failed') throw err;
				console.warn('Skipped malformed JSON chunk:', trimmed);
				return false;
			}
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
							content: fullContent
						};
					}
				}
			}

			if (buffer.trim()) {
				processLine(buffer);
			}
		} finally {
			reader.releaseLock();
		}

		return {
			role: 'assistant',
			content: fullContent
		};
	}
};
