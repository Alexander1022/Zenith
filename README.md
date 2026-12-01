<p align="center">
  <img src="client/src/lib/assets/favicon.svg" alt="Zenith logo" width="112" height="112" />
</p>

<h1 align="center">Zenith</h1>

A minimal SvelteKit web interface for chatting with local LLMs through [Ollama](https://ollama.com), with optional web search and page scraping.

## Features

- Streaming chat with Markdown rendering and model thinking output
- Chat history stored locally in your browser (IndexedDB)
- Optional web search (DuckDuckGo) with cited sources
- Paste a URL into a message to pull the page text into the conversation
- Per-chat model selection, system prompt, temperature, context size and output limit

## Requirements

- Node.js 20+
- Ollama running on `http://localhost:11434` with at least one model pulled

## Getting started

```bash
ollama pull llama3.2
cd client
npm install
npm run dev
```

Then open http://localhost:5173.

If the browser can't reach Ollama, start it with `OLLAMA_ORIGINS="http://localhost:5173" ollama serve`.

## Scripts

Run from `client/`:

| Command           | Description                    |
| ----------------- | ------------------------------ |
| `npm run dev`     | Start the dev server           |
| `npm run build`   | Build for production           |
| `npm run preview` | Preview the production build   |
| `npm run check`   | Type-check with svelte-check   |
| `npm run lint`    | Check formatting with Prettier |
| `npm run format`  | Format with Prettier           |
| `npm test`        | Run the regression tests       |

## Tech stack

SvelteKit (Svelte 5), TypeScript, Tailwind CSS, shadcn-svelte, marked + DOMPurify, idb.
