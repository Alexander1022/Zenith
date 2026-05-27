<script lang="ts">
    import './layout.css';
    import Header from '../components/Header.svelte';

    let { children } = $props();
</script>

<main class="absolute inset-0 flex flex-col overflow-hidden bg-background">
    
    <Header />
    
    <div class="flex-1 min-h-0 relative">
        {@render children()}
    </div>

</main>