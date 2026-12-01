import { json, type RequestHandler } from '@sveltejs/kit';
import { parseSearchResults } from '$lib/server-web';

export const GET: RequestHandler = async ({ url }) => {
	const query = url.searchParams.get('q')?.trim();
	if (!query) {
		return json({ error: 'Missing query parameter q' }, { status: 400 });
	}

	try {
		const ddgUrl = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
		const response = await fetch(ddgUrl, {
			signal: AbortSignal.timeout(15000),
			headers: {
				'User-Agent':
					'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
				Accept:
					'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
				'Accept-Language': 'en-US,en;q=0.9',
				'Cache-Control': 'max-age=0'
			}
		});

		if (!response.ok) {
			return json(
				{ error: `Search request failed with status ${response.status}` },
				{ status: response.status }
			);
		}

		const html = await response.text();
		if (html.includes('anomaly-modal')) {
			return json({ error: 'DuckDuckGo CAPTCHA triggered' }, { status: 429 });
		}

		return json(parseSearchResults(html));
	} catch (err: any) {
		return json({ error: err.message || 'Failed to search' }, { status: 500 });
	}
};
