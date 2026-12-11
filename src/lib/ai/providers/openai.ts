import type { LLMProvider, GenerateInput, GenerateOutput, GenerateChunk } from "../types";

/**
 * Adapter OpenAI-compatible: OpenAI, xAI, OpenRouter, dll.
 * Provider yang butuh header tambahan (mis. atribusi OpenRouter) dapat mengisinya lewat extraHeaders.
 */
export interface OpenAIAdapterConfig {
  /** Satu API key. Pakai salah satu dari apiKey/apiKeys. */
  apiKey?: string;
  /**
   * Banyak API key (mis. pool OpenRouter). Dipakai bergiliran per permintaan;
   * bila satu key kena 429/401/403, key berikutnya dicoba untuk permintaan
   * yang sama. Key pertama dari apiKey (bila ada) ditambahkan di akhir pool.
   */
  apiKeys?: string[];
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

/** Error HTTP provider; status dipakai untuk memutuskan apakah key lain dicoba. */
class ProviderHttpError extends Error {
  readonly status: number;

  constructor(status: number, detail: string) {
    super(errorMessage(status, detail));
    this.name = "ProviderHttpError";
    this.status = status;
  }
}

/**
 * Status yang layak dicoba dengan API key lain: kuota/rate-limit key ini
 * habis (429) atau key ini ditolak/tidak valid (401/403). Status lain
 * (mis. 400) adalah kesalahan permintaan dan sama untuk semua key.
 */
function isRetryableWithNextKey(status: number): boolean {
  return status === 429 || status === 401 || status === 403;
}

function statusFromProviderError(error: ProviderError): number | undefined {
  const code = typeof error.code === "string" ? Number(error.code) : error.code;
  return typeof code === "number" && Number.isFinite(code) ? code : undefined;
}

export class OpenAILLMAdapter implements LLMProvider {
  private readonly apiKeys: string[];
  private nextKeyIndex = 0;
  private readonly model: string;
  private readonly baseURL: string;
  private readonly extraHeaders: Record<string, string>;
  private readonly fallbackModels: string[];
  private readonly disableReasoning: boolean;

  constructor(config: OpenAIAdapterConfig) {
    const dariDaftar = (config.apiKeys ?? [])
      .map((key) => key.trim())
      .filter((key) => key.length > 0);
    const tunggal = config.apiKey?.trim();
    this.apiKeys = [...new Set(tunggal ? [...dariDaftar, tunggal] : dariDaftar)];
    if (this.apiKeys.length === 0) {
      throw new Error(
        "OpenAILLMAdapter membutuhkan minimal satu API key (apiKey atau apiKeys)."
      );
    }
    this.model = config.model;
    this.baseURL = config.baseURL ?? "https://api.openai.com/v1";
    this.extraHeaders = config.extraHeaders ?? {};
    this.fallbackModels = config.fallbackModels ?? [];
    this.disableReasoning = config.disableReasoning ?? false;
  }

  /** Jumlah API key dalam pool (untuk diagnostik tanpa membocorkan key). */
  get apiKeyCount(): number {
    return this.apiKeys.length;
  }

  /**
   * Urutan key untuk satu permintaan: mulai dari key berikutnya secara
   * round-robin, lalu lanjut ke sisa key. Setiap key dicoba maksimal
   * sekali per permintaan.
   */
  private keysForRequest(): string[] {
    const start = this.nextKeyIndex % this.apiKeys.length;
    this.nextKeyIndex = (this.nextKeyIndex + 1) % this.apiKeys.length;
    return [...this.apiKeys.slice(start), ...this.apiKeys.slice(0, start)];
  }

  private headers(apiKey: string): Record<string, string> {
    return {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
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
    const timeoutMs = input.timeoutMs ?? 30000;
    const keys = this.keysForRequest();
    let lastError: Error | undefined;

    for (let i = 0; i < keys.length; i++) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const response = await fetch(`${this.baseURL}/chat/completions`, {
          method: "POST",
          headers: this.headers(keys[i]!),
          body: JSON.stringify(this.requestBody(input, false)),
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new ProviderHttpError(response.status, await readErrorDetail(response));
        }

        const data = (await response.json()) as ChatCompletionResponse;
        if (data.error) {
          const detail = describeError(data.error).slice(0, MAX_ERROR_DETAIL_CHARS);
          const status =
            typeof data.error === "string" ? undefined : statusFromProviderError(data.error);
          if (status !== undefined) {
            throw new ProviderHttpError(status, detail);
          }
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
        lastError = err instanceof Error ? err : new Error(String(err));
        const retryable =
          lastError instanceof ProviderHttpError && isRetryableWithNextKey(lastError.status);
        // Key lain hanya dicoba untuk 429/401/403 dan bila masih ada sisa key.
        if (!retryable || i === keys.length - 1) {
          break;
        }
      } finally {
        clearTimeout(timeout);
      }
    }

    if (lastError && this.apiKeys.length > 1) {
      throw new Error(
        `${lastError.message} (semua ${this.apiKeys.length} API key sudah dicoba)`
      );
    }
    throw lastError ?? new Error("LLM API error: tidak ada API key yang tersedia");
  }

  async *stream(input: GenerateInput): AsyncIterable<GenerateChunk> {
    // Rotasi key hanya sebelum chunk pertama terkirim; setelah streaming
    // mulai, jawaban tidak diulang dengan key lain.
    const keys = this.keysForRequest();
    let response: Response | undefined;
    let lastError: Error | undefined;

    for (let i = 0; i < keys.length; i++) {
      const attempt = await fetch(`${this.baseURL}/chat/completions`, {
        method: "POST",
        headers: this.headers(keys[i]!),
        body: JSON.stringify(this.requestBody(input, true)),
      }).catch((err: unknown) => {
        lastError = err instanceof Error ? err : new Error(String(err));
        return undefined;
      });

      if (attempt?.ok) {
        response = attempt;
        break;
      }
      if (!attempt) break; // Error jaringan: jangan dobel menunggu key lain.

      const status = attempt.status;
      lastError = new ProviderHttpError(status, await readErrorDetail(attempt));
      if (!isRetryableWithNextKey(status) || i === keys.length - 1) break;
    }

    if (!response) {
      if (lastError instanceof ProviderHttpError && this.apiKeys.length > 1) {
        throw new Error(
          `${lastError.message} (semua ${this.apiKeys.length} API key sudah dicoba)`
        );
      }
      throw lastError ?? new Error("LLM API error: tidak ada API key yang tersedia");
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
