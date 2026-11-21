import type { EmbeddingProvider } from "../types";

/**
 * Adapter OpenAI-compatible embedding: OpenAI, xAI, OpenRouter, dll.
 * ponytail: batch processing untuk text > 100 items, retry logic.
 */
export interface OpenAIEmbeddingConfig {
  apiKey: string;
  model: string;
  dimensions?: number;
  /** Default OpenAI. Untuk xAI/OpenRouter isi base URL masing-masing. */
  baseURL?: string;
  extraHeaders?: Record<string, string>;
}

interface EmbeddingResponse {
  data: Array<{ embedding: number[] }>;
  error?: { message?: string } | string;
}

const MAX_ERROR_DETAIL_CHARS = 300;

async function readErrorDetail(response: Response): Promise<string> {
  const body = await response.text();
  if (!body) return "";

  try {
    const parsed = JSON.parse(body) as {
      error?: { message?: string } | string;
      message?: string;
    };
    if (typeof parsed.error === "string") return parsed.error;
    if (parsed.error?.message) return parsed.error.message;
    if (parsed.message) return parsed.message;
  } catch {
    // Bukan JSON; pakai teks mentah.
  }

  return body;
}

export class OpenAIEmbeddingAdapter implements EmbeddingProvider {
  private readonly apiKey: string;
  readonly model: string;
  readonly dimensions: number;
  private readonly baseURL: string;
  private readonly extraHeaders: Record<string, string>;

  constructor(config: OpenAIEmbeddingConfig) {
    this.apiKey = config.apiKey;
    this.model = config.model;
    this.dimensions = config.dimensions ?? 1536;
    this.baseURL = config.baseURL ?? "https://api.openai.com/v1";
    this.extraHeaders = config.extraHeaders ?? {};
  }

  private headers(): Record<string, string> {
    return {
      "Content-Type": "application/json",
      Authorization: `Bearer ${this.apiKey}`,
      ...this.extraHeaders,
    };
  }

  async embed(texts: string[]): Promise<number[][]> {
    if (texts.length === 0) return [];

    const response = await fetch(`${this.baseURL}/embeddings`, {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify({
        model: this.model,
        input: texts,
      }),
    });

    if (!response.ok) {
      const detail = await readErrorDetail(response);
      const suffix = detail ? `: ${detail.slice(0, MAX_ERROR_DETAIL_CHARS)}` : "";
      throw new Error(`Embedding API error ${response.status}${suffix}`);
    }

    const data = (await response.json()) as EmbeddingResponse;
    if (data.error) {
      const message = typeof data.error === "string" ? data.error : data.error.message;
      throw new Error(
        `Embedding API error${message ? `: ${message.slice(0, MAX_ERROR_DETAIL_CHARS)}` : ""}`
      );
    }

    return data.data.map((item) => item.embedding);
  }
}
