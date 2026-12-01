<script lang="ts">
	import MessageBubble from './MessageBubble.svelte';
	import type { Message } from '$lib/types';

	type Props = {
		messages: Message[];
		modelName?: string;
		isTyping: boolean;
	};

	let { messages, modelName, isTyping }: Props = $props();
</script>

<div class="flex-1 space-y-4 overflow-y-auto p-4">
	{#each messages as message}
		<MessageBubble {message} {modelName} />
	{/each}

	{#if isTyping}
		<div class="text-sm text-muted-foreground">
			{modelName} is thinking...
		</div>
	{/if}
</div>
