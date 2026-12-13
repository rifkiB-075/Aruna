import { getLLM } from "@/lib/ai/gateway";
import {
  NORMALIZE_QUERY_PROMPT_V1,
  normalizedQuerySchema,
  type NormalizedQuery,
} from "@/lib/ai/prompts/normalize-query.v1";
import type { LLMProvider } from "@/lib/ai/types";

/**
 * Normalisasi query (langkah [1b] docs/03 6.2): rapikan typo/singkatan agar
 * retrieval tidak jatuh, tanpa mengubah maksud dan tanpa menambah fakta.
 * Input WAJIB sudah disamarkan (scanAndRedact) oleh pemanggil; fungsi ini
 * tidak menerima teks mentah. Gagal Zod/timeout/provider -> pertanyaan asli
 * tersamarkan, jenis "layanan", ambigu false (tidak memblokir pengguna).
 */

export interface NormalizeOutcome {
  result: NormalizedQuery;
  /** true hanya bila keluaran model lolos skema Zod. */
  ok: boolean;
  durationMs: number;
}

export function normalizationFallback(redactedQuestion: string): NormalizedQuery {
  return {
    query: redactedQuestion,
    layanan: null,
    skenario: null,
    jenis: "layanan",
    ambigu: false,
  };
}

function extractJsonObject(text: string): string | null {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  return text.slice(start, end + 1);
}

export async function normalizeQuery(
  redactedQuestion: string,
  options: { timeoutMs: number; llm?: Pick<LLMProvider, "generate"> } = { timeoutMs: 2000 },
): Promise<NormalizeOutcome> {
  const start = Date.now();
  const fallback = (): NormalizeOutcome => ({
    result: normalizationFallback(redactedQuestion),
    ok: false,
    durationMs: Date.now() - start,
  });

  try {
    const llm = options.llm ?? getLLM();
    // Netralkan penutup tag agar isi tidak bisa keluar dari blok data.
    const safeQuestion = redactedQuestion.replaceAll("</pertanyaan>", "< /pertanyaan>");
    const timeout = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error("normalisasi timeout")), options.timeoutMs);
    });
    const output = await Promise.race([
      llm.generate({
        system: NORMALIZE_QUERY_PROMPT_V1,
        context: "",
        question: `<pertanyaan>${safeQuestion}</pertanyaan>`,
        maxTokens: 300,
        timeoutMs: options.timeoutMs,
      }),
      timeout,
    ]);

    const jsonText = extractJsonObject(output.text);
    if (!jsonText) return fallback();
    const parsed = JSON.parse(jsonText) as unknown;
    const result = normalizedQuerySchema.safeParse(parsed);
    if (!result.success) return fallback();
    return { result: result.data, ok: true, durationMs: Date.now() - start };
  } catch {
    return fallback();
  }
}
