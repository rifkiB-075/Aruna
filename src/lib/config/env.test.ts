import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const BASE_ENV: Record<string, string> = {
  NEXT_PUBLIC_SUPABASE_URL: "https://contoh.supabase.co",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-uji",
  SUPABASE_SERVICE_ROLE_KEY: "service-uji",
  AI_PROVIDER: "openrouter",
  AI_MODEL: "model-uji",
  AI_API_KEY: "key-uji",
  EMBEDDING_PROVIDER: "gemini",
  EMBEDDING_MODEL: "embedding-uji",
  EMBEDDING_DIMENSIONS: "768",
  RAG_RELEVANCE_THRESHOLD: "0.7",
  OFFICIAL_CHANNEL_TEXT: "kanal resmi uji",
};

const keys = [...Object.keys(BASE_ENV), "AI_SYSTEM_PROMPT_VERSION", "RAG_CLARIFY_THRESHOLD", "AI_NORMALIZE_TIMEOUT_MS"];
let saved: Record<string, string | undefined>;

beforeEach(() => {
  saved = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  for (const key of keys) delete process.env[key];
  Object.assign(process.env, BASE_ENV);
  vi.resetModules();
});

afterEach(() => {
  for (const key of keys) {
    if (saved[key] === undefined) delete process.env[key];
    else process.env[key] = saved[key];
  }
  vi.resetModules();
});

describe("konfigurasi prompt dan ambang", () => {
  it("default tetap system.v4 dan timeout normalisasi 2000 ms", async () => {
    const { getServerEnv } = await import("./env");
    const env = getServerEnv();
    expect(env.AI_SYSTEM_PROMPT_VERSION).toBe("system.v4");
    expect(env.AI_NORMALIZE_TIMEOUT_MS).toBe(2000);
    expect(env.RAG_CLARIFY_THRESHOLD).toBeUndefined();
  });

  it("system.v5 hanya aktif lewat env", async () => {
    process.env.AI_SYSTEM_PROMPT_VERSION = "system.v5";
    const { getServerEnv } = await import("./env");
    expect(getServerEnv().AI_SYSTEM_PROMPT_VERSION).toBe("system.v5");
  });

  it("versi prompt di luar enum ditolak", async () => {
    process.env.AI_SYSTEM_PROMPT_VERSION = "system.v9";
    const { getServerEnv } = await import("./env");
    expect(() => getServerEnv()).toThrow("Konfigurasi env tidak valid");
  });

  it("T_rendah lebih besar dari T_tinggi ditolak; sama atau lebih kecil diterima", async () => {
    process.env.RAG_CLARIFY_THRESHOLD = "0.8";
    const first = await import("./env");
    expect(() => first.getServerEnv()).toThrow("RAG_CLARIFY_THRESHOLD");

    vi.resetModules();
    process.env.RAG_CLARIFY_THRESHOLD = "0.5";
    const second = await import("./env");
    expect(second.getRelevanceThresholds()).toEqual({ tinggi: 0.7, rendah: 0.5 });
  });
});
