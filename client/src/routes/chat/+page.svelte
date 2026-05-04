<script lang="ts">
	import { modelState } from '$lib/model-state.svelte';
	import { ollamaApi } from '$lib/api/ollama';
	import type { Message } from '$lib/types';

	import ChatLayout from '../../components/ChatLayout.svelte';
	import TypingIndicator from '../../components/TypingIndicator.svelte';
    import MessageBubble from '../../components/MessageBubble.svelte';
	import { Button } from '$lib/components/ui/button';
	import { Textarea } from '$lib/components/ui/textarea';

	let messages = $state<Message[]>([]);
	let userInput = $state('');
	let isTyping = $state(false);

	async function sendMessage() {
		if (!userInput.trim() || !modelState.current || isTyping) return;

		const userContent = userInput.trim();
		userInput = '';

		messages.push({
			role: 'user',
			content: userContent
		});

		const requestMessages = [...messages];

		messages.push({
			role: 'assistant',
			content: ''
		});

		const assistantIndex = messages.length - 1;

		isTyping = true;

		try {
			await ollamaApi.chat(
				modelState.current.model,
				requestMessages,
				(token) => {
					messages[assistantIndex] = {
						...messages[assistantIndex],
						content: messages[assistantIndex].content + token
					};
				}
			);
		} catch (err) {
			console.error(err);

			messages[assistantIndex] = {
				role: 'assistant',
				content: 'Sorry, I encountered an error.'
			};
		} finally {
			isTyping = false;
		}
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Enter' && !e.shiftKey) {
			e.preventDefault();
			sendMessage();
		}
	}
</script>

<ChatLayout
	modelName={modelState.current?.name}
	{isTyping}
>
	<div class="flex-1 space-y-4 overflow-y-auto p-4">
	{#each messages as message}
		<MessageBubble
			{message}
			modelName={modelState.current?.name}
			{isTyping}
		/>
	{/each}
</div>

	<form
		class="border-t bg-background p-4"
		onsubmit={(e) => {
			e.preventDefault();
			sendMessage();
		}}
	>
		<div class="flex gap-2">
			<Textarea
				bind:value={userInput}
				placeholder="Type your message..."
				disabled={!modelState.current || isTyping}
				onkeydown={handleKeydown}
				class="min-h-12 resize-none"
			/>

			<Button
				type="submit"
				disabled={!modelState.current || isTyping || !userInput.trim()}
			>
				Send
			</Button>
		</div>
	</form>
</ChatLayout>