<script lang="ts">
    import { chatHistory } from '$lib/chat-history.svelte';
    import { Button } from '$lib/components/ui/button';
    import { Plus, MessageSquare, Trash2 } from '@lucide/svelte/icons';

    let { class: className = '' }: { class?: string } = $props();

    function handleNewChat() {
        chatHistory.activeSessionId = null;
    }

    function handleDelete(id: string, e: MouseEvent) {
        e.stopPropagation();
        chatHistory.deleteSession(id);
    }
</script>

<div class="flex h-full flex-col border-r bg-muted/20 {className}">
    <div class="p-4 border-b">
        <Button 
            variant="outline" 
            class="w-full justify-start gap-2" 
            onclick={handleNewChat}
        >
            <Plus class="h-4 w-4" />
            New Chat
        </Button>
    </div>

    <div class="flex-1 overflow-y-auto p-3 space-y-2">
        {#if !chatHistory.isLoaded}
            <div class="text-xs text-center text-muted-foreground p-4">
                Loading history...
            </div>
        {:else if chatHistory.sessions.length === 0}
            <div class="text-xs text-center text-muted-foreground p-4">
                No previous chats.
            </div>
        {:else}
            {#each chatHistory.sessions as session (session.id)}
                {@const isActive = chatHistory.activeSessionId === session.id}
                
                <button
                    class="group relative flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors hover:bg-muted 
                           {isActive ? 'bg-muted font-medium text-foreground' : 'text-muted-foreground'}"
                    onclick={() => (chatHistory.activeSessionId = session.id)}
                >
                    <MessageSquare class="h-4 w-4 shrink-0" />
                    
                    <div class="flex-1 truncate text-left text-xs">
                        {session.title}
                    </div>

                    <div class="absolute right-2 opacity-0 transition-opacity group-hover:opacity-100 {isActive ? 'opacity-100' : ''}">
                        <Button 
                            variant="ghost" 
                            size="icon" 
                            class="h-6 w-6 text-muted-foreground hover:text-destructive"
                            onclick={(e) => handleDelete(session.id, e)}
                        >
                            <Trash2 class="h-3 w-3" />
                        </Button>
                    </div>
                </button>
            {/each}
        {/if}
    </div>
</div>