export interface LanguageModel {
	name: string;
	model: string;
	remote_model?: string;
	remote_host?: string;
	capabilities?: string[];
	modified_at: string;
	size: number;
	details: {
		format: string;
		family: string;
		parameter_size: string;
		quantization_level: string;
	};
}

export interface Message {
	role: 'user' | 'assistant' | 'system';
	content: string;
	thinking?: string;
	model?: string;
	searchQuery?: string;
	searchError?: string;
	searchResults?: { title: string; url: string; snippet: string }[];
	searchStatus?: 'searching' | 'scraping' | 'generating';
}

export interface ChatSession {
	id: string;
	title: string;
	createdAt: string;
	updatedAt: string;
	model: string;
	messages: Message[];
}
