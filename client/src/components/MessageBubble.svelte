<script lang="ts">
	import type { Message } from '$lib/types';
	import TypingIndicator from './TypingIndicator.svelte';
	import { marked } from 'marked';
	import DOMPurify from 'isomorphic-dompurify';
	import { Globe, ChevronDown, Brain } from '@lucide/svelte/icons';

	let showSources = $state(false);
	// null = follow the default (open while reasoning, folded once the answer starts).
	let thinkingToggled = $state<boolean | null>(null);
	let thinkingBox = $state<HTMLDivElement | null>(null);

	type Props = {
		message: Message;
		modelName?: string;
		isTyping?: boolean;
		isStreaming?: boolean;
	};

	let { message, modelName, isTyping = false, isStreaming = false }: Props = $props();

	const isUser = $derived(message.role === 'user');
	const showTyping = $derived(!isUser && !message.content && !message.thinking && isStreaming);
	const isThinking = $derived(isStreaming && !!message.thinking && !message.content);
	const showThinking = $derived(thinkingToggled ?? isThinking);

	$effect(() => {
		message.thinking;
		if (isThinking && thinkingBox) thinkingBox.scrollTop = thinkingBox.scrollHeight;
	});

	// Split text into words and whitespaces during streaming
	const streamingTokens = $derived.by(() => {
		if (!message.content) return [];
		return message.content.split(/(\s+)/);
	});

	const parsedContent = $derived.by(() => {
		if (!message.content) return '';
		const rawHtml = marked.parse(message.content) as string;
		return DOMPurify.sanitize(rawHtml);
	});

	const isUrlQuery = $derived(
		message.searchQuery ? /^https?:\/\//i.test(message.searchQuery) : false
	);
</script>

