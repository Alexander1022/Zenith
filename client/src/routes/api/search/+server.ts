import { json, type RequestHandler } from '@sveltejs/kit';

export const GET: RequestHandler = async ({ url }) => {
    const query = url.searchParams.get('q');
    if (!query) {
        return json({ error: 'Missing query parameter q' }, { status: 400 });
    }

    try {
        // TODO: Add more search engines
        // Some of these weirdos could want Google or Bing

        const ddgUrl = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
        const response = await fetch(ddgUrl, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
                'Accept-Language': 'en-US,en;q=0.9',
                'Cache-Control': 'max-age=0'
            }
        });

        if (!response.ok) {
            return json({ error: `Search request failed with status ${response.status}` }, { status: response.status });
        }

        const html = await response.text();
        if (html.includes('anomaly-modal')) {
            return json({ error: 'DuckDuckGo CAPTCHA triggered' }, { status: 429 });
        }

        const results: { title: string; url: string; snippet: string }[] = [];
        const regex = /<h2 class=\"result__title\">[\s\S]*?<a class=\"result__url\"[^>]*?href=\"[^\"]*?uddg=([^\"]*?)(?:&amp;rut=[^\"]*?)?\">([\s\S]*?)<\/a>[\s\S]*?<a class=\"result__snippet\"[^>]*?>([\s\S]*?)<\/a>/gi;

        let match;
        while ((match = regex.exec(html)) !== null) {
            const url = decodeURIComponent(match[1]);
            const rawTitle = match[2].replace(/<[^>]*>/g, '').trim();
            const rawSnippet = match[3].replace(/<[^>]*>/g, '').trim();

            const title = decodeEntities(rawTitle);
            const snippet = decodeEntities(rawSnippet);

            results.push({ title, url, snippet });
        }
        // TODO: Add support for customizing the number of search results
        return json(results.slice(0, 5));
    } catch (err: any) {
        return json({ error: err.message || 'Failed to search' }, { status: 500 });
    }
};

function decodeEntities(str: string): string {
    return str
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#x27;/g, "'")
        .replace(/&#x2F;/g, '/')
        .replace(/&apos;/g, "'");
}
