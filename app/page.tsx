"use client";

import { useMemo, useRef, useState } from "react";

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
          <input
            id="model"
            value={model}
            onChange={(event) => setModel(event.target.value)}
            placeholder="llama3.1"
          />
          <span className="status">{status}</span>
        </div>

        <div className="chat-window" ref={scrollRef}>
          {cleanedMessages.map((message, index) => (
            <div key={`${message.role}-${index}`} className={`message ${message.role}`}>
              {message.content}
            </div>
          ))}
        </div>

        <div className="controls">
          <textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Ask something..."
          />
          <button onClick={sendMessage} disabled={isSending}>
            {isSending ? "Sending" : "Send"}
          </button>
        </div>
      </section>
    </>
  );
}
