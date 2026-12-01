<script lang="ts">
	import { chatHistory } from '$lib/chat-history.svelte';
	import { Button } from '$lib/components/ui/button';
	import { Plus, MessageSquare, Trash2 } from '@lucide/svelte/icons';

	let { class: className = '', disabled = false }: { class?: string; disabled?: boolean } =
		$props();

	function handleNewChat() {
		chatHistory.activeSessionId = null;
	}

	function handleDelete(id: string, e: MouseEvent) {
		e.stopPropagation();
		chatHistory.deleteSession(id);
	}
</script>

<div class="flex h-full flex-col border-r bg-muted/20 {className}">
	<div class="border-b p-4">
		<Button
			variant="outline"
			class="w-full justify-start gap-2"
			disabled={disabled || !chatHistory.isLoaded}
			onclick={handleNewChat}
		>
			<Plus class="h-4 w-4" />
			New Chat
		</Button>
	</div>

	<div class="flex-1 space-y-2 overflow-y-auto p-3">
		{#if !chatHistory.isLoaded}
			<div class="p-4 text-center text-xs text-muted-foreground">Loading history...</div>
		{:else if chatHistory.sessions.length === 0}
			<div class="p-4 text-center text-xs text-muted-foreground">No previous chats.</div>
		{:else}
			{#each chatHistory.sessions as session (session.id)}
				{@const isActive = chatHistory.activeSessionId === session.id}

				<div
					class="group relative flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors hover:bg-muted
                           {isActive
						? 'bg-muted font-medium text-foreground'
						: 'text-muted-foreground'}"
				>
					<button
						{disabled}
						class="flex min-w-0 flex-1 items-center gap-2 text-left disabled:opacity-50"
						onclick={() => (chatHistory.activeSessionId = session.id)}
						aria-current={isActive ? 'true' : undefined}
					>
						<MessageSquare class="h-4 w-4 shrink-0" />

						<div class="flex-1 truncate text-left text-xs">
							{session.title}
						</div>
					</button>
					<div class="shrink-0">
						<Button
							variant="ghost"
							size="icon"
							class="h-6 w-6 text-muted-foreground hover:text-destructive"
							{disabled}
							aria-label={`Delete ${session.title}`}
							onclick={(e) => handleDelete(session.id, e)}
						>
							<Trash2 class="h-3 w-3" />
						</Button>
					</div>
				</div>
			{/each}
		{/if}
	</div>
</div>
