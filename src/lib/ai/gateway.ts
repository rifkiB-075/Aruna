import type { EmbeddingProvider, LLMProvider } from "./types";
import type { ServerEnv } from "@/lib/config/env";
import { OpenAILLMAdapter } from "./providers/openai";
import { OpenAIEmbeddingAdapter } from "./providers/embedding";
import { GeminiLLMAdapter } from "./providers/gemini";
import { GeminiEmbeddingAdapter } from "./providers/gemini-embedding";
import { getServerEnv } from "@/lib/config/env";

/**
 * AI Gateway: satu-satunya pintu ke provider model.
 * Modul fitur TIDAK boleh mengimpor SDK provider langsung (AGENTS A8).
 * Adapter ditaruh di ./providers/<nama>.ts dan dipilih lewat env AI_PROVIDER / EMBEDDING_PROVIDER.
 */

const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";

let _llm: LLMProvider | undefined;
let _embedder: EmbeddingProvider | undefined;

/**
 * Daftar API key OpenRouter untuk chat LLM: isi OPENROUTER_API_KEYS
 * (pisah koma) lebih dulu, lalu OPENROUTER_API_KEY bila ada dan belum
 * tercantum. Urutan dipertahankan, duplikat dibuang. Nilai key tidak
 * pernah dicatat ke log atau pesan error.
 */
export function parseOpenRouterApiKeys(env: {
  OPENROUTER_API_KEY?: string;
  OPENROUTER_API_KEYS?: string;
}): string[] {
  // Kedua variabel boleh berisi daftar pisah koma. Nilai tunggal yang
  // berisi koma TIDAK boleh diperlakukan sebagai satu key: header
  // Authorization akan membawa "key1,key2,..." dan provider menolaknya
  // dengan 401. Urutan: OPENROUTER_API_KEYS lebih dulu, lalu
  // OPENROUTER_API_KEY; duplikat dibuang.
  const split = (value: string | undefined): string[] =>
    (value ?? "")
      .split(",")
      .map((key) => key.trim())
      .filter((key) => key.length > 0);
  return [...new Set([...split(env.OPENROUTER_API_KEYS), ...split(env.OPENROUTER_API_KEY)])];
}

function openRouterKeys(env: ServerEnv): string[] {
  const keys = parseOpenRouterApiKeys(env);
  if (keys.length === 0) {
    throw new Error(
      "OPENROUTER_API_KEYS atau OPENROUTER_API_KEY belum diisi. Tambahkan minimal satu kunci di .env.local saat AI_PROVIDER=openrouter."
    );
  }
  return keys;
}

function openRouterKey(env: ServerEnv): string {
  // Embedding tetap memakai key pertama; pool rotasi hanya untuk chat LLM.
  return openRouterKeys(env)[0]!;
}

function openRouterHeaders(env: ServerEnv): Record<string, string> {
  const headers: Record<string, string> = {};
  if (env.OPENROUTER_SITE_URL) headers["HTTP-Referer"] = env.OPENROUTER_SITE_URL;
  if (env.OPENROUTER_APP_NAME) headers["X-OpenRouter-Title"] = env.OPENROUTER_APP_NAME;
  return headers;
}

function parseModelList(value: string | undefined): string[] {
  if (!value) return [];
  return value
    .split(",")
    .map((model) => model.trim())
    .filter((model) => model.length > 0);
}

function llmApiKey(provider: string, env: ServerEnv): string {
  return provider === "openrouter" ? openRouterKey(env) : env.AI_API_KEY;
}

function embeddingApiKey(provider: string, env: ServerEnv): string {
  if (provider === "openrouter") return openRouterKey(env);
  return env.EMBEDDING_API_KEY ?? env.AI_API_KEY;
}

function openAICompatibleBaseURL(provider: string): string | undefined {
  if (provider === "xai") return "https://api.x.ai/v1";
  if (provider === "openrouter") return OPENROUTER_BASE_URL;
  return undefined;
}

function extraHeadersFor(provider: string, env: ServerEnv): Record<string, string> | undefined {
  return provider === "openrouter" ? openRouterHeaders(env) : undefined;
}

export function getLLM(): LLMProvider {
  if (!_llm) {
    const env = getServerEnv();
    const provider = env.AI_PROVIDER.toLowerCase();

    switch (provider) {
      case "openai":
      case "xai":
      case "openrouter":
        _llm = new OpenAILLMAdapter({
          // OpenRouter: rotasi banyak key. Provider OpenAI-compatible lain: satu key.
          apiKeys: provider === "openrouter" ? openRouterKeys(env) : undefined,
          apiKey: provider === "openrouter" ? undefined : llmApiKey(provider, env),
          model: env.AI_MODEL,
          baseURL: openAICompatibleBaseURL(provider),
          extraHeaders: extraHeadersFor(provider, env),
          fallbackModels:
            provider === "openrouter"
              ? parseModelList(env.OPENROUTER_FALLBACK_MODELS)
              : undefined,
          disableReasoning: provider === "openrouter" ? env.AI_DISABLE_REASONING : false,
        });
        break;
      case "gemini":
        _llm = new GeminiLLMAdapter(env.AI_API_KEY, env.AI_MODEL);
        break;
      default:
        throw new Error(`Provider LLM tidak didukung: ${provider}`);
    }
  }
  return _llm;
}

export function getEmbedder(): EmbeddingProvider {
  if (!_embedder) {
    const env = getServerEnv();
    const provider = env.EMBEDDING_PROVIDER.toLowerCase();

    switch (provider) {
      case "openai":
      case "xai":
      case "openrouter":
        _embedder = new OpenAIEmbeddingAdapter({
          apiKey: embeddingApiKey(provider, env),
          model: env.EMBEDDING_MODEL,
          dimensions: env.EMBEDDING_DIMENSIONS,
          baseURL: openAICompatibleBaseURL(provider),
          extraHeaders: extraHeadersFor(provider, env),
        });
        break;
      case "gemini":
        _embedder = new GeminiEmbeddingAdapter(
          embeddingApiKey(provider, env),
          env.EMBEDDING_MODEL,
          env.EMBEDDING_DIMENSIONS
        );
        break;
      default:
        throw new Error(`Provider embedding tidak didukung: ${provider}`);
    }
  }
  return _embedder;
}
