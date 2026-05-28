<script lang="ts">
    import { Button } from '$lib/components/ui/button';
    import { MessageSquare, Settings2 } from '@lucide/svelte/icons';
</script>

<section class="relative flex min-h-[calc(100vh-3.5rem)] items-center justify-center overflow-hidden bg-background px-6">
    <div class="relative mx-auto w-full max-w-3xl">
        <h1 class="display-heading text-[clamp(4.5rem,13vw,9rem)] font-normal leading-[0.85] tracking-tight text-foreground">
            Zenith
        </h1>

        <p class="mt-7 max-w-sm text-[15px] leading-relaxed text-muted-foreground">
            A minimal environment for running local language models through Ollama.
        </p>


        <div class="mt-10 flex flex-col gap-3 sm:flex-row">
            <Button size="lg" href="/chat" class="h-11 w-full gap-2 px-8 sm:w-auto">
                <MessageSquare class="h-4 w-4" />
                Start Chatting
            </Button>
            <Button
                size="lg"
                variant="outline"
                href="/settings"
                class="h-11 w-full gap-2 px-8 sm:w-auto"
            >
                <Settings2 class="h-4 w-4" />
                Configuration
            </Button>
        </div>

        <div class="mt-16 border-t border-border/40 pt-8">
            <div class="flex gap-5">
                <div class="w-px shrink-0 self-stretch bg-border/40"></div>
                <blockquote class="space-y-3">
                    <p class="max-w-md text-sm italic leading-relaxed text-muted-foreground/45">
                        A robot may not injure a human being or, through inaction, allow a human
                        being to come to harm.
                    </p>
             
                    <footer class="font-mono text-[10px] tracking-[0.16em] uppercase text-muted-foreground/30">
                        Isaac Asimov — First Law of Robotics
                    </footer>
                </blockquote>
            </div>
        </div>

    </div>
</section>