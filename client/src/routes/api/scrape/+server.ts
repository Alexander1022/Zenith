import { json, type RequestHandler } from '@sveltejs/kit';

export const GET: RequestHandler = async ({ url }) => {
    const targetUrl = url.searchParams.get('url');
    if (!targetUrl) {
        return json({ error: 'Missing target URL parameter: url' }, { status: 400 });
    }

    try {
        const response = await fetch(targetUrl, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
                'Accept-Language': 'en-US,en;q=0.9',
                'Cache-Control': 'no-cache'
            }
        });

        if (!response.ok) {
            return json({ error: `Failed to fetch target URL: ${response.status}` }, { status: response.status });
        }

        const html = await response.text();
        const text = extractText(html);
        const truncated = text.substring(0, 8000); // Truncate to avoid context window overflow

        return json({ text: truncated });
    } catch (err: any) {
        return json({ error: err.message || 'Scraping failed' }, { status: 500 });
    }
};

function extractText(html: string): string {
    // Remove scripts, styles, metadata, and HTML comments
    let clean = html
        .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
        .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
        .replace(/<head[^>]*>[\s\S]*?<\/head>/gi, '')
        .replace(/<!--[\s\S]*?-->/g, '')
        // Replace HTML tags with spaces
        .replace(/<[^>]*>/g, ' ')
        // Normalize whitespace
        .replace(/\s+/g, ' ')
        .trim();

    return decodeEntities(clean);
}

function decodeEntities(str: string): string {
    return str
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#x27;/g, "'")
        .replace(/&#x2F;/g, '/')
        .replace(/&apos;/g, "'")
        .replace(/&nbsp;/g, ' ');
}
