/** Whether a wheel event will scroll something inside `container` rather than the container itself. */
function scrollsInner(target: EventTarget | null, container: HTMLElement, deltaY: number) {
	for (
		let node = target as HTMLElement | null;
		node && node !== container;
		node = node.parentElement
	) {
		if (node.scrollHeight <= node.clientHeight) continue;
		if (deltaY < 0 ? node.scrollTop > 0 : node.scrollTop + node.clientHeight < node.scrollHeight)
			return true;
	}
	return false;
}

/**
 * Tracks whether a scroll container should keep following new output at the bottom.
 * Following stops as soon as the user scrolls up (wheel, keys, dragging the scrollbar
 * or touch), and resumes only once they bring it back down to the bottom themselves.
 * Returns a cleanup function.
 */
export function trackScrollFollow(el: HTMLElement, setFollow: (follow: boolean) => void) {
	let lastTop = el.scrollTop;
	let held = false;

	const onScroll = () => {
		const movedUp = el.scrollTop < lastTop - 1;
		if (movedUp && held) setFollow(false);
		else if (!movedUp && el.scrollHeight - el.scrollTop - el.clientHeight < 24) setFollow(true);
		lastTop = el.scrollTop;
	};
	const onWheel = (e: WheelEvent) => {
		if (e.deltaY < 0 && !scrollsInner(e.target, el, e.deltaY)) setFollow(false);
	};
	const onKey = (e: KeyboardEvent) => {
		if (['ArrowUp', 'PageUp', 'Home'].includes(e.key)) setFollow(false);
	};
	const hold = () => (held = true);
	const release = () => (held = false);

	const passive = { passive: true };
	el.addEventListener('scroll', onScroll, passive);
	el.addEventListener('wheel', onWheel, passive);
	el.addEventListener('keydown', onKey);
	el.addEventListener('pointerdown', hold, passive);
	el.addEventListener('touchstart', hold, passive);
	window.addEventListener('pointerup', release, passive);
	window.addEventListener('touchend', release, passive);
	return () => {
		el.removeEventListener('scroll', onScroll);
		el.removeEventListener('wheel', onWheel);
		el.removeEventListener('keydown', onKey);
		el.removeEventListener('pointerdown', hold);
		el.removeEventListener('touchstart', hold);
		window.removeEventListener('pointerup', release);
		window.removeEventListener('touchend', release);
	};
}
