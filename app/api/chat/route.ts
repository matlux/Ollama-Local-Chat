type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

type ChatRequest = {
  model?: string;
  messages?: ChatMessage[];
};

const DEFAULT_MODEL = "llama3.1";
const DEFAULT_OLLAMA_HOST = "http://127.0.0.1:11434";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as ChatRequest;
    const model = body.model?.trim() || DEFAULT_MODEL;
    const messages = Array.isArray(body.messages) ? body.messages : [];
    const host = process.env.OLLAMA_HOST || DEFAULT_OLLAMA_HOST;

    const upstream = await fetch(`${host}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        messages,
        stream: false
      })
    });

    const payload = (await upstream.json()) as { message?: ChatMessage; error?: string };

    if (!upstream.ok || payload.error || !payload.message) {
      return Response.json(
        { error: payload.error || "Ollama did not return a message." },
        { status: 500 }
      );
    }

    return Response.json({ message: payload.message });
  } catch (error) {
    return Response.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to contact Ollama."
      },
      { status: 500 }
    );
  }
}
