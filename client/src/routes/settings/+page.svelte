<script lang="ts">
    import { onMount } from 'svelte';
    import type { LanguageModel } from '$lib/types';
    import { modelState } from '$lib/model-state.svelte';
    import { ollamaApi } from '$lib/api/ollama';

    let models = $state<LanguageModel[]>([]);
    let isLoading = $state(true);
    let error = $state<string | null>(null);

    onMount(async () => {
        try {
            models = await ollamaApi.getModels();

            if (models.length > 0) {
                const persisted = models.find(m => m.model === modelState.current?.model);
                modelState.current = persisted ?? models[0];
            }
        } catch (e: any) {
            if(e.message === "Failed to fetch") {
                error = "Unable to connect to Ollama API. Please ensure Ollama is running and accessible.";
            } else {
                error = e.message || "An unknown error occurred while fetching models.";
            }
        } finally {
            isLoading = false;
        }
    });
</script>

<h1>Settings</h1>

{#if isLoading}
    <p>Loading models...</p>
{:else if error}
    <p>{error}</p>
{:else}
    <label>
        Select a Model:
        <select bind:value={modelState.current}>
            {#each models as model}
                <option value={model}>
                    {model.name}
                </option>
            {/each}
        </select>
    </label>
{/if}

{#if modelState.current}
    <section>
        <h2>Selected Model Details</h2>
        <ul>
            <li><strong>Name:</strong> {modelState.current.name}</li>
            <li><strong>Parameter size:</strong> {modelState.current.details.parameter_size}</li>
            <li><strong>Quantization Level:</strong> {modelState.current.details.quantization_level}</li>
        </ul>
    </section>
{/if}