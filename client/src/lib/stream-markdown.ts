import { marked, type Token, type TokensList } from 'marked';
import DOMPurify from 'isomorphic-dompurify';

export type StableBlock = { id: number; html: string };

export function renderMarkdown(markdown: string): string {
	return DOMPurify.sanitize(marked.parse(markdown) as string);
}

/** Temporarily close syntax the model has opened but not finished, so it doesn't flash as raw text. */
export function closeOpenSyntax(markdown: string): string {
	const fences = markdown.match(/^ {0,3}(`{3,}|~{3,})/gm) ?? [];
	if (fences.length % 2 === 1) return `${markdown}\n${fences[fences.length - 1].trim()}`;
	if (fences.length) return markdown;
	let closed = markdown;
	if ((closed.match(/\*\*/g) ?? []).length % 2 === 1) closed += '**';
	if ((closed.match(/`/g) ?? []).length % 2 === 1) closed += '`';
	return closed;
}

/**
 * Renders a growing markdown string incrementally. Every top-level block except the
 * last is finished: it is rendered once and never touched again, so only the block
 * still being written is re-parsed and re-rendered as text arrives.
 */
export function createStreamRenderer() {
	let stable: StableBlock[] = [];
	let consumed = '';
	let nextId = 0;

	function renderTokens(tokens: Token[], links: TokensList['links']) {
		const list = Object.assign(tokens, { links }) as TokensList;
		return DOMPurify.sanitize(marked.parser(list));
	}

	return function update(text: string): { stable: StableBlock[]; tail: string } {
		if (!text.startsWith(consumed)) {
			stable = [];
			consumed = '';
		}
		const rest = text.slice(consumed.length);
		const tokens = marked.lexer(rest);
		let last = tokens.length - 1;
		while (last >= 0 && tokens[last].type === 'space') last--;

		if (last > 0) {
			const finished = tokens.slice(0, last);
			const added = finished
				.filter((t) => t.type !== 'space')
				.map((t) => ({ id: nextId++, html: renderTokens([t], tokens.links) }));
			stable = [...stable, ...added];
			consumed += finished.map((t) => t.raw).join('');
		}

		const tailSource = text.slice(consumed.length);
		const tail = tailSource.trim() ? renderMarkdown(closeOpenSyntax(tailSource)) : '';
		return { stable, tail };
	};
}
