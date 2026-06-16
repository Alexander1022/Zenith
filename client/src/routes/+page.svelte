<script lang="ts">
    import { Button } from '$lib/components/ui/button';
    import { Input } from '$lib/components/ui/input';
    import { Search, Sparkles, MessageSquare, Clock, Lightbulb, Mail, Code, BookOpen } from '@lucide/svelte/icons';
    import { modelState } from '$lib/model-state.svelte';
    import { chatHistory } from '$lib/chat-history.svelte';
    import { ollamaApi } from '$lib/api/ollama';
    import { goto } from '$app/navigation';
    import { onMount } from 'svelte';

    let searchQuery = $state('');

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

    async function handleSubmit(e?: SubmitEvent) {
        if (e) e.preventDefault();
        if (!searchQuery.trim()) return;

        const query = searchQuery.trim();
        searchQuery = '';
        goto(`/chat?prompt=${encodeURIComponent(query)}`);
    }

    function handleSelectSession(id: string) {
        chatHistory.activeSessionId = id;
        goto('/chat');
    }

    function handleSuggestionClick(text: string) {
        goto(`/chat?prompt=${encodeURIComponent(text)}`);
    }

    const suggestions = [
        {
            icon: Lightbulb,
            title: 'Explain concepts',
            desc: 'Explain quantum computing in simple terms',
            text: 'Explain quantum computing in simple terms'
        },
        {
            icon: Mail,
            title: 'Draft an email',
            desc: 'Write a polite email requesting a project update',
            text: 'Write a polite email requesting a project update'
        },
        {
            icon: Code,
            title: 'Write code',
            desc: 'Show me a Python function for binary search',
            text: 'Show me a Python function for binary search'
        },
        {
            icon: BookOpen,
            title: 'Creative writing',
            desc: 'Give me 5 story ideas about space exploration',
            text: 'Give me 5 story ideas about space exploration'
        }
    ];
</script>

<section class="relative flex min-h-[calc(100vh-3.5rem)] flex-col items-center justify-start overflow-y-auto bg-background px-6 py-12">
    <div class="pointer-events-none absolute inset-0 overflow-hidden">
        <div class="absolute -top-[40%] -left-[20%] h-[80%] w-[80%] rounded-full bg-primary/3 blur-[120px] dark:bg-primary/5"></div>
        <div class="absolute -right-[20%] -bottom-[40%] h-[80%] w-[80%] rounded-full bg-primary/3 blur-[120px] dark:bg-primary/5"></div>
    </div>

    <div class="relative mx-auto w-full max-w-4xl flex flex-col items-center">
        <div class="text-center mb-8">
            <h1 class="display-heading text-[clamp(3rem,8vw,5.5rem)] font-light tracking-tight text-foreground bg-gradient-to-b from-foreground via-foreground/90 to-foreground/50 bg-clip-text text-transparent">
                Zenith
            </h1>
            <p class="mt-3 text-sm text-muted-foreground max-w-md mx-auto">
                A minimal local LLM workspace.
            </p>
        </div>

        <form onsubmit={handleSubmit} class="relative w-full max-w-2xl mb-12">
            <div class="relative flex items-center group">
                <div class="absolute left-4 text-muted-foreground group-focus-within:text-primary transition-colors">
                    <Search class="h-5 w-5" />
                </div>
                <Input
                    type="text"
                    bind:value={searchQuery}
                    placeholder="Ask Zenith anything..."
                    class="h-14 pl-12 pr-32 rounded-2xl bg-card/50 border-muted/40 text-base shadow-sm focus-visible:ring-primary/50 transition-all duration-300 placeholder:text-muted-foreground/60 w-full"
                />
                <div class="absolute right-2">
                    <Button type="submit" size="sm" class="h-10 rounded-xl px-5 gap-1.5 font-medium hover:-translate-y-0.5 active:translate-y-0 transition-transform">
                        <Sparkles class="h-3.5 w-3.5" />
                        Ask
                    </Button>
                </div>
            </div>
        </form>

        {#if chatHistory.isLoaded && chatHistory.sessions.length > 0}
            <div class="w-full max-w-3xl mb-12">
                <div class="flex items-center gap-2 mb-4">
                    <h2 class="text-xs font-semibold tracking-wider text-muted-foreground/60 uppercase">
                        Recent Conversations
                    </h2>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                    {#each chatHistory.sessions.slice(0, 3) as session}
                        <button
                            onclick={() => handleSelectSession(session.id)}
                            class="group flex items-center gap-3 p-3.5 rounded-xl border bg-card/30 hover:bg-card/90 hover:border-primary/30 text-left transition-all duration-300 hover:shadow-sm cursor-pointer"
                        >
                            <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300">
                                <MessageSquare class="h-4.5 w-4.5" />
                            </div>
                            <div class="flex-1 min-w-0">
                                <p class="text-xs font-medium text-foreground truncate group-hover:text-primary transition-colors">{session.title}</p>
                                <p class="text-[10px] text-muted-foreground/70 truncate font-mono uppercase mt-0.5 tracking-wider">{session.model.split(':')[0]}</p>
                            </div>
                        </button>
                    {/each}
                </div>
            </div>
        {/if}

        <div class="w-full max-w-3xl">
            <div class="flex items-center gap-2 mb-4">
                <h2 class="text-xs font-semibold tracking-wider text-muted-foreground/60 uppercase">
                    Suggested Prompts
                </h2>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {#each suggestions as suggestion}
                    <button
                        onclick={() => handleSuggestionClick(suggestion.text)}
                        class="group flex items-start gap-4 p-4 rounded-xl border bg-card/25 hover:bg-card/75 hover:border-primary/20 text-left transition-all duration-300 hover:shadow-sm cursor-pointer"
                    >
                        <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300">
                            <suggestion.icon class="h-4.5 w-4.5" />
                        </div>
                        <div>
                            <p class="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">{suggestion.title}</p>
                            <p class="text-xs text-muted-foreground/80 mt-1 leading-relaxed">{suggestion.desc}</p>
                        </div>
                    </button>
                {/each}
            </div>
        </div>
    </div>
</section>