import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const server = await createServer({
	server: { middlewareMode: true, hmr: false, ws: false },
	appType: 'custom'
});
const { ollamaApi } = await server.ssrLoadModule('/src/lib/api/ollama.ts');
const { parseSearchResults, extractText } = await server.ssrLoadModule('/src/lib/server-web.ts');
const { GET: scrape } = await server.ssrLoadModule('/src/routes/api/scrape/+server.ts');
const originalFetch = globalThis.fetch;
after(async () => {
	globalThis.fetch = originalFetch;
	await server.close();
});

test('model badges use reported capabilities without extra metadata requests', async () => {
	const models = [
		{ model: 'agent', name: 'agent', capabilities: ['completion', 'tools'] },
		{ model: 'plain', name: 'plain', capabilities: ['completion'] }
	];
	let calls = 0;
	globalThis.fetch = async (url) => {
		assert.ok(url.endsWith('/tags'));
		calls++;
		return Response.json({ models });
	};
	assert.deepEqual(await ollamaApi.getModels(true), models);
	assert.equal(calls, 1);
});

test('older model lists use show metadata and preserve unknown support on failure', async () => {
	const models = ['agent', 'plain', 'failed', 'unknown'].map((model) => ({ model, name: model }));
	globalThis.fetch = async (url, options) => {
		if (url.endsWith('/tags')) return Response.json({ models });
		assert.ok(url.endsWith('/show'));
		assert.equal(options.method, 'POST');
		const { model } = JSON.parse(options.body);
		if (model === 'failed') return new Response('', { status: 500 });
		if (model === 'unknown') return Response.json({});
		return Response.json({ capabilities: model === 'agent' ? ['tools'] : [] });
	};
	const result = await ollamaApi.getModels(true);
	assert.deepEqual(result[0].capabilities, ['tools']);
	assert.deepEqual(result[1].capabilities, []);
	assert.equal(result[2].capabilities, undefined);
	assert.equal(result[3].capabilities, undefined);
	assert.equal(result.length, models.length);
});

test('capability enrichment is optional for the normal chat model lookup', async () => {
	globalThis.fetch = async (url) => {
		assert.ok(url.endsWith('/tags'));
		return Response.json({ models: [{ model: 'test', name: 'test' }] });
	};
	assert.deepEqual(await ollamaApi.getModels(), [{ model: 'test', name: 'test' }]);
});

function streamed(parts) {
	return new Response(
		new ReadableStream({
			start(controller) {
				for (const part of parts) controller.enqueue(new TextEncoder().encode(part));
				controller.close();
			}
		})
	);
}

test('chat handles fragmented NDJSON and a final line without newline', async () => {
	let payload;
	globalThis.fetch = async (_, options) => {
		payload = JSON.parse(options.body);
		return streamed([
			'{"message":{"content":"Hel',
			'lo"}}\n{"message":{"content":" world"},"done":true}'
		]);
	};
	let content = '';
	const result = await ollamaApi.chat(
		'test',
		[{ role: 'user', content: 'hello', searchStatus: 'searching' }],
		(token) => (content += token)
	);
	assert.equal(result.content, 'Hello world');
	assert.equal(content, result.content);
	assert.deepEqual(payload.messages, [{ role: 'user', content: 'hello' }]);
});

test('Ollama stream errors reach callers instead of disappearing', async () => {
	globalThis.fetch = async () => streamed(['{"error":"model is unavailable"}\n']);
	await assert.rejects(
		ollamaApi.chat('test', [], () => {}),
		/model is unavailable/
	);
});

test('malformed stream data does not silently yield a successful empty response', async () => {
	globalThis.fetch = async () => streamed(['not JSON\n']);
	await assert.rejects(
		ollamaApi.chat('test', [], () => {}),
		SyntaxError
	);
});

test('generation forwards cancellation and checks HTTP and API errors', async () => {
	const controller = new AbortController();
	globalThis.fetch = async (_, options) => {
		assert.equal(options.signal, controller.signal);
		return new Response('{}', { status: 500 });
	};
	await assert.rejects(ollamaApi.generate('test', 'query', controller.signal), /500/);
	globalThis.fetch = async () => new Response('{"error":"missing model"}');
	await assert.rejects(ollamaApi.generate('test', 'query'), /missing model/);
});

test('search uses page titles, decodes redirects, handles direct URLs and ignores unsafe links', () => {
	const results = parseSearchResults(`
	<h2 class="result__title"><a rel="nofollow" class="result__a" href="//duckduckgo.com/l/?uddg=https%3A%2F%2Fexample.com%2Fa%3Fx%3D1%26y%3D2&amp;rut=abc">Real &amp; <b>Title</b></a></h2>
	<a class="result__url" href="//duckduckgo.com/l/?uddg=https%3A%2F%2Fexample.com">example.com</a>
	<a class="result__snippet">A &#39;quoted&#39; snippet &#x1F600;</a>
	<h2><a class="result__a" href="https://example.org/">Direct result</a></h2><a class="result__snippet">Second</a>
	<h2><a class="result__a" href="javascript:alert(1)">Unsafe</a></h2>`);
	assert.deepEqual(results, [
		{
			title: 'Real & Title',
			url: 'https://example.com/a?x=1&y=2',
			snippet: "A 'quoted' snippet 😀"
		},
		{ title: 'Direct result', url: 'https://example.org/', snippet: 'Second' }
	]);
});

test('scraper removes non-content elements and decodes entities', () => {
	assert.equal(
		extractText(
			'<head>metadata</head><script>alert(1)</script><style>x</style><!--hidden--><p>Hello&nbsp;world &#8212; test</p>'
		),
		'Hello world — test'
	);
});

