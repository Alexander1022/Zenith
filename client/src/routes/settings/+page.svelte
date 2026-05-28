<script lang="ts">
  import { onMount } from 'svelte';
  import { Cloud } from '@lucide/svelte/icons';
  import type { LanguageModel } from '$lib/types';
  import { modelState } from '$lib/model-state.svelte';
  import { ollamaApi } from '$lib/api/ollama';

  import * as Card from '$lib/components/ui/card';
  import * as Select from '$lib/components/ui/select';
  import * as Alert from '$lib/components/ui/alert';
  import { Textarea } from '$lib/components/ui/textarea';

  let models = $state<LanguageModel[]>([]);
  let isLoading = $state(true);
  let error = $state<string | null>(null);
  let selectedModelId = $state<string>("");

  onMount(async () => {
    try {
      models = await ollamaApi.getModels();
      if (models.length > 0) {
        const persisted = models.find(m => m.model === modelState.currentModel?.model);
        modelState.currentModel = persisted ?? models[0];
        
        if (modelState.currentModel) {
          selectedModelId = modelState.currentModel.model;
        }
      }
    } catch (e: any) {
      if (e.message === "Failed to fetch") {
        error = "Unable to connect to Ollama API. Please ensure Ollama is running and accessible.";
      } else {
        error = e.message || "An unknown error occurred while fetching models.";
      }
    } finally {
      isLoading = false;
    }
  });

  $effect(() => {
    if (selectedModelId && models.length > 0) {
      const found = models.find(m => m.model === selectedModelId);
      if (found) {
        modelState.currentModel = found;
      }
    }
  });

  let triggerLabel = $derived(
    models.find(m => m.model === selectedModelId)?.name || "Select a model..."
  );
</script>

<div class="container mx-auto max-w-2xl py-10 px-4">
  <Card.Root>
    <Card.Header>
      <Card.Title>Settings</Card.Title>
      <Card.Description>Configure Zenith and select your active language model.</Card.Description>
    </Card.Header>
    <Card.Content class="space-y-6">
      
      {#if isLoading}
        <div class="flex items-center justify-center py-6 text-muted-foreground">
          <p>Loading models...</p>
        </div>
      {:else if error}
        <Alert.Root variant="destructive">
          <Alert.Title>Connection Error</Alert.Title>
          <Alert.Description>{error}</Alert.Description>
        </Alert.Root>
      {:else}
        <div class="space-y-3">
          <label for="model-select" class="text-sm font-medium leading-none">
            Select a Model
          </label>

          <Select.Root type="single" bind:value={selectedModelId}>
            <Select.Trigger id="model-select" class="w-full">
              {triggerLabel}
            </Select.Trigger>
          
            <Select.Content>
              {#each models as model}
                <Select.Item value={model.model} label={model.name}>
                  <div class="flex items-center justify-between w-full">
                    <span>{model.name}</span>
                  </div>
                </Select.Item>
              {/each}
            </Select.Content>
          </Select.Root>
        </div>

        <div class="space-y-3 pt-4 border-t mt-6">
          <label for="system-prompt" class="text-sm font-medium leading-none">
              System Prompt <span class="text-muted-foreground font-normal">(Optional)</span>
          </label>
          
          <p class="text-xs text-muted-foreground">
              Instructions that define how the AI should behave. This will be applied to all new chats.
          </p>
          
          <Textarea 
              id="system-prompt"
              bind:value={modelState.systemPrompt}
              placeholder="You are a helpful assistant called Zenith. You are always funny and witty in your responses. You love making jokes."
              class="min-h-25 resize-y"
          />
        </div>
      {/if}

      {#if modelState.currentModel && !isLoading && !error}
        <div class="rounded-lg border bg-card text-card-foreground shadow-sm p-4 mt-6">
          <h3 class="font-semibold tracking-tight mb-4 flex items-center gap-2">
            Model Details
            {#if modelState.currentModel.remote_model}
              <Cloud class="h-4 w-4 text-blue-500" />
            {/if}
          </h3>
          <dl class="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2">
            <div class="sm:col-span-1">
              <dt class="text-sm font-medium text-muted-foreground">Name</dt>
              <dd class="mt-1 text-sm text-foreground">{modelState.currentModel.name}</dd>
            </div>
            <div class="sm:col-span-1">
              <dt class="text-sm font-medium text-muted-foreground">Environment</dt>
              <dd class="mt-1 text-sm text-foreground">
                {modelState.currentModel.remote_model ? 'Cloud (Remote)' : 'Local'}
              </dd>
            </div>
            <div class="sm:col-span-1">
              <dt class="text-sm font-medium text-muted-foreground">Parameter Size</dt>
              <dd class="mt-1 text-sm text-foreground">{modelState.currentModel.details.parameter_size || 'N/A'}</dd>
            </div>
            <div class="sm:col-span-1">
              <dt class="text-sm font-medium text-muted-foreground">Quantization</dt>
              <dd class="mt-1 text-sm text-foreground">{modelState.currentModel.details.quantization_level || 'N/A'}</dd>
            </div>
          </dl>
        </div>
      {/if}

    </Card.Content>
  </Card.Root>
</div>