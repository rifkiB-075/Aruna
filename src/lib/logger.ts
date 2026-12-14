import pino from "pino";

/**
 * Logger terstruktur untuk diagnostik chat.
 * 
 * CATATAN: Jangan mencatat isi pertanyaan, isi jawaban, atau PII.
 * Hanya kode dan angka (AGENTS A6 poin 2 dan 7).
 */
export const chatLogger = pino({
  level: process.env.NODE_ENV === "production" ? "info" : "debug",
});

/**
 * Metadata diagnostik untuk satu percobaan LLM.
 */
export interface LLMAttemptLog {
  attempt: number;
  durationMs: number;
  finishReason?: string;
  /** Model yang benar-benar menjawab (router OpenRouter bisa memilih model lain). */
  model?: string;
  textLength: number;
  /** Token berpikir yang ikut memakan maxTokens (model reasoning). */
  reasoningTokens?: number;
  hasError: boolean;
  errorType?: string;
}

/**
 * Metadata diagnostik untuk satu percobaan retrieval.
 */
export interface RetrievalLog {
  chunksFound: number;
  maxScore: number;
  topK: number;
}

/**
 * Metadata diagnostik untuk validasi pasca-generasi.
 */
export interface ValidationLog {
  result: "ok" | "sitasi_tidak_valid" | "json_gagal" | "timeout" | "error_provider";
  hasCitation: boolean;
  citationPattern: string;
}

/**
 * Hasil akhir diagnosa chat.
 */
export interface ChatDiagnosticLog {
  questionLength: number; // Hanya panjang, bukan isi
  retrieval: RetrievalLog;
  llmAttempts: LLMAttemptLog[];
  validation: ValidationLog;
  finalStatus:
    | "answered"
    | "clarify"
    | "sapaan"
    | "di_luar_cakupan"
    | "fallback_skor_rendah"
    | "fallback_validasi"
    | "fallback_injeksi"
    | "fallback_di_luar_cakupan"
    | "fallback_kontradiksi"
    | "gangguan";
  finalReason: string;
  totalDurationMs: number;
}