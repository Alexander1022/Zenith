import type { LanguageModel } from './types';

class ModelState {
	current = $state<LanguageModel | null>(
		typeof window !== 'undefined'
			? JSON.parse(localStorage.getItem('selected-model') || 'null')
			: null
	);

	constructor() {
		$effect.root(() => {
			$effect(() => {
				localStorage.setItem('selected-model', JSON.stringify(this.current));
			});
		});
	}
}

export const modelState = new ModelState();
