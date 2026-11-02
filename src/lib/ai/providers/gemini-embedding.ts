import type { EmbeddingProvider } from "../types";
import { getServerEnv } from "@/lib/config/env";

/**
 * Adapter Google Gemini Embedding (OpenAI-compatible via v1beta).
 * Model: text-embedding-004 (768 dims) atau gemini-embedding-exp (1536/3072 dims)
 */
export class GeminiEmbeddingAdapter implements EmbeddingProvider {
  private apiKey: string;
  readonly model: string;
  readonly dimensions: number;
  private baseURL: string;

  constructor(apiKey?: string, model?: string, dimensions?: number, baseURL?: string) {
    const env = getServerEnv();
    this.apiKey = apiKey ?? env.AI_API_KEY;
    this.model = model ?? env.EMBEDDING_MODEL;
    this.dimensions = dimensions ?? env.EMBEDDING_DIMENSIONS;
    this.baseURL = baseURL ?? "https://generativelanguage.googleapis.com/v1beta/openai/";
  }

  async embed(texts: string[]): Promise<number[][]> {
    if (texts.length === 0) return [];

    const response = await fetch(`${this.baseURL}embeddings`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        input: texts,
        // Gemini mendukung dimensions param untuk model yang mendukung
        ...(this.dimensions ? { dimensions: this.dimensions } : {}),
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`Gemini Embedding API error ${response.status}: ${err}`);
    }

    const data = await response.json();
    return data.data.map((item: { embedding: number[] }) => item.embedding);
  }
}