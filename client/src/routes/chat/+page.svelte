<script lang="ts">
    import { modelState } from '$lib/model-state.svelte';
    import { chatHistory } from '$lib/chat-history.svelte';
    import { ollamaApi } from '$lib/api/ollama';
    import type { Message } from '$lib/types';
    import { Square, SendHorizontal, PanelLeftOpen, PanelLeftClose } from '@lucide/svelte/icons';
    import { page } from '$app/state';
    import { goto } from '$app/navigation';
    import { onMount } from 'svelte';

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

    let scrollContainer = $state<HTMLDivElement | null>(null);

    function scrollToBottom() {
        if (scrollContainer) {
            scrollContainer.scrollTop = scrollContainer.scrollHeight;
        }
    }

    $effect(() => {
        if (chatHistory.activeSession) {
            messages = [...chatHistory.activeSession.messages];
        } else {
            messages = [];
        }
    });

    $effect(() => {
        if (isTyping && messages.length > 0) {
            const lastMessageContent = messages[messages.length - 1].content;
            lastMessageContent;
            scrollToBottom();
        }
    });

    onMount(async () => {
        if (!modelState.currentModel) {
            try {
                const models = await ollamaApi.getModels();
                if (models.length > 0) {
                    modelState.currentModel = models[0];
                }
            } catch (err) {
                console.error('Failed to auto-select model:', err);
            }
        }
    });

    $effect(() => {
        const promptParam = page.url.searchParams.get('prompt');
        if (promptParam && !isTyping && modelState.currentModel) {
            const newUrl = new URL(page.url);
            newUrl.searchParams.delete('prompt');
            goto(newUrl.pathname, { replaceState: true, keepFocus: true });

            chatHistory.activeSessionId = null;
            userInput = promptParam;
            sendMessage();
        }
    });

    async function sendMessage() {
        if (!userInput.trim() || !modelState.currentModel || isTyping) return;

        const userContent = userInput.trim();
        userInput = '';
        isTyping = true;

        try {
            const isNewSession = await ensureActiveSession();
            const requestMessages = appendUserMessages(userContent, isNewSession);
            const assistantIndex = createAssistantPlaceholder();

            await streamResponse(requestMessages, assistantIndex);
        } finally {
            isTyping = false;
        }
    }

    async function ensureActiveSession(): Promise<boolean> {
        if (!chatHistory.activeSessionId) {
            await chatHistory.createNewSession(modelState.currentModel?.model || '');
            return true; 
        }
        return false;
    }

    function appendUserMessages(userContent: string, isNewSession: boolean): Message[] {
        if (isNewSession && modelState.systemPrompt?.trim()) {
            messages.push({
                role: 'system',
                content: modelState.systemPrompt.trim()
            });
        }

        messages.push({
            role: 'user',
            content: userContent
        });

        return [...messages];
    }

    function createAssistantPlaceholder(): number {
        messages.push({
            role: 'assistant',
            content: ''
        });
        return messages.length - 1;
    }

    async function streamResponse(requestMessages: Message[], assistantIndex: number) {
        abortController = new AbortController();

        try {
            await ollamaApi.chat(
                modelState.currentModel?.model || '',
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
            handleStreamError(err, assistantIndex);
        } finally {
            abortController = null;
        }
    }

    function handleStreamError(err: any, assistantIndex: number) {
        if (err.name === 'AbortError') {
            console.log('Generation stopped by user.');
        } else {
            console.error('Chat error:', err);
            messages[assistantIndex] = {
                role: 'assistant',
                content: messages[assistantIndex].content || 'Sorry, I encountered an error.'
            };
            
            chatHistory.updateActiveSession(messages);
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

<div class="flex h-full w-full overflow-hidden text-foreground">    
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
            modelName={modelState.currentModel?.name}
            {isTyping}
        >
            <div bind:this={scrollContainer} class="flex-1 overflow-y-auto p-4 pt-16 w-full">
                <div class="max-w-6xl mx-auto space-y-4 w-full">
                    {#each messages.filter(m => m.role !== 'system') as message}
                        <MessageBubble
                            {message}
                            modelName={modelState.currentModel?.name}
                            {isTyping}
                            isStreaming={isTyping && message === messages[messages.length - 1]}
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
                        disabled={!modelState.currentModel}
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
                            disabled={!modelState.currentModel || !userInput.trim()}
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