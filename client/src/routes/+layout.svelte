<script lang="ts">
	import './layout.css';
	import Header from '../components/Header.svelte';

	let { children } = $props();
</script>

<Header />

<main class="absolute inset-0">
	{@render children()}
</main>
