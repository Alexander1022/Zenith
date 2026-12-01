<script lang="ts">
	import './layout.css';
	import Header from '../components/Header.svelte';
	import favicon from '$lib/assets/favicon.svg';

	let { children } = $props();
</script>

<svelte:head>
	<title>Zenith — Local AI workspace</title>
	<link rel="icon" href={favicon} />
</svelte:head>

<div class="absolute inset-0 flex flex-col overflow-hidden bg-background">
	<Header />

	<div class="relative min-h-0 flex-1">
		{@render children()}
	</div>
</div>
