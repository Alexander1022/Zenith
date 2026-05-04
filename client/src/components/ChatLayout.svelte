<script lang="ts">
	import ChatHeader from './ChatHeader.svelte';

	type Props = {
		modelName?: string;
		isTyping?: boolean;
		children: import('svelte').Snippet;
	};

	let { modelName, isTyping = false, children }: Props = $props();
</script>

<section class="mx-auto flex h-[calc(100vh-3.5rem)] max-w-5xl flex-col border-x bg-background">
	<ChatHeader {modelName} {isTyping} />

	<div class="flex min-h-0 flex-1 flex-col">
		{@render children()}
	</div>
</section>