import { json, type RequestHandler } from '@sveltejs/kit';
import { extractText } from '$lib/server-web';

export const GET: RequestHandler = async ({ url }) => {
	const targetUrl = url.searchParams.get('url');
	if (!targetUrl) {
		return json({ error: 'Missing target URL parameter: url' }, { status: 400 });
	}

	let parsed: URL;
	try {
		parsed = new URL(targetUrl);
	} catch {
		return json({ error: 'Invalid target URL' }, { status: 400 });
	}
	if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password) {
		return json(
			{ error: 'Only HTTP and HTTPS URLs without credentials are supported' },
			{ status: 400 }
		);
	}

	try {
		const response = await fetch(parsed, {
			signal: AbortSignal.timeout(15000),
			headers: {
				'User-Agent':
					'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
				Accept:
					'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
				'Accept-Language': 'en-US,en;q=0.9',
				'Cache-Control': 'no-cache'
			}
		});

		if (!response.ok) {
			return json(
				{ error: `Failed to fetch target URL: ${response.status}` },
				{ status: response.status }
			);
		}

		const contentType = response.headers.get('content-type') ?? '';
		if (!/^(text\/|application\/xhtml\+xml)/i.test(contentType)) {
			return json({ error: 'The URL does not contain a text document' }, { status: 415 });
		}
		const html = await response.text();
		const text = /html/i.test(contentType) ? extractText(html) : html.trim();
		const truncated = text.substring(0, 8000); // Truncate to avoid context window overflow

		return json({ text: truncated });
	} catch (err: any) {
		return json({ error: err.message || 'Scraping failed' }, { status: 500 });
	}
};
