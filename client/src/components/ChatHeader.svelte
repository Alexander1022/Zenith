<script lang="ts">
	import type { LanguageModel } from '$lib/types';

	type Props = {
		title?: string;
		model?: LanguageModel | null;
		isTyping?: boolean;
	};

	let { title, model }: Props = $props();

	const [baseName, tag] = $derived((model?.name ?? '').split(':'));
	// Readouts shown beside the name: tag, parameter size, quantization, family (skipped when empty or repeated).
	const readouts = $derived(
		[
			tag,
			model?.details?.parameter_size,
			model?.details?.quantization_level,
			model?.details?.family
		]
			.map((value) => value?.trim().toLowerCase())
			.filter((value, i, all): value is string => !!value && all.indexOf(value) === i)
	);
</script>

<header class="flex h-16 shrink-0 items-center gap-4 border-b bg-background pr-4 pl-14">
	<div class="min-w-0">
		<div class="flex min-w-0 items-baseline gap-3">
			<h1 class="truncate font-display-head text-2xl text-foreground">
				{baseName || 'no model selected'}
			</h1>
			{#each readouts as readout}
				<span class="shrink-0 font-mono text-xs text-muted-foreground">{readout}</span>
			{/each}
		</div>
		<p class="truncate text-xs text-muted-foreground">{title || 'New chat'}</p>
	</div>
</header>