<div class="flex {isUser ? 'justify-end' : 'justify-start'}">
	<div
		class="max-w-[90%] min-w-0 rounded-2xl px-4 py-3 text-sm leading-relaxed
        {isUser ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground'}"
	>
		<div class="mb-1 text-xs opacity-70">
			{isUser ? 'You' : modelName || 'Assistant'}
		</div>

		{#if message.searchError}
			<p role="status" class="mb-2 text-xs text-muted-foreground">{message.searchError}</p>
		{/if}
		{#if !isUser && message.thinking}
			<div class="mb-3 rounded-xl border border-muted/50 bg-background/55 p-3 shadow-xs">
				<button
					type="button"
					onclick={() => (thinkingToggled = !showThinking)}
					aria-expanded={showThinking}
					class="flex w-full cursor-pointer items-center gap-2 text-left text-xs font-semibold text-muted-foreground hover:text-foreground"
				>
					<Brain class="h-3.5 w-3.5 {isThinking ? 'animate-pulse text-primary' : ''}" />
					<span>{isThinking ? 'Thinking…' : 'Thought process'}</span>
					<ChevronDown
						class="ml-auto h-3.5 w-3.5 transition-transform duration-200 {showThinking
							? 'rotate-180'
							: ''}"
					/>
				</button>
				{#if showThinking}
					<div
						bind:this={thinkingBox}
						class="mt-3 max-h-64 overflow-y-auto border-t pt-3 text-xs leading-relaxed break-words whitespace-pre-wrap text-muted-foreground"
					>
						{message.thinking.trim()}
					</div>
				{/if}
			</div>
		{/if}
		{#if showTyping}
			{#if message.searchStatus === 'searching'}
				<div class="flex animate-pulse items-center gap-2.5 py-1 text-muted-foreground">
					<Globe class="h-4 w-4 shrink-0 animate-spin text-primary" />
					{#if message.searchQuery}
						<span>Searching for: "{message.searchQuery}"...</span>
					{:else}
						<span>Optimizing search query...</span>
					{/if}
				</div>
			{:else if message.searchStatus === 'scraping'}
				<div class="flex animate-pulse items-center gap-2.5 py-1 text-muted-foreground">
					<Globe class="h-4 w-4 shrink-0 animate-spin text-primary" />
					<span>Reading URL: {message.searchQuery}...</span>
				</div>
			{:else}
				<TypingIndicator />
			{/if}
		{:else}
			{#if !isUser && message.searchResults?.length}
				<div class="mb-3 rounded-xl border border-muted/50 bg-background/55 p-3 shadow-xs">
					<button
						onclick={() => (showSources = !showSources)}
						class="flex w-full cursor-pointer items-center gap-2 text-left text-xs font-semibold text-primary hover:underline"
					>
						<Globe class="h-3.5 w-3.5 text-primary" />
						{#if isUrlQuery}
							<span>Read page content from URL:</span>
						{:else}
							<span>Searched the web for: "{message.searchQuery}"</span>
						{/if}
						<ChevronDown
							class="ml-auto h-3.5 w-3.5 transition-transform duration-200 {showSources
								? 'rotate-180'
								: ''}"
						/>
					</button>
					{#if showSources && message.searchResults}
						<div class="mt-3.5 max-h-48 space-y-2.5 overflow-y-auto border-t pt-3">
							{#each message.searchResults as result, i}
								<div class="text-xs">
									<div class="flex items-center gap-1.5">
										<span
											class="flex h-4 w-4 shrink-0 items-center justify-center rounded bg-primary/10 font-mono text-[9px] font-bold text-primary"
										>
											{i + 1}
										</span>
										<a
											href={result.url}
											target="_blank"
											rel="noopener noreferrer"
											class="block max-w-[90%] truncate font-medium text-foreground hover:underline"
										>
											{result.title}
										</a>
									</div>
									<p class="mt-1 line-clamp-4 pl-5.5 text-[11px] text-muted-foreground">
										{result.snippet}
									</p>
								</div>
							{/each}
						</div>
					{/if}
				</div>
			{/if}

			<div class="markdown-prose break-words">
				{#if isStreaming}
					{#each streamingTokens as token, i (i)}
						{#if token.trim().length === 0}
							<span class="whitespace-token">{token}</span>
						{:else}
							<span class="morph-token">{token}</span>
						{/if}
					{/each}
				{:else}
					{@html parsedContent}
				{/if}
			</div>
		{/if}
	</div>
</div>

<style>
	/*
		Using :global so that styles are not reset by Tailwind, but still scoped to this component.
	*/
	.markdown-prose :global(p) {
		margin-bottom: 0.75em;
	}
	.markdown-prose :global(p:last-child) {
		margin-bottom: 0;
	}

	.markdown-prose :global(ul) {
		list-style-type: disc;
		padding-left: 1.5em;
		margin-bottom: 0.75em;
	}
	.markdown-prose :global(ol) {
		list-style-type: decimal;
		padding-left: 1.5em;
		margin-bottom: 0.75em;
	}
	.markdown-prose :global(li) {
		margin-bottom: 0.25em;
	}

	.markdown-prose :global(strong) {
		font-weight: 600;
	}
	.markdown-prose :global(em) {
		font-style: italic;
	}

	.markdown-prose {
		overflow-wrap: anywhere;
	}
	.markdown-prose :global(table) {
		display: block;
		max-width: 100%;
		overflow-x: auto;
	}
	.markdown-prose :global(img) {
		max-width: 100%;
	}
	.markdown-prose :global(pre) {
		background-color: rgba(0, 0, 0, 0.08);
		padding: 1rem;
		border-radius: 0.5rem;
		overflow-x: auto;
		margin: 0.75em 0;
		display: block;
	}

	.markdown-prose :global(code) {
		background-color: rgba(0, 0, 0, 0.08);
		padding: 0.15em 0.3em;
		border-radius: 0.25rem;
		font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
		font-size: 0.85em;
	}

	.markdown-prose :global(pre code) {
		background-color: transparent;
		padding: 0;
		border-radius: 0;
		display: inline-block;
		min-width: 100%;
		line-height: 1.6;
	}

	@keyframes morphIn {
		0% {
			opacity: 0;
			transform: translate3d(0, 4px, 0) scale(0.97);
		}
		100% {
			opacity: 1;
			transform: translate3d(0, 0, 0) scale(1);
		}
	}

	.morph-token {
		display: inline-block;
		animation: morphIn 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards;
		will-change: transform, opacity;
		white-space: pre-wrap;
	}

	.whitespace-token {
		white-space: pre-wrap;
	}
</style>
