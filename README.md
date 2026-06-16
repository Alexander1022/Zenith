<!-- prettier-ignore -->
<div align="center">

<img src="./client/src/lib/assets/favicon.svg" alt="Zenith Logo" align="center" height="96" />

# Zenith

*A minimalist Svelte 5 web interface for local LLMs with smart web search and scraper integration*

[![Node.js version](https://img.shields.io/badge/Node.js->=20-3c873a?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org)
[![Svelte 5](https://img.shields.io/badge/Svelte-5-ff3e00?style=flat-square&logo=svelte&logoColor=white)](https://svelte.dev)
[![Ollama](https://img.shields.io/badge/Ollama-Local_LLM-ff7000?style=flat-square&logo=ollama&logoColor=white)](https://ollama.com)
[![TypeScript](https://img.shields.io/badge/TypeScript-blue?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![License](https://img.shields.io/badge/License-MIT-yellow?style=flat-square)](LICENSE)

⭐ If you like this project, star it on GitHub!

[Overview](#overview) • [Features](#features) • [Getting Started](#getting-started) • [Usage](#usage) • [Developer Reference](#developer-reference) • [Tech Stack](#tech-stack) • [Troubleshooting](#troubleshooting)

</div>

---

Zenith is a lightweight, privacy-focused, and minimal web interface designed to chat with local large language models using [Ollama](https://ollama.com). Built with SvelteKit and Svelte 5, Zenith allows you to maintain full control of your data and run inference entirely offline.

When you need live facts, Zenith bridges the gap between offline models and the web using built-in DuckDuckGo search optimization and webpage scraping directly from the chat box.

> [!NOTE]
> Zenith expects an Ollama instance to be reachable locally (typically on `http://localhost:11434`). Ensure Ollama is running and has at least one model downloaded before starting.

## Overview

Running LLMs locally offers unmatched privacy and customization, but offline models suffer from a lack of up-to-date information. Zenith resolves this by introducing a hybrid approach:
1. **Local Reasoning**: Chat streams directly from your device using local Ollama endpoints.
2. **Search-Augmented Context**: An on-demand search assistant queries the web, aggregates snippets, and injects reference material into the LLM context to ground answers with citations.
3. **Targeted Scraping**: Pasting URLs directly instructs Zenith to scrape the contents, extract plaintext, and feed it into the active conversation.

---

## Features

- **Modern Streaming Chat**: Real-time token streaming with Markdown formatting and HTML sanitization.
- **Persistent Sessions**: Your chat history is stored locally in your browser using IndexedDB for private retrieval.
- **Smart Web Search**: Toggleable web-search integration. Zenith uses the active LLM to optimize search queries, retrieves relevant pages via DuckDuckGo, and feeds the context to the model with automatic citation prompts.
- **URL Scraper**: Drop any HTTP/HTTPS URL into your message, and Zenith will automatically scrape and feed the text content directly to your model's context.
- **Advanced Settings**: Select from local Ollama models and fine-tune parameters like System Prompt, Temperature, Context Size (`num_ctx`), and Output limit (`num_predict`).

---

## Getting Started

### Prerequisites

You need the following installed:
- **Node.js** (version 20 or higher)
- **Ollama** installed and running on your local machine

---

### Step-by-Step Setup

#### 1. Start Ollama and Pull a Model
Ensure Ollama is running locally and pull a model of your choice:
```bash
ollama serve
ollama pull llama3.2 # Or any model like phi4, mistral, gemma

# I did use cloud based models (like gpt-oss:120b-cloud) for the testing purposes
# Thanks Ollama for the tokens :-)
```

#### 2. Install Dependencies
Clone the repository, navigate into the client folder, and install the required npm packages:
```bash
cd client
npm install
```

#### 3. Run the Development Server
Start the client application locally:
```bash
npm run dev
```

Open `http://localhost:5173` in your browser to start chatting.

---

## Usage

### Chat Interface (`/chat`)
- **Web Search**: Click the Globe icon next to the chat bar to enable web-augmented generation. When active, Zenith will query the web (or scrape any link inside your message) to supplement the LLM's knowledge.
- **Inference Stop**: Click the **Stop** button at any time to cancel stream generation.
- **Sidebar**: Toggle the sidebar navigation to view and load past conversation history or create new chat sessions.

### Settings (`/settings`)
- **Active Model**: Choose which model from your local Ollama server to use.
- **System Prompt**: Set a system instructions template.
- **Parameters**: Adjust sliding controls for Temperature, Context Window Size, and Token Limits.

---

## Developer Reference

### Client Directory Scripts
Run these commands from the `client/` folder:
```bash
npm run dev       # Start development server
npm run build     # Compile the SvelteKit production build
npm run preview   # Run a local preview of the production build
npm run check     # Run Svelte and TypeScript diagnostics
npm run lint      # Check code formatting with Prettier
npm run format    # Format codebase files with Prettier
```

### Internal API Routes
Zenith utilizes server-side routes to bypass CORS constraints when fetching web results:
- **`GET /api/search?q=<query>`**: Fetches up to 5 web results and snippets using DuckDuckGo.
- **`GET /api/scrape?url=<url>`**: Downloads the target URL, extracts plaintext, and returns a sanitized chunk of up to 8,000 characters.

---

## Tech Stack

- **Framework**: [SvelteKit](https://kit.svelte.dev/) (Svelte 5)
- **Programming Language**: [TypeScript](https://www.typescriptlang.org/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **UI Components**: [shadcn-svelte](https://shadcn-svelte.com/) / [bits-ui](https://bits-ui.com/)
- **Local Database**: IndexedDB (client-side)
- **Markdown & Sanitization**: [marked](https://marked.js.org/) + [DOMPurify](https://github.com/cure53/DOMPurify)

---

## Troubleshooting

> [!WARNING]
> **"Unable to connect to Ollama API"**
> If you encounter this message, verify that:
> 1. The Ollama service is active (`ollama serve`).
> 2. Ollama is listening on `http://localhost:11434`.
> 3. Your browser has permission to connect locally (CORS configuration might require setting the environment variable `OLLAMA_ORIGINS="*" http://localhost:5173` when running Ollama).

> [!IMPORTANT]
> **DuckDuckGo CAPTCHA (HTTP 429)**
> If `/api/search` repeatedly returns a status `429`, the server has encountered a CAPTCHA challenge from DuckDuckGo due to excessive request frequency. Toggle Web Search off or wait a few minutes before trying search-related prompts again.
