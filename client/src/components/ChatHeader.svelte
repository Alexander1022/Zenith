<script lang="ts">
	type Props = {
		modelName?: string;
		isTyping?: boolean;
	};

	let { modelName }: Props = $props();
</script>

<header class="flex h-16 items-center justify-between border-b bg-background px-4 ml-10">
	<div>
		<h1 class="text-lg font-semibold tracking-tight">
			Chat
		</h1>

		<p class="text-sm text-muted-foreground">
			{#if modelName}
				Using {modelName}
			{:else}
				No model selected
			{/if}
		</p>
	</div>
</header>