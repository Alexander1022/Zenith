<script lang="ts">
	import { modelState } from '$lib/model-state.svelte';
	import { chatHistory } from '$lib/chat-history.svelte';
	import { ollamaApi } from '$lib/api/ollama';
	import type { Message } from '$lib/types';
	import { SYSTEM_PROMPTS } from '$lib/constants';
	import {
		Square,
		SendHorizontal,
		PanelLeftOpen,
		PanelLeftClose,
		Globe
	} from '@lucide/svelte/icons';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { onMount, onDestroy, untrack, tick } from 'svelte';
	import { trackScrollFollow } from '$lib/scroll-follow';

	import ChatLayout from '../../components/ChatLayout.svelte';
	import MessageBubble from '../../components/MessageBubble.svelte';
	import ChatSidebar from '../../components/ChatSidebar.svelte';
	import { Button } from '$lib/components/ui/button';
	import { Textarea } from '$lib/components/ui/textarea';

	let messages = $state<Message[]>([]);
	let userInput = $state('');
	let isTyping = $state(false);
	let abortController = $state<AbortController | null>(null);
	let sidebarOpen = $state(false);
	let connectionError = $state('');
	let modelsReady = $state(false);
	let requestSessionId: string | null = null;
	let followOutput = true;

	function toggleSidebar() {
		sidebarOpen = !sidebarOpen;
	}

	let scrollContainer = $state<HTMLDivElement | null>(null);

	function scrollToBottom() {
		if (scrollContainer && followOutput) {
			scrollContainer.scrollTop = scrollContainer.scrollHeight;
		}
	}

	$effect(() => {
		const id = chatHistory.activeSessionId;
		untrack(() => {
			followOutput = true;
			messages = id ? $state.snapshot(chatHistory.activeSession?.messages ?? []) : [];
		});
	});

	$effect(() => {
		messages.length;
		messages[messages.length - 1]?.content;
		messages[messages.length - 1]?.thinking;
		tick().then(scrollToBottom);
	});

	// The answer is revealed gradually, so follow the rendered height, not the raw text.
	let messagesEl = $state<HTMLDivElement | null>(null);
	$effect(() => {
		if (!messagesEl) return;
		const observer = new ResizeObserver(() => scrollToBottom());
		observer.observe(messagesEl);
		return () => observer.disconnect();
	});

	// Stop following when the user scrolls up; resume when they return to the bottom.
	$effect(() => {
		if (scrollContainer) return trackScrollFollow(scrollContainer, (f) => (followOutput = f));
	});

	onDestroy(() => abortController?.abort());

	onMount(async () => {
		sidebarOpen = window.matchMedia('(min-width: 768px)').matches;
		try {
			const models = await ollamaApi.getModels();
			modelState.currentModel =
				models.find((m) => m.model === modelState.currentModel?.model) ?? models[0] ?? null;
			if (!models.length)
				connectionError = 'No Ollama models found. Install a model, then reload this page.';
		} catch (err) {
			connectionError = 'Unable to connect to Ollama. Start Ollama and reload this page.';
			modelState.currentModel = null;
		} finally {
			modelsReady = true;
		}
	});

	$effect(() => {
		const promptParam = page.url.searchParams.get('prompt');
		if (
			promptParam &&
			modelsReady &&
			chatHistory.isLoaded &&
			!isTyping &&
			modelState.currentModel
		) {
			const newUrl = new URL(page.url);
			newUrl.searchParams.delete('prompt');
			goto(newUrl.pathname + newUrl.search + newUrl.hash, { replaceState: true, keepFocus: true });

			chatHistory.activeSessionId = null;
			userInput = promptParam;
			sendMessage();
		}
	});

	let searchEnabled = $state(false);

	async function sendMessage() {
		if (
			!userInput.trim() ||
			!modelState.currentModel ||
			!modelsReady ||
			!chatHistory.isLoaded ||
			isTyping
		)
			return;

		followOutput = true;
		const userContent = userInput.trim();
		userInput = '';
		isTyping = true;
		abortController = new AbortController();
		const signal = abortController.signal;
		const model = modelState.currentModel.model;
		let assistantIndex = -1;

		try {
			const isNewSession = await ensureActiveSession();
			await tick();
			const requestMessages = appendUserMessages(userContent, isNewSession);
			assistantIndex = createAssistantPlaceholder();
			requestSessionId = chatHistory.activeSessionId;
			await saveMessages();
			signal.throwIfAborted();

			let queryMessages = [...requestMessages];
			let searchResults: { title: string; url: string; snippet: string }[] | undefined = undefined;
			let searchQueryText: string | undefined = undefined;

			if (searchEnabled) {
				const urlRegex = /(https?:\/\/[^\s]+)/gi;
				const urlMatch = userContent.match(urlRegex);

				if (urlMatch && urlMatch.length > 0) {
					const targetUrl = urlMatch[0].replace(/[),.!?;]+$/, '');
					searchQueryText = targetUrl;

					messages[assistantIndex] = {
						...messages[assistantIndex],
						searchQuery: targetUrl,
						searchStatus: 'scraping'
					};

					try {
						const res = await fetch(`/api/scrape?url=${encodeURIComponent(targetUrl)}`, { signal });
						if (!res.ok) throw new Error((await res.json()).error || 'Unable to read the page.');
						if (res.ok) {
							const data = await res.json();
							if (data.text) {
								searchResults = [
									{
										title: targetUrl,
										url: targetUrl,
										snippet: data.text
									}
								];

								const searchSystemMessage: Message = {
									role: 'system',
									content: `The following is the scraped content from the URL: "${targetUrl}". Use this context to answer the user's query.\n\nContent:\n${data.text}`
								};

								queryMessages.splice(queryMessages.length - 1, 0, searchSystemMessage);
							}
						}
					} catch (err) {
						signal.throwIfAborted();
						messages[assistantIndex].searchError =
							'Unable to read the page. Answering without page content.';
					}
				} else {
					messages[assistantIndex] = {
						...messages[assistantIndex],
						searchStatus: 'searching'
					};

					let cleanQuery = userContent;
					try {
						const optimizationPrompt = SYSTEM_PROMPTS.getSearchOptimizationPrompt(userContent);
						const responseData = await ollamaApi.generate(model, optimizationPrompt, signal);
						if (responseData && responseData.response) {
							const generated = responseData.response.trim().replace(/^["']|["']$/g, '');
							if (generated && generated.length < 100) {
								cleanQuery = generated;
							}
						}
					} catch (err) {
						signal.throwIfAborted();
						console.error('Query generation failed, falling back to raw message:', err);
					}

					searchQueryText = cleanQuery;

					messages[assistantIndex] = {
						...messages[assistantIndex],
						searchQuery: cleanQuery,
						searchStatus: 'searching'
					};

					try {
						const res = await fetch(`/api/search?q=${encodeURIComponent(cleanQuery)}`, { signal });
						if (!res.ok) throw new Error((await res.json()).error || 'Web search failed.');
						if (res.ok) {
							searchResults = await res.json();
							if (!searchResults?.length)
								messages[assistantIndex].searchError =
									'No web results found. Answering without web context.';
							if (searchResults && searchResults.length > 0) {
								const resultsContext = searchResults
									.map(
										(r, i) => `Source [${i + 1}]: ${r.title}\nURL: ${r.url}\nSnippet: ${r.snippet}`
									)
									.join('\n\n');

								const searchSystemMessage: Message = {
									role: 'system',
									content: SYSTEM_PROMPTS.getSearchContextPrompt(cleanQuery, resultsContext)
								};

								queryMessages.splice(queryMessages.length - 1, 0, searchSystemMessage);
							}
						}
					} catch (err) {
						signal.throwIfAborted();
						messages[assistantIndex].searchError =
							'Web search failed. Answering without web context.';
					}
				}
			}

			if (searchResults && searchQueryText) {
				messages[assistantIndex] = {
					...messages[assistantIndex],
					searchQuery: searchQueryText,
					searchResults: searchResults,
					searchStatus: 'generating'
				};
			}

			signal.throwIfAborted();
			await streamResponse(queryMessages, assistantIndex, model, signal);
		} catch (err) {
			if (assistantIndex >= 0) handleStreamError(err, assistantIndex);
		} finally {
			if (assistantIndex >= 0) {
				messages[assistantIndex].searchStatus = undefined;
				if (!messages[assistantIndex].content) messages.splice(assistantIndex, 1);
				await saveMessages();
			}
			abortController = null;
			isTyping = false;
		}
	}

	async function ensureActiveSession(): Promise<boolean> {
		if (!chatHistory.activeSessionId) {
			await chatHistory.createNewSession(modelState.currentModel?.model || '');
			return true;
		}
		return false;
	}

	function appendUserMessages(userContent: string, isNewSession: boolean): Message[] {
		if (isNewSession && modelState.systemPrompt?.trim()) {
			messages.push({
				role: 'system',
				content: modelState.systemPrompt.trim()
			});
		}

		messages.push({
			role: 'user',
			content: userContent
		});

		return [...messages];
	}

	function createAssistantPlaceholder(): number {
		messages.push({
			role: 'assistant',
			model: modelState.currentModel?.name,
			content: ''
		});
		return messages.length - 1;
	}

	async function saveMessages() {
		if (requestSessionId) await chatHistory.updateSession(requestSessionId, messages);
	}

	async function streamResponse(
		requestMessages: Message[],
		assistantIndex: number,
		model: string,
		signal: AbortSignal
	) {
		let lastCheckpoint = 0;
		const checkpoint = () => {
			if (Date.now() - lastCheckpoint >= 500) {
				lastCheckpoint = Date.now();
				void saveMessages();
			}
		};
		await ollamaApi.chat(
			model,
			requestMessages,
			(token) => {
				messages[assistantIndex].content += token;
				checkpoint();
			},
			signal,
			{
				temperature: modelState.temperature,
				num_ctx: modelState.numCtx,
				num_predict: modelState.numPredict
			},
			(token) => {
				messages[assistantIndex].thinking = (messages[assistantIndex].thinking ?? '') + token;
				checkpoint();
			}
		);
	}

	function handleStreamError(err: unknown, assistantIndex: number) {
		if (err instanceof Error && err.name === 'AbortError') return;
		const detail = err instanceof Error ? err.message : 'An unknown error occurred.';
		messages[assistantIndex].content += `\n\nUnable to complete the response: ${detail}`;
	}

	function stopGeneration() {
		abortController?.abort();
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
			e.preventDefault();
			sendMessage();
		}
	}
