import type { LLMProvider, GenerateInput, GenerateOutput, GenerateChunk } from "../types";

/**
 * Adapter OpenAI-compatible: OpenAI, xAI, OpenRouter, dll.
 * Provider yang butuh header tambahan (mis. atribusi OpenRouter) dapat mengisinya lewat extraHeaders.
 */
export interface OpenAIAdapterConfig {
  apiKey: string;
  model: string;
  /** Default OpenAI. Untuk xAI/OpenRouter isi base URL masing-masing. */
  baseURL?: string;
  extraHeaders?: Record<string, string>;
  /**
   * Model cadangan yang dicoba berurutan oleh OpenRouter bila model utama
   * down/rate-limited. Hanya kirim model gratis (`:free`) agar tidak tertagih.
   */
  fallbackModels?: string[];
  /**
   * Kirim `reasoning: { enabled: false }` (khusus OpenRouter). Model reasoning
   * memakai `max_tokens` untuk token berpikir sehingga jawaban bisa kosong
   * dengan `finish_reason: "length"`. Hanya aktifkan bila semua model yang
   * dipakai tidak mewajibkan reasoning (model wajib menolak dengan HTTP 400).
   */
  disableReasoning?: boolean;
}

interface ProviderError {
  message?: string;
  code?: number | string;
  metadata?: {
    raw?: string;
    provider_name?: string;
    error_type?: string;
    provider_code?: string;
    retry_after_seconds?: number;
  };
}

interface ChatCompletionResponse {
  model?: string;
  choices?: Array<{
    message?: { content?: string | null };
    delta?: { content?: string | null };
    finish_reason?: string;
  }>;
  usage?: {
    completion_tokens?: number;
    completion_tokens_details?: { reasoning_tokens?: number };
  };
  error?: ProviderError | string;
}

const MAX_ERROR_DETAIL_CHARS = 500;

function describeError(error: ProviderError | string | undefined, fallbackMessage?: string): string {
  if (!error) return fallbackMessage ?? "";
  if (typeof error === "string") return error;

  const metadata = error.metadata;
  const parts = [
    error.message,
    error.code ? `code=${error.code}` : undefined,
    metadata?.raw,
    metadata?.provider_name ? `provider=${metadata.provider_name}` : undefined,
    metadata?.error_type ? `type=${metadata.error_type}` : undefined,
    metadata?.provider_code ? `provider_code=${metadata.provider_code}` : undefined,
    metadata?.retry_after_seconds
      ? `retry_after=${metadata.retry_after_seconds}s`
      : undefined,
  ].filter((part): part is string => Boolean(part));

  return [...new Set(parts)].join(" | ");
}

function headerDetail(response: Response): string {
  const parts = [
    response.headers.get("retry-after")
      ? `retry-after=${response.headers.get("retry-after")}s`
      : undefined,
    response.headers.get("x-ratelimit-remaining")
      ? `rate-limit-remaining=${response.headers.get("x-ratelimit-remaining")}`
      : undefined,
    response.headers.get("x-ratelimit-reset")
      ? `rate-limit-reset=${response.headers.get("x-ratelimit-reset")}`
      : undefined,
  ].filter((part): part is string => Boolean(part));

  return parts.join(", ");
}

async function readErrorDetail(response: Response): Promise<string> {
  const body = await response.text();
  let bodyDetail = body;

  if (body) {
    try {
      const parsed = JSON.parse(body) as { error?: ProviderError | string; message?: string };
      bodyDetail = describeError(parsed.error, parsed.message) || body;
    } catch {
      // Bukan JSON; pakai teks mentah.
    }
  }

  return [bodyDetail, headerDetail(response)].filter(Boolean).join(" | ");
}

function errorMessage(status: number, detail: string): string {
  const suffix = detail ? `: ${detail.slice(0, MAX_ERROR_DETAIL_CHARS)}` : "";
  return `LLM API error ${status}${suffix}`;
}

export class OpenAILLMAdapter implements LLMProvider {
  private readonly apiKey: string;
  private readonly model: string;
  private readonly baseURL: string;
  private readonly extraHeaders: Record<string, string>;
  private readonly fallbackModels: string[];
  private readonly disableReasoning: boolean;

  constructor(config: OpenAIAdapterConfig) {
    this.apiKey = config.apiKey;
    this.model = config.model;
    this.baseURL = config.baseURL ?? "https://api.openai.com/v1";
    this.extraHeaders = config.extraHeaders ?? {};
    this.fallbackModels = config.fallbackModels ?? [];
    this.disableReasoning = config.disableReasoning ?? false;
  }

  private headers(): Record<string, string> {
    return {
      "Content-Type": "application/json",
      Authorization: `Bearer ${this.apiKey}`,
      ...this.extraHeaders,
    };
  }

  private requestBody(input: GenerateInput, stream: boolean): Record<string, unknown> {
    const body: Record<string, unknown> = {
      messages: [
        { role: "system", content: input.system },
        { role: "user", content: `${input.context}\n\n${input.question}` },
      ],
      max_tokens: input.maxTokens ?? 1000,
      temperature: 0.3, // Konsisten untuk RAG
    };

    // OpenRouter memakai `models` untuk fallback otomatis. Jangan kirim `model`
    // bersamaan agar urutan fallback tidak ambigu. OpenRouter menerima maksimal 3 model.
    const fallbacks = this.fallbackModels.filter((m) => m && m !== this.model);
    const models = [this.model, ...fallbacks].slice(0, 3);
    if (models.length > 1) {
      body.models = models;
    } else {
      body.model = this.model;
    }

    if (stream) body.stream = true;
    if (this.disableReasoning) body.reasoning = { enabled: false };
    return body;
  }

  async generate(input: GenerateInput): Promise<GenerateOutput> {
    const controller = new AbortController();
    const timeoutMs = input.timeoutMs ?? 30000;
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(`${this.baseURL}/chat/completions`, {
        method: "POST",
        headers: this.headers(),
        body: JSON.stringify(this.requestBody(input, false)),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(errorMessage(response.status, await readErrorDetail(response)));
      }

      const data = (await response.json()) as ChatCompletionResponse;
      if (data.error) {
        const detail = describeError(data.error).slice(0, MAX_ERROR_DETAIL_CHARS);
        throw new Error(`LLM API error${detail ? `: ${detail}` : ""}`);
      }

      const choice = data.choices?.[0];
      return {
        text: choice?.message?.content ?? "",
        model: data.model ?? this.model,
        finishReason: choice?.finish_reason,
        usage: data.usage
          ? {
              completionTokens: data.usage.completion_tokens ?? 0,
              reasoningTokens: data.usage.completion_tokens_details?.reasoning_tokens ?? 0,
            }
          : undefined,
      };
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        throw new Error(`LLM timeout after ${timeoutMs}ms`);
      }
      throw err;
    } finally {
      clearTimeout(timeout);
    }
  }

  async *stream(input: GenerateInput): AsyncIterable<GenerateChunk> {
    const response = await fetch(`${this.baseURL}/chat/completions`, {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify(this.requestBody(input, true)),
    });

    if (!response.ok) {
      throw new Error(errorMessage(response.status, await readErrorDetail(response)));
    }

    const reader = response.body?.getReader();
    if (!reader) throw new Error("No response body");

    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed === "data: [DONE]") continue;
        if (!trimmed.startsWith("data: ")) continue;

        try {
          const json = JSON.parse(trimmed.slice(6)) as ChatCompletionResponse;
          const delta = json.choices?.[0]?.delta?.content;
          if (delta) yield { delta };
        } catch {
          // Skip invalid JSON
        }
      }
    }
  }
}
