/**
 * Reveals streamed text at a steady pace instead of in the bursts the network delivers.
 * The speed grows with the backlog, so the display never falls far behind; once the
 * stream ends, whatever is left drains in a fraction of a second.
 * Must be called during component initialisation.
 */
export function smoothReveal(getText: () => string, getActive: () => boolean) {
	const reducedMotion =
		typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
	let shown = $state(getActive() && !reducedMotion ? 0 : getText().length);
	let position = shown;
	let frame = 0;
	let lastTime = 0;

	function step(now: number) {
		const length = getText().length;
		const elapsed = lastTime ? Math.min(now - lastTime, 100) : 16;
		lastTime = now;
		const backlog = length - position;
		if (backlog <= 0) {
			position = shown = length;
			frame = lastTime = 0;
			return;
		}
		// Characters per second: a calm minimum, or enough to clear the backlog in
		// ~0.5 s while streaming and ~0.2 s once the model has finished.
		const rate = Math.max(45, backlog / (getActive() ? 0.5 : 0.2));
		position = Math.min(length, position + (rate * elapsed) / 1000);
		shown = Math.floor(position);
		frame = requestAnimationFrame(step);
	}

	$effect(() => {
		const length = getText().length;
		const active = getActive();
		if (length < position || reducedMotion || (!active && !frame)) {
			// Replaced text, reduced motion, or a message that isn't streaming: show it all at once.
			cancelAnimationFrame(frame);
			position = shown = length;
			frame = lastTime = 0;
		} else if (length > position && !frame) {
			frame = requestAnimationFrame(step);
		}
	});

	$effect(() => () => cancelAnimationFrame(frame));

	return {
		get text() {
			return getText().slice(0, shown);
		},
		get done() {
			return shown >= getText().length;
		}
	};
}
