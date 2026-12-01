<script lang="ts">
	import { onMount } from 'svelte';
	import { fade, fly, slide } from 'svelte/transition';
	import { Cloud, Settings2, Sparkles, Cpu, SlidersHorizontal, Info } from '@lucide/svelte/icons';
	import type { LanguageModel } from '$lib/types';
	import { modelState } from '$lib/model-state.svelte';
	import { ollamaApi } from '$lib/api/ollama';
	import { PARAMETER_CONFIG } from '$lib/constants';

	import * as Card from '$lib/components/ui/card';
	import * as Select from '$lib/components/ui/select';
	import * as Alert from '$lib/components/ui/alert';
	import { Textarea } from '$lib/components/ui/textarea';
	import { Badge } from '$lib/components/ui/badge';

	let models = $state<LanguageModel[]>([]);
	let isLoading = $state(true);
	let error = $state<string | null>(null);
	let selectedModelId = $state<string>('');

	let lastNumPredict = $state(2048);

	$effect(() => {
		if (modelState.numPredict > 0) {
			lastNumPredict = modelState.numPredict;
		}
	});

	onMount(async () => {
		try {
			models = await ollamaApi.getModels(true);
			if (models.length === 0) modelState.currentModel = null;
			if (models.length > 0) {
				const persisted = models.find((m) => m.model === modelState.currentModel?.model);
				modelState.currentModel = persisted ?? models[0];

				if (modelState.currentModel) {
					selectedModelId = modelState.currentModel.model;
				}
			}
		} catch (e: any) {
			if (e.message === 'Failed to fetch') {
				error = 'Unable to connect to Ollama API. Please ensure Ollama is running and accessible.';
			} else {
				error = e.message || 'An unknown error occurred while fetching models.';
			}
		} finally {
			isLoading = false;
		}
	});

	$effect(() => {
		if (selectedModelId && models.length > 0) {
			const found = models.find((m) => m.model === selectedModelId);
			if (found) {
				modelState.currentModel = found;
			}
		}
	});

	let triggerLabel = $derived(
		models.find((m) => m.model === selectedModelId)?.name || 'Select a model...'
	);
	let selectedModel = $derived(models.find((m) => m.model === selectedModelId));
</script>

