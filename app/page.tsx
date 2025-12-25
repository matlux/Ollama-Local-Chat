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
  message?: ChatMessage;
  error?: string;
};

const DEFAULT_MODEL = "llama3.1";

export default function Home() {
  const [model, setModel] = useState(DEFAULT_MODEL);
  const [models, setModels] = useState<string[]>([]);
  const [input, setInput] = useState("");
  const [status, setStatus] = useState("Ready");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "system",
      content:
        "You are a helpful assistant running locally via Ollama. Ask me anything."
    }
  ]);
  const [isSending, setIsSending] = useState(false);
  const [isLoadingModels, setIsLoadingModels] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const cleanedMessages = useMemo(
    () => messages.filter((message) => message.content.trim().length > 0),
    [messages]
  );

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
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: model.trim() || DEFAULT_MODEL,
          messages: nextMessages
        })
      });

      const data = (await response.json()) as ChatResponse;
      if (!response.ok || data.error || !data.message) {
        throw new Error(data.error || "Ollama request failed.");
      }

      setMessages([...nextMessages, data.message]);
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

  const loadModels = async () => {
    setIsLoadingModels(true);
    try {
      const response = await fetch("/api/models");
      const data = (await response.json()) as { models?: string[]; error?: string };
      if (!response.ok || data.error || !data.models) {
        throw new Error(data.error || "Failed to load models.");
      }
      setModels(data.models);
      if (!data.models.includes(model) && data.models.length > 0) {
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
            disabled={isLoadingModels || models.length === 0}
          >
            {models.length === 0 ? (
              <option value={DEFAULT_MODEL}>No models found</option>
            ) : (
              models.map((modelName) => (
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
          <span className="status">{status}</span>
        </div>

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
