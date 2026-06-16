<script lang="ts">
  import { onMount } from 'svelte';
  import { Cloud } from '@lucide/svelte/icons';
  import type { LanguageModel } from '$lib/types';
  import { modelState } from '$lib/model-state.svelte';
  import { ollamaApi } from '$lib/api/ollama';
  import { PARAMETER_CONFIG } from '$lib/constants';

  import * as Card from '$lib/components/ui/card';
  import * as Select from '$lib/components/ui/select';
  import * as Alert from '$lib/components/ui/alert';
  import { Textarea } from '$lib/components/ui/textarea';

  let models = $state<LanguageModel[]>([]);
  let isLoading = $state(true);
  let error = $state<string | null>(null);
  let selectedModelId = $state<string>("");

  let lastNumPredict = $state(2048);

  $effect(() => {
    if (modelState.numPredict > 0) {
      lastNumPredict = modelState.numPredict;
    }
  });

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

<div class="h-full w-full overflow-y-auto">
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

        <div class="space-y-4 pt-6 border-t mt-6">
          <h3 class="text-sm font-semibold tracking-wide text-foreground uppercase">Advanced Parameters</h3>
          
          <div class="space-y-2">
            <div class="flex justify-between items-center">
              <label for="temperature" class="text-sm font-medium leading-none">
                Temperature
              </label>
              <span class="text-xs font-mono bg-muted px-2 py-0.5 rounded">{modelState.temperature}</span>
            </div>
            <p class="text-xs text-muted-foreground">
              Controls randomness. Higher values (e.g. 1.0) make responses more creative, while lower values (e.g. 0.2) make them more focused and deterministic.
            </p>
            <div class="flex gap-4 items-center">
              <input 
                id="temperature" 
                type="range" 
                min={PARAMETER_CONFIG.TEMPERATURE.MIN} 
                max={PARAMETER_CONFIG.TEMPERATURE.MAX} 
                step={PARAMETER_CONFIG.TEMPERATURE.STEP} 
                bind:value={modelState.temperature} 
                class="w-full h-1.5 bg-secondary rounded-lg appearance-none cursor-pointer accent-primary"
              />
            </div>
          </div>

          <!-- Context Window -->
          <div class="space-y-2 pt-2">
            <div class="flex justify-between items-center">
              <label for="num-ctx" class="text-sm font-medium leading-none">
                Context Window (num_ctx)
              </label>
              <span class="text-xs font-mono bg-muted px-2 py-0.5 rounded">
                {modelState.numCtx.toLocaleString()} tokens
              </span>
            </div>
            <p class="text-xs text-muted-foreground">
              Max combined tokens for history, prompt, and web search results. A larger window helps process longer inputs and search context.
            </p>
            <div class="flex gap-4 items-center">
              <input 
                id="num-ctx" 
                type="range" 
                min={PARAMETER_CONFIG.NUM_CTX.MIN} 
                max={PARAMETER_CONFIG.NUM_CTX.MAX} 
                step={PARAMETER_CONFIG.NUM_CTX.STEP} 
                bind:value={modelState.numCtx} 
                class="w-full h-1.5 bg-secondary rounded-lg appearance-none cursor-pointer accent-primary"
              />
            </div>
            <div class="flex gap-2 pt-1 justify-end">
              {#each PARAMETER_CONFIG.NUM_CTX.PRESETS as size}
                <button 
                  type="button"
                  onclick={() => modelState.numCtx = size}
                  class="text-[10px] bg-muted hover:bg-accent px-1.5 py-0.5 rounded font-mono transition-colors"
                >
                  {size >= 1024 ? `${size / 1024}k` : size}
                </button>
              {/each}
            </div>
          </div>

          <!-- Max Output Tokens -->
          <div class="space-y-2 pt-2">
            <div class="flex justify-between items-center">
              <label for="num-predict" class="text-sm font-medium leading-none">
                Max Output Tokens (num_predict)
              </label>
              <div class="flex items-center gap-3">
                <label class="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer select-none">
                  <input 
                    type="checkbox" 
                    checked={modelState.numPredict === -1} 
                    onchange={(e) => {
                      if (e.currentTarget.checked) {
                        modelState.numPredict = -1;
                      } else {
                        modelState.numPredict = lastNumPredict;
                      }
                    }}
                    class="rounded border-muted bg-secondary text-primary focus:ring-primary h-3.5 w-3.5"
                  />
                  <span>Unlimited</span>
                </label>
                <span class="text-xs font-mono bg-muted px-2 py-0.5 rounded">
                  {modelState.numPredict === -1 ? 'Unlimited' : `${modelState.numPredict.toLocaleString()} tokens`}
                </span>
              </div>
            </div>
            <p class="text-xs text-muted-foreground">
              Limits the maximum length of the generated response text in tokens.
            </p>
            <div class="flex gap-4 items-center">
              <input 
                id="num-predict" 
                type="range" 
                min={PARAMETER_CONFIG.NUM_PREDICT.MIN} 
                max={PARAMETER_CONFIG.NUM_PREDICT.MAX} 
                step={PARAMETER_CONFIG.NUM_PREDICT.STEP} 
                disabled={modelState.numPredict === -1}
                value={modelState.numPredict === -1 ? lastNumPredict : modelState.numPredict} 
                oninput={(e) => {
                  const val = parseInt(e.currentTarget.value);
                  modelState.numPredict = val;
                  lastNumPredict = val;
                }}
                class="w-full h-1.5 bg-secondary rounded-lg appearance-none cursor-pointer accent-primary disabled:opacity-30 disabled:cursor-not-allowed"
              />
            </div>
            <div class="flex gap-2 pt-1 justify-end">
              {#each PARAMETER_CONFIG.NUM_PREDICT.PRESETS as size}
                <button 
                  type="button"
                  disabled={modelState.numPredict === -1}
                  onclick={() => { modelState.numPredict = size; lastNumPredict = size; }}
                  class="text-[10px] bg-muted hover:bg-accent disabled:opacity-30 disabled:pointer-events-none px-1.5 py-0.5 rounded font-mono transition-colors"
                >
                  {size >= 1024 ? `${size / 1024}k` : size}
                </button>
              {/each}
            </div>
          </div>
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
</div>