<div class="h-full w-full overflow-y-auto bg-gradient-to-b from-background to-muted/30">
	<div class="container mx-auto max-w-3xl px-6 py-12">
		<div class="mb-10 space-y-2" in:fly={{ y: -10, duration: 400 }}>
			<h1 class="font-display-head flex items-center gap-3 text-6xl">
				<Settings2 class="h-8 w-8 text-primary" />
				Settings
			</h1>
			<p class="text-lg text-muted-foreground">
				Configure Zenith and personalize your AI experience.
			</p>
		</div>

		<div class="space-y-8 pb-12">
			{#if isLoading}
				<div class="flex items-center justify-center py-12 text-muted-foreground" in:fade>
					<div class="h-8 w-8 animate-spin rounded-full border-b-2 border-primary"></div>
				</div>
			{:else if error}
				<div in:fade>
					<Alert.Root variant="destructive">
						<Alert.Title>Connection Error</Alert.Title>
						<Alert.Description>{error}</Alert.Description>
					</Alert.Root>
				</div>
			{/if}
			<!-- Model Selection Card -->
			<div in:fly={{ y: 20, duration: 300, delay: 50 }}>
				<Card.Root class="overflow-hidden border-muted/60 shadow-sm transition-all hover:shadow-md">
					<div class="flex items-center gap-2 border-b border-muted/50 bg-secondary/50 px-6 py-4">
						<Cpu class="h-5 w-5 text-primary" />
						<h2 class="font-display-head text-3xl">Active Model</h2>
					</div>
					<Card.Content class="p-6">
						<div class="space-y-4">
							{#if !isLoading && !error && models.length === 0}
								<p role="status" class="text-sm text-muted-foreground">
									No models installed. Run <code>ollama pull llama3.2</code>, then reload this page.
								</p>
							{/if}
							<div class="flex flex-col space-y-1.5">
								<label
									for="model-select"
									class="text-sm leading-none font-medium text-foreground/80"
								>
									Select your language model
								</label>
								<p class="mb-3 text-sm text-muted-foreground">
									Choose the AI model that will power your conversations.
								</p>
							</div>

							<Select.Root type="single" bind:value={selectedModelId}>
								<Select.Trigger
									disabled={isLoading || !!error || models.length === 0}
									id="model-select"
									class="h-11 w-full text-base sm:w-[400px]"
								>
									<span class="flex min-w-0 items-center gap-2">
										<span class="truncate">{triggerLabel}</span>
										{#if selectedModel?.capabilities?.includes('tools')}
											<Badge variant="secondary">Tool use</Badge>
										{/if}
									</span>
								</Select.Trigger>

								<Select.Content>
									{#each models as model}
										<Select.Item value={model.model} label={model.name}>
											<div class="flex min-w-0 flex-1 items-center justify-between gap-3 pr-5">
												<span class="truncate">{model.name}</span>
												{#if model.capabilities?.includes('tools')}
													<Badge variant="secondary">Tool use</Badge>
												{/if}
											</div>
										</Select.Item>
									{/each}
								</Select.Content>
							</Select.Root>
							<p class="text-xs text-muted-foreground">
								The Tool use badge marks models that support tool calling for agents.
							</p>
						</div>
					</Card.Content>
				</Card.Root>
			</div>

			<!-- System Prompt Card -->
			<div in:fly={{ y: 20, duration: 300, delay: 100 }}>
				<Card.Root class="overflow-hidden border-muted/60 shadow-sm transition-all hover:shadow-md">
					<div class="flex items-center gap-2 border-b border-muted/50 bg-secondary/50 px-6 py-4">
						<Sparkles class="h-5 w-5 text-primary" />
						<h2 class="font-display-head text-3xl">System Prompt</h2>
					</div>
					<Card.Content class="p-6">
						<div class="space-y-4">
							<p class="text-sm text-muted-foreground">
								Instructions that define how the AI should behave. This will be applied to all new
								chats as the underlying context.
							</p>

							<Textarea
								id="system-prompt"
								bind:value={modelState.systemPrompt}
								placeholder="You are a helpful assistant called Zenith. You are always funny and witty in your responses. You love making jokes."
								class="min-h-32 resize-y bg-muted/30 p-4 text-base transition-colors focus:bg-background"
							/>
						</div>
					</Card.Content>
				</Card.Root>
			</div>

			<!-- Advanced Parameters Card -->
			<div in:fly={{ y: 20, duration: 300, delay: 150 }}>
				<Card.Root class="overflow-hidden border-muted/60 shadow-sm transition-all hover:shadow-md">
					<div class="flex items-center gap-2 border-b border-muted/50 bg-secondary/50 px-6 py-4">
						<SlidersHorizontal class="h-5 w-5 text-primary" />
						<h2 class="font-display-head text-3xl">Advanced Parameters</h2>
					</div>
					<Card.Content class="space-y-8 p-6">
						<div class="space-y-3">
							<div class="flex flex-wrap items-center justify-between gap-3">
								<label
									for="temperature"
									class="text-sm leading-none font-medium text-foreground/80"
								>
									Temperature
								</label>
								<span
									class="rounded-md border border-muted bg-muted/50 px-2.5 py-1 font-mono text-sm text-foreground"
								>
									{modelState.temperature.toFixed(2)}
								</span>
							</div>
							<p class="text-sm text-muted-foreground">
								Controls randomness. Higher values (e.g. 1.0) make responses more creative, while
								lower values (e.g. 0.2) make them more focused and deterministic.
							</p>
							<div class="flex items-center gap-4 pt-2">
								<input
									id="temperature"
									type="range"
									min={PARAMETER_CONFIG.TEMPERATURE.MIN}
									max={PARAMETER_CONFIG.TEMPERATURE.MAX}
									step={PARAMETER_CONFIG.TEMPERATURE.STEP}
									bind:value={modelState.temperature}
									class="h-2 w-full cursor-pointer appearance-none rounded-lg bg-secondary accent-primary"
								/>
							</div>
						</div>

						<!-- Context Window -->
						<div class="space-y-3 border-t border-border/50 pt-4">
							<div class="flex flex-wrap items-center justify-between gap-3">
								<label for="num-ctx" class="text-sm leading-none font-medium text-foreground/80">
									Context Window (num_ctx)
								</label>
								<span
									class="rounded-md border border-muted bg-muted/50 px-2.5 py-1 font-mono text-sm text-foreground"
								>
									{modelState.numCtx.toLocaleString()} tokens
								</span>
							</div>
							<p class="text-sm text-muted-foreground">
								Max combined tokens for history, prompt, and web search results. A larger window
								helps process longer inputs and search context.
							</p>
							<div class="flex items-center gap-4 pt-2">
								<input
									id="num-ctx"
									type="range"
									min={PARAMETER_CONFIG.NUM_CTX.MIN}
									max={PARAMETER_CONFIG.NUM_CTX.MAX}
									step={PARAMETER_CONFIG.NUM_CTX.STEP}
									bind:value={modelState.numCtx}
									class="h-2 w-full cursor-pointer appearance-none rounded-lg bg-secondary accent-primary"
								/>
							</div>
							<div class="flex flex-wrap gap-2 pt-2">
								{#each PARAMETER_CONFIG.NUM_CTX.PRESETS as size}
									<button
										type="button"
										onclick={() => (modelState.numCtx = size)}
										class="rounded-md border border-transparent bg-muted px-2.5 py-1 font-mono text-xs transition-colors hover:border-primary/50 hover:bg-primary hover:text-primary-foreground"
									>
										{size >= 1024 ? `${size / 1024}k` : size}
									</button>
								{/each}
							</div>
						</div>

						<!-- Max Output Tokens -->
						<div class="space-y-3 border-t border-border/50 pt-4">
							<div class="flex flex-wrap items-center justify-between gap-3">
								<label
									for="num-predict"
									class="text-sm leading-none font-medium text-foreground/80"
								>
									Max Output Tokens (num_predict)
								</label>
								<div class="flex items-center gap-4">
									<label
										class="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground transition-colors select-none hover:text-foreground"
									>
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
											class="h-4 w-4 rounded border-muted bg-secondary text-primary focus:ring-primary focus:ring-offset-background"
										/>
										<span>Unlimited</span>
									</label>
									<span
										class="min-w-[100px] rounded-md border border-muted bg-muted/50 px-2.5 py-1 text-center font-mono text-sm text-foreground"
									>
										{modelState.numPredict === -1
											? 'Unlimited'
											: `${modelState.numPredict.toLocaleString()} tokens`}
									</span>
								</div>
							</div>
							<p class="text-sm text-muted-foreground">
								Limits the maximum length of the generated response text in tokens.
							</p>
							<div class="flex items-center gap-4 pt-2">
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
									class="h-2 w-full cursor-pointer appearance-none rounded-lg bg-secondary accent-primary disabled:cursor-not-allowed disabled:opacity-30"
								/>
							</div>
							<div class="flex flex-wrap gap-2 pt-2">
								{#each PARAMETER_CONFIG.NUM_PREDICT.PRESETS as size}
									<button
										type="button"
										disabled={modelState.numPredict === -1}
										onclick={() => {
											modelState.numPredict = size;
											lastNumPredict = size;
										}}
										class="rounded-md border border-transparent bg-muted px-2.5 py-1 font-mono text-xs transition-colors hover:border-primary/50 hover:bg-primary hover:text-primary-foreground disabled:pointer-events-none disabled:opacity-30"
									>
										{size >= 1024 ? `${size / 1024}k` : size}
									</button>
								{/each}
							</div>
						</div>
					</Card.Content>
				</Card.Root>
			</div>

			{#if modelState.currentModel && !isLoading && !error}
				<div in:slide={{ duration: 300, delay: 200 }}>
					<Card.Root class="overflow-hidden border-border bg-card shadow-sm">
						<div class="flex items-center gap-2 border-b border-primary/10 px-6 py-4">
							<Info class="h-5 w-5 text-primary" />
							<h3 class="font-display-head text-3xl text-foreground">
								Model Info: {modelState.currentModel.name}
							</h3>
							{#if modelState.currentModel.remote_model}
								<div
									class="ml-auto flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-muted-foreground"
								>
									<Cloud class="h-3.5 w-3.5" />
									Cloud
								</div>
							{/if}
						</div>
						<div class="p-6">
							<dl class="grid grid-cols-1 gap-x-6 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
								<div class="flex flex-col gap-1">
									<dt class="text-sm font-medium text-muted-foreground">Name</dt>
									<dd
										class="truncate text-sm font-semibold text-foreground"
										title={modelState.currentModel.name}
									>
										{modelState.currentModel.name}
									</dd>
								</div>
								<div class="flex flex-col gap-1">
									<dt class="text-sm font-medium text-muted-foreground">Environment</dt>
									<dd class="text-sm font-semibold text-foreground">
										{modelState.currentModel.remote_model ? 'Cloud (Remote)' : 'Local Hardware'}
									</dd>
								</div>
								<div class="flex flex-col gap-1">
									<dt class="text-sm font-medium text-muted-foreground">Parameters</dt>
									<dd class="text-sm font-semibold text-foreground">
										{modelState.currentModel.details?.parameter_size || 'Unknown'}
									</dd>
								</div>
								<div class="flex flex-col gap-1">
									<dt class="text-sm font-medium text-muted-foreground">Quantization</dt>
									<dd class="text-sm font-semibold text-foreground">
										{modelState.currentModel.details?.quantization_level || 'Unknown'}
									</dd>
								</div>
							</dl>
							<div class="mt-6 flex flex-wrap items-center gap-3 border-t border-primary/10 pt-4">
								<span class="text-sm font-medium text-muted-foreground"
									>Tool calling for agents</span
								>
								{#if modelState.currentModel.capabilities?.includes('tools')}
									<Badge variant="secondary">Supported</Badge>
								{:else if modelState.currentModel.capabilities}
									<Badge variant="outline">Not supported</Badge>
								{:else}
									<Badge variant="outline">Unknown</Badge>
								{/if}
							</div>
						</div>
					</Card.Root>
				</div>
			{/if}
		</div>
	</div>
</div>
