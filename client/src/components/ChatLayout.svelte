<script lang="ts">
	import ChatHeader from './ChatHeader.svelte';

	type Props = {
		title?: string;
		model?: import('$lib/types').LanguageModel | null;
		isTyping?: boolean;
		children: import('svelte').Snippet;
	};

	let { title, model, children }: Props = $props();
</script>

<section class="relative flex h-full w-full flex-col overflow-hidden bg-background">
	<ChatHeader {title} {model} />

	<div class="flex min-h-0 w-full flex-1 flex-col">
		{@render children()}
	</div>
</section>
