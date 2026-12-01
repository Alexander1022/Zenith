<script lang="ts">
	type Props = {
		label?: string;
	};

	let { label = 'Thinking' }: Props = $props();
</script>

<div class="flex items-center gap-2 text-sm text-muted-foreground">
	<span>{label}</span>

	<span class="flex gap-1">
		<span
			class="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.3s]"
		></span>
		<span
			class="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.15s]"
		></span>
		<span class="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground"></span>
	</span>
</div>
