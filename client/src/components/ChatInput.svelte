<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import { Textarea } from '$lib/components/ui/textarea';

	type Props = {
		value: string;
		disabled?: boolean;
		onsend: () => void;
	};

	let { value = $bindable(), disabled = false, onsend }: Props = $props();

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Enter' && !e.shiftKey) {
			e.preventDefault();
			onsend();
		}
	}
</script>

<div class="border-t p-4">
	<div class="flex gap-2">
		<Textarea
			bind:value
			placeholder="Type your message..."
			disabled={disabled}
			onkeydown={handleKeydown}
			class="min-h-12 resize-none"
		/>

		<Button disabled={disabled || !value.trim()} onclick={onsend}>
			Send
		</Button>
	</div>
</div>