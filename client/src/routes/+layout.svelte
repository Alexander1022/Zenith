<script lang="ts">
	import './layout.css';
	import Header from '../components/Header.svelte';

	let { children } = $props();
</script>

<Header />

<main>
	{@render children()}
</main>
