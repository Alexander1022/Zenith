<script lang="ts">
	import ChatHeader from './ChatHeader.svelte';

	type Props = {
		modelName?: string;
		isTyping?: boolean;
		children: import('svelte').Snippet;
	};

	let { modelName, children }: Props = $props();
</script>

<section class="relative flex h-full w-full flex-col overflow-hidden bg-background">
	<ChatHeader {modelName} />

	<div class="flex min-h-0 w-full flex-1 flex-col">
		{@render children()}
	</div>
</section>