</script>

<div class="flex h-full w-full overflow-hidden text-foreground">
	<div
		class="absolute inset-y-0 left-0 z-20 shrink-0 overflow-hidden bg-background transition-all duration-300 ease-in-out md:relative"
		inert={!sidebarOpen}
		style="width: {sidebarOpen ? '16rem' : '0px'};"
	>
		<div class="h-full w-64 shrink-0 border-r">
			<ChatSidebar disabled={isTyping} />
		</div>
	</div>

	{#if sidebarOpen}
		<button
			type="button"
			class="absolute inset-0 z-10 bg-scrim md:hidden"
			aria-label="Close sidebar"
			onclick={toggleSidebar}
		></button>
	{/if}
	<main
		class="relative flex min-w-0 flex-1 flex-col overflow-hidden bg-background transition-all duration-300"
	>
		<div class="absolute top-4 left-4 z-10">
			<Button
				variant="outline"
				size="icon"
				class="h-8 w-8 bg-background/80 text-muted-foreground shadow-sm backdrop-blur-sm"
				aria-label={sidebarOpen ? 'Close sidebar' : 'Open sidebar'}
				aria-expanded={sidebarOpen}
				onclick={toggleSidebar}
			>
				{#if sidebarOpen}
					<PanelLeftClose class="h-4 w-4" />
				{:else}
					<PanelLeftOpen class="h-4 w-4" />
				{/if}
			</Button>
		</div>

		<ChatLayout
			title={chatHistory.activeSession?.title}
			model={modelState.currentModel}
			{isTyping}
		>
			{#if connectionError || chatHistory.storageError}
				<p role="alert" class="px-4 py-2 text-sm text-destructive">
					{connectionError || chatHistory.storageError}
					<a href="/settings" class="underline">Settings</a>
				</p>
			{/if}
			<div bind:this={scrollContainer} class="min-h-0 w-full flex-1 overflow-y-auto p-4">
				<div bind:this={messagesEl} class="mx-auto w-full max-w-6xl space-y-4">
					{#each messages.filter((m) => m.role !== 'system') as message}
						<MessageBubble
							{message}
							modelName={message.model ??
								chatHistory.activeSession?.model ??
								modelState.currentModel?.name}
							{isTyping}
							isStreaming={isTyping && message === messages[messages.length - 1]}
						/>
					{/each}
				</div>
			</div>

			<form
				class="shrink-0 border-t bg-background p-4"
				onsubmit={(e) => {
					e.preventDefault();
					sendMessage();
				}}
			>
				<div class="mx-auto flex w-full max-w-4xl items-end gap-2">
					<Button
						type="button"
						variant={searchEnabled ? 'default' : 'outline'}
						size="icon"
						class="min-h-12 w-12 shrink-0 rounded-xl border-muted/40 transition-all duration-300 {searchEnabled
							? 'bg-primary text-primary-foreground shadow-sm shadow-primary/30'
							: 'bg-background/50 text-muted-foreground hover:bg-muted'}"
						onclick={() => (searchEnabled = !searchEnabled)}
						aria-label={searchEnabled ? 'Disable web search' : 'Enable web search'}
						aria-pressed={searchEnabled}
						title={searchEnabled ? 'Web Search Active' : 'Enable Web Search'}
					>
						<Globe class="h-5 w-5" />
					</Button>

					<Textarea
						bind:value={userInput}
						placeholder="Type your message..."
						aria-label="Message"
						disabled={!modelState.currentModel || !modelsReady || !chatHistory.isLoaded}
						onkeydown={handleKeydown}
						class="min-h-12 min-w-0 flex-1 resize-none"
					/>

					{#if isTyping}
						<Button
							type="button"
							variant="secondary"
							class="min-h-12 w-16 shrink-0 gap-2 sm:w-24"
							onclick={stopGeneration}
						>
							<Square class="h-4 w-4 fill-current" />
							Stop
						</Button>
					{:else}
						<Button
							type="submit"
							class="min-h-12 w-16 shrink-0 gap-2 sm:w-24"
							disabled={!modelState.currentModel ||
								!modelsReady ||
								!chatHistory.isLoaded ||
								!userInput.trim()}
						>
							<SendHorizontal class="h-4 w-4" />
							Send
						</Button>
					{/if}
				</div>
			</form>
		</ChatLayout>
	</main>
</div>
