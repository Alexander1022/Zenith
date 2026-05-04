<script lang="ts">
	import type { Message } from '$lib/types';
	import TypingIndicator from './TypingIndicator.svelte';

	type Props = {
		message: Message;
		modelName?: string;
		isTyping?: boolean;
	};

	let { message, modelName, isTyping = false }: Props = $props();

	const isUser = $derived(message.role === 'user');
	const showTyping = $derived(!isUser && !message.content && isTyping);
</script>

<div class="flex {isUser ? 'justify-end' : 'justify-start'}">
	<div
		class="max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed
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
			<p class="whitespace-pre-wrap">{message.content}</p>
		{/if}
	</div>
</div>