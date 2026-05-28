# Zenith

Zenith is a lightweight, minimal web interface for chatting with local and cloud LLMs via Ollama

It’s built with SvelteKit + TypeScript, uses Tailwind CSS, and provides:
- a clean chat interface
- chat sessions (stored locally in the browser)
- a Settings page to select an Ollama model and set an optional System Prompt

---

## Requirements

- **Node.js** (recommended: latest LTS)
- **Ollama** installed and running locally

> Zenith expects an Ollama API to be available (typically on `http://localhost:11434`).

---

## Getting Started

### 1) Start Ollama

Install and run Ollama, then pull at least one model, for example:

```bash
ollama serve
ollama pull llama3
```

### 2) Install dependencies

The app lives in the `client/` folder:

```bash
cd client
npm install
```

### 3) Run the dev server

```bash
npm run dev
```

Then open the URL shown in your terminal (usually `http://localhost:5173`).

---

## Usage

### Settings (`/settings`)
- Fetches available models from Ollama
- Lets you pick your active model
- Lets you set an optional System Prompt

If Zenith can’t reach Ollama, it will show a connection error.

### Chat (`/chat`)
- Send messages to the active model
- Sidebar toggle for navigation

---

## Scripts

Run these from `client/`:

```bash
npm run dev       # start dev server
npm run build     # production build
npm run preview   # preview production build
npm run check     # type + Svelte checks
npm run lint      # prettier check
npm run format    # prettier write
```

---

## Tech Stack

- SvelteKit (Svelte 5)
- TypeScript
- Tailwind CSS
- shadcn-svelte / bits-ui components
- IndexedDB (local persistence)
- marked + DOMPurify (rendering/sanitizing markdown output)

---

## Notes / Troubleshooting

- If you see **“Unable to connect to Ollama API”**, make sure:
  1) Ollama is running
  2) the API is reachable from your browser
  3) you have at least one model installed or use a cloud model (like `gpt-oss:120b-cloud`)
