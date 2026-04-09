<script lang="ts">
    import { modelState } from '$lib/model-state.svelte';
    import { ollamaApi } from '$lib/api/ollama';
    import type { Message } from '$lib/types';

    let messages = $state<Message[]>([]);
    let userInput = $state('');
    let isTyping = $state(false);

    async function sendMessage(e: SubmitEvent) {
        e.preventDefault();
        if (!userInput.trim() || !modelState.current || isTyping) return;

        const userContent = userInput;
        userInput = '';

        messages.push({ role: 'user', content: userContent });
        
        isTyping = true;
        try {
            const modelMessage = await ollamaApi.chat(
                modelState.current.model, 
                messages
            );

            messages.push(modelMessage);
        } catch (err) {
            console.error(err);
            messages.push({ role: 'assistant', content: 'Sorry, I encountered an error.' });
        } finally {
            isTyping = false;
        }
    }
</script>

<div class="chat-container">
    <header>
        <h1>Chat</h1>
        <p>Using: <strong>{modelState.current?.name ?? 'No model selected'}</strong></p>
    </header>

    <div class="message-list">
        {#each messages as msg}
            <div class="message {msg.role}">
                <span class="label">{msg.role === 'user' ? 'You' : modelState.current?.name}:</span>
                <p>{msg.content}</p>
            </div>
        {/each}

        {#if isTyping}
            <div class="message assistant typing">
                <p>The model is thinking...</p>
            </div>
        {/if}
    </div>

    <form onsubmit={sendMessage}>
        <input 
            bind:value={userInput} 
            placeholder="Type your message..." 
            disabled={!modelState.current || isTyping}
        />
        <button type="submit" disabled={!modelState.current || isTyping}>
            Send
        </button>
    </form>
</div>