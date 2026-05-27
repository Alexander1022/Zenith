import { browser } from '$app/environment';
import { openDB, type IDBPDatabase } from 'idb';
import type { ChatSession, Message } from '$lib/types';

const DB_NAME = 'zenith_db';
const STORE_NAME = 'chats';

class ChatHistory {
	sessions = $state<ChatSession[]>([]);
	activeSessionId = $state<string | null>(null);
	isLoaded = $state(false);

	private dbPromise: Promise<IDBPDatabase | null>;

	constructor() {
		if (!browser) {
			this.dbPromise = Promise.resolve(null);
			return;
		}

		this.dbPromise = openDB(DB_NAME, 1, {
			upgrade(db) {
				if (!db.objectStoreNames.contains(STORE_NAME)) {
					const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
					store.createIndex('updatedAt', 'updatedAt');
				}
			}
		});

		this.loadInitialData();
	}

	private async loadInitialData() {
		const db = await this.dbPromise;
		if (!db) return;

		const allSessions = await db.getAllFromIndex(STORE_NAME, 'updatedAt');
		this.sessions = allSessions.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

		if (this.sessions.length > 0) {
			this.activeSessionId = this.sessions[0].id;
		}

		this.isLoaded = true;
	}

	private async saveSession(session: ChatSession) {
		const db = await this.dbPromise;
		if (db) {
			const plainObject = $state.snapshot(session);
			await db.put(STORE_NAME, plainObject);
		}
	}

	get activeSession(): ChatSession | undefined {
		return this.sessions.find((s) => s.id === this.activeSessionId);
	}

	async createNewSession(model: string) {
		const newSession: ChatSession = {
			id: crypto.randomUUID(),
			title: 'New Chat',
			createdAt: new Date().toISOString(),
			updatedAt: new Date().toISOString(),
			model,
			messages: []
		};

		this.sessions.unshift(newSession);
		this.activeSessionId = newSession.id;

		await this.saveSession(newSession);
	}

	async updateActiveSession(messages: Message[]) {
		const session = this.activeSession;
		if (!session) return;

		session.messages = messages;
		session.updatedAt = new Date().toISOString();

		if (session.title === 'New Chat' && messages.length > 0) {
			const firstUserMessage = messages.find((m) => m.role === 'user');
			if (firstUserMessage) {
				if (firstUserMessage.content.length > 30) {
					session.title = firstUserMessage.content.slice(0, 20).trim() + '...';
				} else {
					session.title = firstUserMessage.content.trim();
				}
			}
		}

		this.sessions.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
		await this.saveSession(session);
	}

	async deleteSession(id: string) {
		this.sessions = this.sessions.filter((s) => s.id !== id);
		if (this.activeSessionId === id) {
			this.activeSessionId = this.sessions[0]?.id || null;
		}

		const db = await this.dbPromise;
		if (db) {
			await db.delete(STORE_NAME, id);
		}
	}
}

export const chatHistory = new ChatHistory();
