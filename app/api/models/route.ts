type TagsResponse = {
  models?: Array<{ name: string }>;
  error?: string;
};

export const dynamic = "force-dynamic";

const DEFAULT_OLLAMA_HOST = "http://127.0.0.1:11434";

export async function GET() {
  try {
    const host = process.env.OLLAMA_HOST || DEFAULT_OLLAMA_HOST;
    const upstream = await fetch(`${host}/api/tags`, { cache: "no-store" });
    const payload = (await upstream.json()) as TagsResponse;

    if (!upstream.ok || payload.error || !payload.models) {
      return Response.json(
        { error: payload.error || "Failed to list models." },
        { status: 500 }
      );
    }

    const models = payload.models
      .map((model) => model.name)
      .filter(Boolean)
      .sort();

    return Response.json({ models });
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
