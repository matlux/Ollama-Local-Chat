"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";

type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

type ChatResponse = {
  response?: string;
  context?: number[];
  error?: string;
};

const DEFAULT_MODEL = "llama3.1";
const SYSTEM_PROMPT =
  "You are a helpful assistant running locally via Ollama. Ask me anything.";

export default function Home() {
  const [model, setModel] = useState(DEFAULT_MODEL);
  const [models, setModels] = useState<string[]>([]);
  const [input, setInput] = useState("");
  const [status, setStatus] = useState("Ready");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "system",
      content: SYSTEM_PROMPT
    }
  ]);
  const [isSending, setIsSending] = useState(false);
  const [isLoadingModels, setIsLoadingModels] = useState(false);
  const [context, setContext] = useState<number[] | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const hasConversation = useMemo(
    () => messages.some((message) => message.role !== "system"),
    [messages]
  );

  const availableModels = useMemo(() => {
    if (!model) return models;
    return models.includes(model) ? models : [model, ...models];
  }, [model, models]);

  const cleanedMessages = useMemo(
    () => messages.filter((message) => message.content.trim().length > 0),
    [messages]
  );

  const buildPrompt = (userMessage: string) => {
    const header = context
      ? ""
      : `System: ${SYSTEM_PROMPT}\n\n`;
    return `${header}User: ${userMessage}\nAssistant:`;
  };

  const sendMessage = async () => {
    const trimmed = input.trim();
    if (!trimmed || isSending) return;

    const nextMessages = [
      ...messages,
      { role: "user", content: trimmed } as ChatMessage
    ];
    setMessages(nextMessages);
    setInput("");
    setIsSending(true);
    setStatus("Thinking...");

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: model.trim() || DEFAULT_MODEL,
          prompt: buildPrompt(trimmed),
          context
        })
      });

      const data = (await response.json()) as ChatResponse;
      if (!response.ok || data.error || !data.response) {
        throw new Error(data.error || "Ollama request failed.");
      }

      setMessages([
        ...nextMessages,
        { role: "assistant", content: data.response }
      ]);
      setContext(data.context ?? null);
      setStatus("Ready");
    } catch (error) {
      setStatus(
        error instanceof Error ? error.message : "Unexpected error occurred."
      );
    } finally {
      setIsSending(false);
      requestAnimationFrame(() => {
        scrollRef.current?.scrollTo({
          top: scrollRef.current.scrollHeight,
          behavior: "smooth"
        });
      });
    }
  };

  const resetChat = () => {
    setMessages([{ role: "system", content: SYSTEM_PROMPT }]);
    setContext(null);
    setInput("");
    setStatus("Ready");
  };

  const loadModels = async () => {
    setIsLoadingModels(true);
    try {
      const response = await fetch("/api/models");
      const data = (await response.json()) as { models?: string[]; error?: string };
      if (!response.ok || data.error || !data.models) {
        throw new Error(data.error || "Failed to load models.");
      }
      setModels(data.models);
      if (!data.models.includes(model) && data.models.length > 0 && !hasConversation) {
        setModel(data.models[0]);
      }
    } catch (error) {
      setStatus(
        error instanceof Error ? error.message : "Could not load models."
      );
    } finally {
      setIsLoadingModels(false);
    }
  };

  useEffect(() => {
    void loadModels();
  }, []);

  return (
    <>
      <h1>Ollama Local Chat</h1>
      <p className="lead">
        This UI talks to the Ollama server running on your machine. Start
        Ollama, pick a model, and chat.
      </p>

      <section className="panel">
        <div className="toolbar">
          <label htmlFor="model">Model</label>
          <select
            id="model"
            value={model}
            onChange={(event) => setModel(event.target.value)}
            disabled={isLoadingModels || availableModels.length === 0 || hasConversation}
          >
            {availableModels.length === 0 ? (
              <option value={DEFAULT_MODEL}>No models found</option>
            ) : (
              availableModels.map((modelName) => (
                <option key={modelName} value={modelName}>
                  {modelName}
                </option>
              ))
            )}
          </select>
          <button
            type="button"
            className="ghost"
            onClick={loadModels}
            disabled={isLoadingModels}
          >
            {isLoadingModels ? "Refreshing" : "Refresh"}
          </button>
          <button type="button" className="ghost" onClick={resetChat}>
            Reset chat
          </button>
          <span className="status">{status}</span>
        </div>
        {hasConversation && (
          <p className="helper">
            Reset chat to switch models. Model context is not shared across models.
          </p>
        )}

        <div className="chat-window" ref={scrollRef}>
          {cleanedMessages.map((message, index) => (
            <div
              key={`${message.role}-${index}`}
              className={`message ${message.role}`}
            >
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                rehypePlugins={[rehypeHighlight]}
              >
                {message.content}
              </ReactMarkdown>
            </div>
          ))}
        </div>

        <div className="controls">
          <textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Ask something..."
            onKeyDown={(event) => {
              if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
                event.preventDefault();
                void sendMessage();
              }
            }}
          />
          <button onClick={sendMessage} disabled={isSending}>
            {isSending ? "Sending" : "Send"}
          </button>
        </div>
      </section>
    </>
  );
}
