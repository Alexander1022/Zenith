<script lang="ts">
	import { page } from '$app/state';
	import { Button } from '$lib/components/ui/button';

	const links = [
		{ href: '/', label: 'home' },
		{ href: '/chat', label: 'chat' },
		{ href: '/settings', label: 'settings' }
	];

	function isActive(href: string) {
		if (href === '/') {
			return page.url.pathname === '/';
		}

		return page.url.pathname.startsWith(href);
	}
</script>

<header class="border-b bg-background">
	<nav class="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
		<a href="/" class="font-display-head text-2xl"> Zenith </a>

		<div class="flex items-center gap-2">
			{#each links as link}
				<Button variant={isActive(link.href) ? 'secondary' : 'ghost'} size="sm" href={link.href}>
					{link.label}
				</Button>
			{/each}
		</div>
	</nav>
</header>