test('scrape rejects invalid URLs, unsupported schemes, credentials and binary documents', async () => {
	for (const target of ['not a url', 'file:///etc/passwd', 'https://user:pass@example.com']) {
		const response = await scrape({
			url: new URL(`http://localhost/api/scrape?url=${encodeURIComponent(target)}`)
		});
		assert.equal(response.status, 400);
	}
	globalThis.fetch = async () =>
		new Response('binary', { headers: { 'Content-Type': 'image/png' } });
	assert.equal(
		(await scrape({ url: new URL('http://localhost/api/scrape?url=https://example.com') })).status,
		415
	);
});

test('scraper keeps plaintext angle brackets and truncates long text', async () => {
	globalThis.fetch = async () =>
		new Response('a < b ' + 'x'.repeat(9000), { headers: { 'Content-Type': 'text/plain' } });
	const response = await scrape({
		url: new URL('http://localhost/api/scrape?url=https://example.com')
	});
	const { text } = await response.json();
	assert.ok(text.startsWith('a < b'));
	assert.equal(text.length, 8000);
});

test('truncated streams report failure while preserving delivered tokens', async () => {
	globalThis.fetch = async () => streamed(['{"message":{"content":"partial"}}\n']);
	let content = '';
	await assert.rejects(
		ollamaApi.chat('test', [], (token) => (content += token)),
		/ended before generation completed/
	);
	assert.equal(content, 'partial');
});

test('chat streams thinking separately from the answer', async () => {
	globalThis.fetch = async () =>
		streamed([
			'{"message":{"content":"","thinking":"Let me "}}\n',
			'{"message":{"content":"","thinking":"think."}}\n',
			'{"message":{"content":"Answer"},"done":true}\n'
		]);
	let content = '';
	let thinking = '';
	const result = await ollamaApi.chat(
		'test',
		[],
		(token) => (content += token),
		undefined,
		undefined,
		(token) => (thinking += token)
	);
	assert.equal(content, 'Answer');
	assert.equal(thinking, 'Let me think.');
	assert.deepEqual(result, { role: 'assistant', content: 'Answer', thinking: 'Let me think.' });
});

test('streamed markdown renders incrementally and ends identical to a full render', async () => {
	const { createStreamRenderer, renderMarkdown, closeOpenSyntax } = await server.ssrLoadModule(
		'/src/lib/stream-markdown.ts'
	);
	const doc = [
		'# Title',
		'',
		'Some **bold** text and `code`.',
		'',
		'- one',
		'- two',
		'',
		'```js',
		'const a = 1;',
		'',
		'const b = 2;',
		'```',
		'',
		'| a | b |',
		'|---|---|',
		'| 1 | 2 |',
		'',
		'Final paragraph.'
	].join('\n');
	const update = createStreamRenderer();
	let previous = [];
	let result;
	for (let i = 1; i <= doc.length; i++) {
		result = update(doc.slice(0, i));
		// Finished blocks are append-only: earlier ones never change.
		assert.deepEqual(result.stable.slice(0, previous.length), previous);
		previous = result.stable;
	}
	const joined = result.stable.map((b) => b.html).join('') + result.tail;
	assert.equal(joined.replace(/\s+/g, ''), renderMarkdown(doc).replace(/\s+/g, ''));

	assert.equal(closeOpenSyntax('```js\nconst a'), '```js\nconst a\n```');
	assert.equal(closeOpenSyntax('some **bol'), 'some **bol**');
	assert.equal(closeOpenSyntax('use `npm'), 'use `npm`');
	assert.equal(closeOpenSyntax('```\na ** b\n```'), '```\na ** b\n```');

	// Replaced text (e.g. another chat) starts over instead of keeping stale blocks.
	assert.deepEqual(update('Other\n\nchat').stable.length, 1);
	assert.equal(update('Other\n\nchat').stable[0].html.includes('Other'), true);
});

test('scrolling up stops auto-follow until the user returns to the bottom', async () => {
	const { trackScrollFollow } = await server.ssrLoadModule('/src/lib/scroll-follow.ts');
	const hadWindow = 'window' in globalThis;
	if (!hadWindow) globalThis.window = new EventTarget();
	const el = Object.assign(new EventTarget(), {
		scrollTop: 600,
		scrollHeight: 1000,
		clientHeight: 400
	});
	const wheel = (deltaY, target = el) => {
		const e = new Event('wheel');
		Object.defineProperties(e, { deltaY: { value: deltaY }, target: { value: target } });
		el.dispatchEvent(e);
	};
	const scrollTo = (top) => {
		el.scrollTop = top;
		el.dispatchEvent(new Event('scroll'));
	};
	let follow = true;
	const stop = trackScrollFollow(el, (f) => (follow = f));

	wheel(-40); // a single small wheel notch up is enough
	assert.equal(follow, false);
	el.scrollHeight = 1400; // output keeps growing while the user reads
	scrollTo(580);
	assert.equal(follow, false);
	scrollTo(990); // back at the bottom
	assert.equal(follow, true);

	// Dragging the scrollbar up also releases it; content shrinking on its own does not.
	el.dispatchEvent(new Event('pointerdown'));
	scrollTo(700);
	assert.equal(follow, false);
	window.dispatchEvent(new Event('pointerup'));
	scrollTo(1000);
	assert.equal(follow, true);
	el.scrollHeight = 1300;
	scrollTo(900);
	assert.equal(follow, true);

	// Scrolling up inside a nested scroll box (the thinking panel) leaves the page following.
	const inner = { scrollHeight: 500, clientHeight: 200, scrollTop: 100, parentElement: el };
	wheel(-40, inner);
	assert.equal(follow, true);

	stop();
	if (!hadWindow) delete globalThis.window;
});
