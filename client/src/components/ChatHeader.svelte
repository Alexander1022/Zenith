<script lang="ts">
	import { Button } from '$lib/components/ui/button';

	type Props = {
		modelName?: string;
		isTyping?: boolean;
	};

	let { modelName, isTyping = false }: Props = $props();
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

	<div class="flex items-center gap-3">
		{#if isTyping}
			<div class="hidden text-sm text-muted-foreground sm:block">
				Generating...
			</div>
		{/if}

		<Button href="/settings" variant="outline" size="sm">
			Settings
		</Button>
	</div>
</header>