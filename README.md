# Ollama Local Chat UI

Simple Next.js + TypeScript frontend that talks to your local Ollama server.

## Getting started

1. Start Ollama (service or `ollama serve`).
2. Install dependencies.
3. Run the dev server.

```sh
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

## Configuration

Set `OLLAMA_HOST` if your Ollama server is not on `http://127.0.0.1:11434`.

```sh
export OLLAMA_HOST="http://127.0.0.1:11434"
```
