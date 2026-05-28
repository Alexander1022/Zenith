export interface LanguageModel {
	name: string;
	model: string;
	remote_model?: string;
	remote_host?: string;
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
}

export interface ChatSession {
	id: string;
	title: string;
	createdAt: string;
	updatedAt: string;
	model: string;
	messages: Message[];
}
