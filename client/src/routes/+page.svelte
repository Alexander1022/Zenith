<script lang="ts">
    import { Button } from '$lib/components/ui/button';
    import { MessageSquare, Settings2 } from '@lucide/svelte/icons';
</script>

<section class="relative flex min-h-[calc(100vh-3.5rem)] items-center justify-center overflow-hidden bg-background px-4">
    
    <div class="absolute inset-0 bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:24px_24px]"></div>

    <div class="relative mx-auto max-w-2xl text-center animate-in fade-in slide-in-from-bottom-4 duration-700 ease-out">
        
        <h1 class="text-5xl font-bold tracking-tight sm:text-6xl text-foreground">
            Zenith
        </h1>

        <p class="mt-4 text-lg text-muted-foreground sm:text-xl">
            A calm interface for thinking with machines.
        </p>

        <div class="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Button size="lg" href="/chat" class="w-full sm:w-auto h-12 px-8 gap-2">
                <MessageSquare class="h-4 w-4" />
                Start Chatting
            </Button>

            <Button size="lg" variant="outline" href="/settings" class="w-full sm:w-auto h-12 px-8 gap-2 bg-background/50 backdrop-blur-sm">
                <Settings2 class="h-4 w-4" />
                Configuration
            </Button>
        </div>

        <div class="mx-auto mt-16 max-w-lg border-t pt-8">
            <blockquote class="text-center">
                <p class="text-balance text-lg italic leading-relaxed text-muted-foreground">
                    “A robot may not injure a human being or, through inaction, allow a human
                    being to come to harm.”
                </p>
                <footer class="mt-4 text-sm font-medium text-muted-foreground/50">
                    — Isaac Asimov, First Law of Robotics
                </footer>
            </blockquote>
        </div>
        
    </div>
</section>