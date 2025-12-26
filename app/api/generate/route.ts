type GenerateRequest = {
  model?: string;
  prompt?: string;
  context?: number[] | null;
};

type GenerateResponse = {
  response?: string;
  context?: number[];
  error?: string;
};

const DEFAULT_MODEL = "llama3.1";
const DEFAULT_OLLAMA_HOST = "http://127.0.0.1:11434";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as GenerateRequest;
    const model = body.model?.trim() || DEFAULT_MODEL;
    const prompt = body.prompt?.trim() || "";
    const host = process.env.OLLAMA_HOST || DEFAULT_OLLAMA_HOST;

    const upstream = await fetch(`${host}/api/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        prompt,
        context: body.context ?? undefined,
        stream: false
      })
    });

    const payload = (await upstream.json()) as GenerateResponse;

    if (!upstream.ok || payload.error || !payload.response) {
      return Response.json(
        { error: payload.error || "Ollama did not return a response." },
        { status: 500 }
      );
    }

    return Response.json({
      response: payload.response,
      context: payload.context
    });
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
