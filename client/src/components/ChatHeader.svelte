<script lang="ts">
	type Props = {
		modelName?: string;
		isTyping?: boolean;
	};

	let { modelName }: Props = $props();
</script>

<header class="ml-10 flex h-16 shrink-0 items-center justify-between border-b bg-background px-4">
	<div class="min-w-0">
		<h1 class="text-lg font-semibold tracking-tight">Chat</h1>

		<p class="truncate text-sm text-muted-foreground">
			{#if modelName}
				Using {modelName}
			{:else}
				No model selected
			{/if}
		</p>
	</div>
</header>
