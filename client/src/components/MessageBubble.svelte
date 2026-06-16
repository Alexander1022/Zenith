<script lang="ts">
    import type { Message } from '$lib/types';
    import TypingIndicator from './TypingIndicator.svelte';
    import { marked } from 'marked';
    import DOMPurify from 'isomorphic-dompurify';

    type Props = {
        message: Message;
        modelName?: string;
        isTyping?: boolean;
        isStreaming?: boolean;
    };

    let { message, modelName, isTyping = false, isStreaming = false }: Props = $props();

    const isUser = $derived(message.role === 'user');
    const showTyping = $derived(!isUser && !message.content && isTyping);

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
</script>

<div class="flex {isUser ? 'justify-end' : 'justify-start'}">
    <div
        class="max-w-[90%] min-w-48 rounded-2xl px-4 py-3 text-sm leading-relaxed
        {isUser
            ? 'bg-primary text-primary-foreground'
            : 'bg-muted text-foreground'}"
    >
        <div class="mb-1 text-xs opacity-70">
            {isUser ? 'You' : modelName}
        </div>

        {#if showTyping}
            <TypingIndicator />
        {:else}
            <div class="markdown-prose">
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