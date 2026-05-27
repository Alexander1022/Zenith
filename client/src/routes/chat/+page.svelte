<script lang="ts">
    import { modelState } from '$lib/model-state.svelte';
    import { chatHistory } from '$lib/chat-history.svelte';
    import { ollamaApi } from '$lib/api/ollama';
    import type { Message } from '$lib/types';
    import { Square, SendHorizontal, PanelLeftOpen, PanelLeftClose } from '@lucide/svelte/icons';

    import ChatLayout from '../../components/ChatLayout.svelte';
    import MessageBubble from '../../components/MessageBubble.svelte';
    import ChatSidebar from '../../components/ChatSidebar.svelte';
    import { Button } from '$lib/components/ui/button';
    import { Textarea } from '$lib/components/ui/textarea';

    let messages = $state<Message[]>([]);
    let userInput = $state('');
    let isTyping = $state(false);
    let abortController = $state<AbortController | null>(null);
    let sidebarOpen = $state(true);
    
    function toggleSidebar() {
        sidebarOpen = !sidebarOpen;
    }

    $effect(() => {
        if (chatHistory.activeSession) {
            messages = [...chatHistory.activeSession.messages];
        } else {
            messages = [];
        }
    });

    async function sendMessage() {
        if (!userInput.trim() || !modelState.current || isTyping) return;

        if (!chatHistory.activeSessionId) {
            // FIX 2: Await the creation since IndexedDB is async
            await chatHistory.createNewSession(modelState.current.model);
        }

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

        abortController = new AbortController();

        try {
            await ollamaApi.chat(
                modelState.current.model,
                requestMessages,
                (token) => {
                    messages[assistantIndex] = {
                        ...messages[assistantIndex],
                        content: messages[assistantIndex].content + token
                    };
                    chatHistory.updateActiveSession(messages);
                },
                abortController.signal
            );
        } catch (err: any) {
            if (err.name === 'AbortError') {
                console.log('Generation stopped by user.');
            } else {
                console.error(err);
                messages[assistantIndex] = {
                    role: 'assistant',
                    content: messages[assistantIndex].content || 'Sorry, I encountered an error.'
                };
            }
        } finally {
            isTyping = false;
            abortController = null;
        }
    }

    function stopGeneration() {
        if (abortController) {
            abortController.abort();
            abortController = null;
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

<div class="flex h-dvh w-full overflow-hidden bg-background text-foreground">
    
    <div 
        class="transition-all duration-300 ease-in-out overflow-hidden shrink-0"
        style="width: {sidebarOpen ? '16rem' : '0px'};"
    >
        <div class="w-64 h-full shrink-0 border-r">
            <ChatSidebar />
        </div>
    </div>

    <main class="flex min-w-0 flex-1 flex-col relative transition-all duration-300 bg-background overflow-hidden">
        
        <div class="absolute top-4 left-4 z-10">
            <Button 
                variant="outline" 
                size="icon" 
                class="h-8 w-8 text-muted-foreground shadow-sm bg-background/80 backdrop-blur-sm"
                onclick={toggleSidebar}
            >
                {#if sidebarOpen}
                    <PanelLeftClose class="h-4 w-4" />
                {:else}
                    <PanelLeftOpen class="h-4 w-4" />
                {/if}
            </Button>
        </div>

        <ChatLayout
            modelName={modelState.current?.name}
            {isTyping}
        >
            <div class="flex-1 overflow-y-auto p-4 pt-16">
                <div class="max-w-4xl mx-auto space-y-4">
                    {#each messages as message}
                        <MessageBubble
                            {message}
                            modelName={modelState.current?.name}
                            {isTyping}
                        />
                    {/each}
                </div>
            </div>

            <form
                class="border-t bg-background p-4 shrink-0"
                onsubmit={(e) => {
                    e.preventDefault();
                    sendMessage();
                }}
            >
                <div class="flex gap-2 items-end max-w-4xl mx-auto w-full">
                    <Textarea
                        bind:value={userInput}
                        placeholder="Type your message..."
                        disabled={!modelState.current}
                        onkeydown={handleKeydown}
                        class="min-h-12 resize-none flex-1"
                    />

                    {#if isTyping}
                        <Button
                            type="button"
                            variant="secondary"
                            class="min-h-12 w-24 gap-2 shrink-0"
                            onclick={stopGeneration}
                        >
                            <Square class="h-4 w-4 fill-current" />
                            Stop
                        </Button>
                    {:else}
                        <Button
                            type="submit"
                            class="min-h-12 w-24 gap-2 shrink-0"
                            disabled={!modelState.current || !userInput.trim()}
                        >
                            <SendHorizontal class="h-4 w-4" />
                            Send
                        </Button>
                    {/if}
                </div>
            </form>
        </ChatLayout>
    </main>
</div>