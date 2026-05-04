<script lang="ts">
    	import { Button } from '$lib/components/ui/button';

</script>

<section class="flex min-h-[calc(100vh-3.5rem)] items-center justify-center bg-background px-4">
	<div class="mx-auto max-w-2xl text-center">
		<h1 class="text-5xl font-bold tracking-tight sm:text-6xl">
			Zenith
		</h1>

		<p class="mt-4 text-lg text-muted-foreground">
			A calm interface for thinking with machines.
		</p>

		<div class="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
			<Button size="lg" href="/chat">
				Chat
			</Button>

			<Button size="lg" variant="outline" href="/settings">
				Settings
			</Button>
		</div>

		<p class="mx-auto mt-10 max-w-xl text-balance text-lg italic leading-8 text-muted-foreground">
			“A robot may not injure a human being or, through inaction, allow a human
			being to come to harm.”
		</p>
	</div>
</section>