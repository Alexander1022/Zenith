<script lang="ts">
	import type { Message } from '$lib/types';
	import TypingIndicator from './TypingIndicator.svelte';
	import { createStreamRenderer, renderMarkdown } from '$lib/stream-markdown';
	import { smoothReveal } from '$lib/smooth-reveal.svelte';
	import { trackScrollFollow } from '$lib/scroll-follow';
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

	const answer = smoothReveal(
		() => message.content ?? '',
		() => isStreaming && !isUser
	);
	const thought = smoothReveal(
		() => message.thinking ?? '',
		() => isStreaming && !isUser
	);

	let followThinking = true;
	$effect(() => {
		if (thinkingBox) return trackScrollFollow(thinkingBox, (f) => (followThinking = f));
	});
	$effect(() => {
		thought.text;
		if (isThinking && thinkingBox && followThinking)
			thinkingBox.scrollTop = thinkingBox.scrollHeight;
	});

	// While text is still being revealed, finished blocks render once and only the
	// block being written re-renders; afterwards the whole message is parsed once.
	const isLive = $derived(!isUser && (isStreaming || !answer.done));
	const renderStream = createStreamRenderer();
	const streamed = $derived(isLive ? renderStream(answer.text) : null);
	const parsedContent = $derived(isLive || !message.content ? '' : renderMarkdown(message.content));

	let tailEl = $state<HTMLDivElement | null>(null);
	$effect(() => {
		if (!tailEl || !streamed) return;
		tailEl.innerHTML = streamed.tail;
		fadeTail(tailEl);
	});

	const FADE_CHARS = 32;

	/** Fades the newest characters in like ink settling, and puts a caret after them. */
	function fadeTail(root: HTMLElement) {
		const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
		const nodes: Text[] = [];
		while (walker.nextNode()) nodes.push(walker.currentNode as Text);

		let used = 0;
		let caretPlaced = false;
		for (let n = nodes.length - 1; n >= 0 && used < FADE_CHARS; n--) {
			const node = nodes[n];
			if (!node.data.trim()) continue;
			const take = Math.min(FADE_CHARS - used, node.data.length);
			const split = node.data.length - take;
			const fragment = document.createDocumentFragment();
			if (split > 0) fragment.append(node.data.slice(0, split));
			for (let j = 0; j < take; j++) {
				const distance = used + (take - 1 - j);
				const span = document.createElement('span');
				span.className = 'fade-char';
				span.style.opacity = (0.15 + 0.85 * (distance / FADE_CHARS)).toFixed(3);
				span.textContent = node.data[split + j];
				fragment.append(span);
			}
			if (!caretPlaced) {
				const caret = document.createElement('span');
				caret.className = 'stream-caret';
				caret.setAttribute('aria-hidden', 'true');
				fragment.append(caret);
				caretPlaced = true;
			}
			node.replaceWith(fragment);
			used += take;
		}
	}

	const isUrlQuery = $derived(
		message.searchQuery ? /^https?:\/\//i.test(message.searchQuery) : false
	);
</script>

