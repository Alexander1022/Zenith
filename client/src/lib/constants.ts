export const STORAGE_KEYS = {
	SYSTEM_PROMPT: 'zenith_system_prompt',
	SELECTED_MODEL: 'selected-model',
	TEMPERATURE: 'zenith_temperature',
	NUM_CTX: 'zenith_num_ctx',
	NUM_PREDICT: 'zenith_num_predict'
} as const;

export const PARAMETER_CONFIG = {
	TEMPERATURE: {
		MIN: 0,
		MAX: 2,
		STEP: 0.1,
		DEFAULT: 0.7
	},
	NUM_CTX: {
		MIN: 512,
		MAX: 65536,
		STEP: 512,
		DEFAULT: 2048,
		PRESETS: [2048, 4096, 8192, 16384, 32768, 65536] as const
	},
	NUM_PREDICT: {
		MIN: 128,
		MAX: 8192,
		STEP: 128,
		DEFAULT: 2048,
		PRESETS: [1024, 2048, 4096, 8192] as const
	}
} as const;

export const SYSTEM_PROMPTS = {
	getSearchOptimizationPrompt(userMessage: string): string {
		return `You are a search query optimizer. Given the following user message, generate a single concise keyword search query for a search engine to get the relevant facts to answer the message.
Do not include any introductory text, quotes, explanations, or conversational filler. Output ONLY the search query.

Message: "${userMessage}"

Search query:`;
	},
	getSearchContextPrompt(query: string, resultsContext: string): string {
		return `The following are search results from the web for the query: "${query}". Use this context to answer the user query accurately. Cite the sources you use (e.g. "[1]", "[2]" or by URL).\n\n${resultsContext}`;
	}
} as const;
