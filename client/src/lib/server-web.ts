export function decodeEntities(text: string): string {
	return text.replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (entity, code: string) => {
		const names: Record<string, string> = {
			amp: '&',
			lt: '<',
			gt: '>',
			quot: '"',
			apos: "'",
			nbsp: ' '
		};
		if (!code.startsWith('#')) return names[code.toLowerCase()] ?? entity;
		const value =
			code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
		return value > 0 && value <= 0x10ffff ? String.fromCodePoint(value) : entity;
	});
}

function plainText(html: string) {
	return decodeEntities(html.replace(/<[^>]*>/g, ' '))
		.replace(/\s+/g, ' ')
		.trim();
}

export function parseSearchResults(html: string) {
	const results: { title: string; url: string; snippet: string }[] = [];
	// Title anchors delimit result blocks; URL labels are not page titles.
	const anchors = [
		...html.matchAll(/<a\b([^>]*\bclass=["'][^"']*\bresult__a\b[^"']*["'][^>]*)>([\s\S]*?)<\/a>/gi)
	];
	for (let i = 0; i < anchors.length && results.length < 5; i++) {
		const match = anchors[i];
		const href = match[1].match(/\bhref=["']([^"']+)["']/i)?.[1];
		if (!href) continue;
		try {
			const link = new URL(decodeEntities(href), 'https://duckduckgo.com');
			const target = new URL(link.searchParams.get('uddg') ?? link.href);
			if (!['http:', 'https:'].includes(target.protocol)) continue;
			const block = html.slice(
				match.index! + match[0].length,
				anchors[i + 1]?.index ?? html.length
			);
			const snippet =
				block.match(
					/<(?:a|div)\b[^>]*class=["'][^"']*\bresult__snippet\b[^"']*["'][^>]*>([\s\S]*?)<\/(?:a|div)>/i
				)?.[1] ?? '';
			results.push({ title: plainText(match[2]), url: target.href, snippet: plainText(snippet) });
		} catch {
			/* Ignore malformed result URLs without losing other results. */
		}
	}
	return results;
}

export function extractText(html: string) {
	return plainText(
		html.replace(/<(script|style|head)\b[^>]*>[\s\S]*?<\/\1>/gi, '').replace(/<!--[\s\S]*?-->/g, '')
	);
}
