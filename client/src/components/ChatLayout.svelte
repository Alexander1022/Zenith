<script lang="ts">
    import ChatHeader from './ChatHeader.svelte';

    type Props = {
        modelName?: string;
        isTyping?: boolean;
        children: import('svelte').Snippet;
    };

    let { modelName, isTyping = false, children }: Props = $props();
</script>

<section class="flex h-full w-full flex-col bg-background relative overflow-hidden">
    <ChatHeader {modelName} {isTyping} />

    <div class="flex min-h-0 flex-1 flex-col w-full">
        {@render children()}
    </div>
</section>