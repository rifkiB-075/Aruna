import { z } from "zod";

/** Env opsional yang boleh ditulis kosong di .env.local tanpa menggagalkan validasi. */
const optionalNonEmpty = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z.string().min(1).optional()
);

const optionalUrl = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z.string().url().optional()
);

const optionalFlag = z.preprocess(
  (value) => (typeof value === "string" ? value.trim().toLowerCase() || undefined : value),
  z.enum(["true", "false"]).optional().transform((value) => value === "true")
);

const serverSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  AI_PROVIDER: z.string().min(1),
  AI_MODEL: z.string().min(1),
  AI_API_KEY: z.string().min(1),
  /** Khusus provider OpenRouter. Tidak dipakai bila AI_PROVIDER bukan openrouter. */
  OPENROUTER_API_KEY: optionalNonEmpty,
  /**
   * Daftar API key OpenRouter dipisah koma untuk fitur chat (Tanya Asisten).
   * AI Gateway merotasi key per permintaan dan mencoba key berikutnya bila
   * key sebelumnya kena 429/401/403. Boleh dikosongkan bila hanya memakai
   * OPENROUTER_API_KEY. Hanya di server, jangan pernah di-commit.
   */
  OPENROUTER_API_KEYS: optionalNonEmpty,
  OPENROUTER_SITE_URL: optionalUrl,
  OPENROUTER_APP_NAME: optionalNonEmpty,
  /** Daftar model gratis dipisah koma untuk fallback otomatis OpenRouter. */
  OPENROUTER_FALLBACK_MODELS: optionalNonEmpty,
  /**
   * Khusus OpenRouter. `true` = kirim `reasoning: { enabled: false }` agar token
   * berpikir tidak menghabiskan maxTokens. Jangan aktifkan bila ada model yang
   * mewajibkan reasoning (permintaan akan ditolak provider).
   */
  AI_DISABLE_REASONING: optionalFlag,
  EMBEDDING_PROVIDER: z.string().min(1),
  EMBEDDING_MODEL: z.string().min(1),
  /** Kunci embedding bila provider embedding berbeda dari provider chat. */
  EMBEDDING_API_KEY: optionalNonEmpty,
  EMBEDDING_DIMENSIONS: z.coerce.number().int().positive(),
  RAG_RELEVANCE_THRESHOLD: z.coerce.number().min(0).max(1),
  RAG_TOP_K: z.coerce.number().int().positive().default(5),
  OFFICIAL_CHANNEL_TEXT: z.string().min(1),
  OFFICIAL_CHANNEL_URL: z.string().url().optional(),
  CHAT_MAX_INPUT_CHARS: z.coerce.number().int().positive().default(1000),
  CHAT_RATE_LIMIT_PER_MIN: z.coerce.number().int().positive().default(10),
  LLM_MAX_TOKENS: z.coerce.number().int().positive().default(1000),
  LLM_TIMEOUT_MS: z.coerce.number().int().positive().default(30000),
  RETENTION_DAYS_CHAT_EVENTS: z.coerce.number().int().positive().default(90),
  QUOTA_ANON_PER_DAY: z.coerce.number().int().positive().default(5),
  QUOTA_USER_PER_DAY: z.coerce.number().int().positive().default(20),
});

export type ServerEnv = z.infer<typeof serverSchema>;

let cached: ServerEnv | undefined;

/** Satu-satunya tempat membaca process.env. Hanya untuk kode server. */
export function getServerEnv(): ServerEnv {
  if (typeof window !== "undefined") {
    throw new Error("getServerEnv tidak boleh dipanggil di klien");
  }
  if (!cached) {
    const parsed = serverSchema.safeParse(process.env);
    if (!parsed.success) {
      // Jangan cetak nilai env; hanya nama kolom yang bermasalah.
      const keys = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
      throw new Error(`Konfigurasi env tidak valid: ${keys}`);
    }
    cached = parsed.data;
  }
  return cached;
}