<div class="flex {isUser ? 'justify-end' : 'justify-start'}">
	<div
		class="max-w-[90%] min-w-0 rounded-2xl px-4 py-3 text-sm leading-relaxed
        {isUser ? 'bg-secondary text-secondary-foreground' : 'bg-muted text-foreground'}"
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
						{thought.text.trim()}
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
				{#if streamed}
					{#each streamed.stable as block (block.id)}
						{@html block.html}
					{/each}
					<div bind:this={tailEl} class="contents"></div>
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
		Each streamed block is its own sibling, so spacing uses margins between siblings.
	*/
	.markdown-prose {
		--md-rule: color-mix(in oklab, currentColor 14%, transparent);
		--md-tint: color-mix(in oklab, currentColor 6%, transparent);
		overflow-wrap: anywhere;
		line-height: 1.7;
	}
	.markdown-prose > :global(*:first-child) {
		margin-top: 0;
	}
	.markdown-prose > :global(*:last-child) {
		margin-bottom: 0;
	}

	.markdown-prose :global(p) {
		margin: 0 0 0.9em;
	}

	/* Headings */
	.markdown-prose :global(:is(h1, h2, h3, h4, h5, h6)) {
		font-weight: 600;
		line-height: 1.3;
		letter-spacing: -0.01em;
		margin: 1.6em 0 0.6em;
		text-wrap: balance;
	}
	.markdown-prose :global(h1) {
		font-size: 1.5em;
	}
	.markdown-prose :global(h2) {
		font-size: 1.3em;
	}
	.markdown-prose :global(h3) {
		font-size: 1.12em;
	}
	.markdown-prose :global(:is(h4, h5, h6)) {
		font-size: 1em;
	}
	/* A heading straight after a rule doesn't need the extra gap. */
	.markdown-prose :global(hr + :is(h1, h2, h3, h4, h5, h6)) {
		margin-top: 0;
	}

	/* Lists */
	.markdown-prose :global(ul),
	.markdown-prose :global(ol) {
		padding-left: 1.4em;
		margin: 0 0 0.9em;
	}
	.markdown-prose :global(ul) {
		list-style-type: disc;
	}
	.markdown-prose :global(ol) {
		list-style-type: decimal;
	}
	.markdown-prose :global(ul ul) {
		list-style-type: circle;
	}
	.markdown-prose :global(li) {
		margin: 0.35em 0;
		padding-left: 0.2em;
	}
	.markdown-prose :global(li::marker) {
		color: var(--muted-foreground);
	}
	.markdown-prose :global(li > :is(ul, ol)) {
		margin: 0.35em 0 0;
	}
	.markdown-prose :global(li > p) {
		margin: 0 0 0.4em;
	}

	/* Inline */
	.markdown-prose :global(strong) {
		font-weight: 600;
	}
	.markdown-prose :global(em) {
		font-style: italic;
	}
	.markdown-prose :global(a) {
		text-decoration: underline;
		text-decoration-color: var(--md-rule);
		text-underline-offset: 0.2em;
		transition: text-decoration-color 0.15s;
	}
	.markdown-prose :global(a:hover) {
		text-decoration-color: currentColor;
	}

	/* Rules and quotes */
	.markdown-prose :global(hr) {
		border: 0;
		border-top: 1px solid var(--md-rule);
		margin: 1.75em 0;
	}
	.markdown-prose :global(blockquote) {
		border-left: 3px solid var(--md-rule);
		padding: 0.1em 0 0.1em 1em;
		margin: 0 0 0.9em;
		color: var(--muted-foreground);
	}

	/* Tables: scroll horizontally on overflow instead of squeezing columns */
	.markdown-prose :global(table) {
		display: block;
		width: max-content;
		max-width: 100%;
		overflow-x: auto;
		border-collapse: separate;
		border-spacing: 0;
		border: 1px solid var(--md-rule);
		border-radius: 0.6rem;
		margin: 0.25em 0 1.1em;
		font-size: 0.95em;
		line-height: 1.55;
	}
	.markdown-prose :global(th),
	.markdown-prose :global(td) {
		padding: 0.55em 0.9em;
		text-align: left;
		vertical-align: top;
		border-bottom: 1px solid var(--md-rule);
		overflow-wrap: normal;
		min-width: 8ch;
	}
	.markdown-prose :global(:is(th, td):not(:last-child)) {
		border-right: 1px solid var(--md-rule);
	}
	.markdown-prose :global(tr:last-child > td) {
		border-bottom: 0;
	}
	.markdown-prose :global(th) {
		font-weight: 600;
		white-space: nowrap;
		background: var(--md-tint);
	}
	.markdown-prose :global(td:first-child) {
		font-weight: 500;
	}
	.markdown-prose :global(td) {
		max-width: 40ch;
	}
	.markdown-prose :global(:is(th, td)[align='center']) {
		text-align: center;
	}
	.markdown-prose :global(:is(th, td)[align='right']) {
		text-align: right;
	}

	.markdown-prose :global(img) {
		max-width: 100%;
		border-radius: 0.5rem;
	}

	/* Code */
	.markdown-prose :global(pre) {
		background-color: var(--md-tint);
		border: 1px solid var(--md-rule);
		padding: 0.9rem 1rem;
		border-radius: 0.6rem;
		overflow-x: auto;
		margin: 0.25em 0 1em;
		display: block;
	}
	.markdown-prose :global(code) {
		background-color: var(--md-tint);
		padding: 0.15em 0.35em;
		border-radius: 0.3rem;
		font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
		font-size: 0.86em;
	}
	.markdown-prose :global(pre code) {
		background-color: transparent;
		padding: 0;
		border-radius: 0;
		display: inline-block;
		min-width: 100%;
		line-height: 1.6;
		overflow-wrap: normal;
	}

	.markdown-prose :global(.stream-caret) {
		display: inline-block;
		width: 0.5em;
		height: 1em;
		margin-left: 0.15em;
		vertical-align: -0.12em;
		border-radius: 0.15em;
		background: currentColor;
		opacity: 0.35;
		animation: caretPulse 1s ease-in-out infinite;
	}

	@keyframes caretPulse {
		50% {
			opacity: 0.1;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.markdown-prose :global(.fade-char) {
			opacity: 1 !important;
		}
		.markdown-prose :global(.stream-caret) {
			animation: none;
		}
	}
</style>
