import type { SupabaseClient } from "@supabase/supabase-js";
import { retrieveChunks, buildContext } from "../retrieval";
import { getLLM } from "@/lib/ai/gateway";
import { scanAndRedact } from "@/lib/privacy";
import { getServerEnv } from "@/lib/config/env";
import { SYSTEM_PROMPT, wrapAsData } from "@/lib/ai/prompts";
import { chatLogger, type ChatDiagnosticLog, type LLMAttemptLog, type RetrievalLog, type ValidationLog } from "@/lib/logger";

/**
 * Orkestrasi chat: retrieval → LLM → validasi sitasi → fallback.
 */

export type ChatStatus = "answered" | "fallback" | "out_of_scope";

export interface ChatResponse {
  answer: string;
  status: ChatStatus;
  sourceIds: string[];
  retrievalScore: number;
  containsPII: boolean;
  diagnostic?: ChatDiagnosticLog;
}

/**
 * Prompt bahasa sederhana - Turunan dari SYSTEM_PROMPT dengan aturan tambahan.
 */
const SIMPLE_LANGUAGE_PROMPT = `${SYSTEM_PROMPT}

ATURAN TAMBAHAN UNTUK BAHASA SEDERHANA:
- Gunakan kata-kata sehari-hari, kalimat pendek (maksimal 15 kata), hindari istilah teknis.
- Contoh: ganti "mengajukan permohonan" → "mengurus", "persyaratan administratif" → "berkas yang perlu dibawa".
- JANGAN mengubah angka, biaya, syarat resmi, atau istilah hukum penting (tetap gunakan nama dokumen resmi seperti "KTP-el", "KK", "Akta Kelahiran").`;

/** Validasi sitasi: cocok dengan [n] dan [n, m] */
const CITATION_REGEX = /\[\d+(?:,\s*\d+)*\]/;

/**
 * Process chat: PII scan → retrieval → LLM → validasi → fallback.
 * Dengan log diagnostik (tanpa PII).
 */
export async function processChat(
  supabase: SupabaseClient,
  question: string,
  simpleLanguage = false,
  javaneseMode = false
): Promise<ChatResponse> {
  const startTime = Date.now();
  
  // Inisialisasi log diagnostik
  const diagnostic: ChatDiagnosticLog = {
    questionLength: question.length,
    retrieval: { chunksFound: 0, maxScore: 0, topK: 0 },
    llmAttempts: [],
    validation: { result: "ok", hasCitation: false, citationPattern: "" },
    finalStatus: "gangguan",
    finalReason: "",
    totalDurationMs: 0,
  };

  // 1. PII scan (blokir bila ada PII)
  const piiScan = scanAndRedact(question);
  if (piiScan.findings.length > 0) {
    diagnostic.finalReason = "PII terdeteksi";
    diagnostic.totalDurationMs = Date.now() - startTime;
    chatLogger.warn({ diagnostic }, "Chat diblokir: PII terdeteksi");
    return {
      answer:
        "Pertanyaan Anda mengandung data pribadi. Untuk keamanan, mohon jangan menyertakan NIK, nama lengkap, alamat, atau data pribadi lainnya. Silakan ajukan pertanyaan umum tentang prosedur layanan.",
      status: "out_of_scope",
      sourceIds: [],
      retrievalScore: 0,
      containsPII: true,
      diagnostic,
    };
  }

  // 2. Retrieval
  const retrievalStart = Date.now();
  const retrieval = await retrieveChunks(supabase, question);
  const retrievalDuration = Date.now() - retrievalStart;

  diagnostic.retrieval = {
    chunksFound: retrieval.chunks.length,
    maxScore: retrieval.chunks.length > 0 ? Math.max(...retrieval.chunks.map((c) => c.score)) : 0,
    topK: retrieval.chunks.length,
  };

  chatLogger.debug({ 
    chunksFound: retrieval.chunks.length, 
    maxScore: diagnostic.retrieval.maxScore,
    retrievalDurationMs: retrievalDuration 
  }, "Retrieval selesai");

  if (retrieval.chunks.length === 0) {
    // Tidak ada konteks → fallback (bukan gangguan teknis)
    const env = getServerEnv();
    diagnostic.finalStatus = "fallback_skor_rendah";
    diagnostic.finalReason = "Tidak ada chunk ditemukan";
    diagnostic.totalDurationMs = Date.now() - startTime;
    diagnostic.validation.result = "ok";
    chatLogger.info({ diagnostic }, "Fallback: tidak ada sumber");
    return {
      answer: `Informasi belum tersedia. Silakan hubungi ${env.OFFICIAL_CHANNEL_TEXT}.`,
      status: "fallback",
      sourceIds: [],
      retrievalScore: 0,
      containsPII: false,
      diagnostic,
    };
  }

  const maxScore = diagnostic.retrieval.maxScore;

  // Cek ambang relevansi sebelum memanggil LLM (ARCHITECTURE 6.2 langkah [4])
  const env = getServerEnv();
  if (maxScore < env.RAG_RELEVANCE_THRESHOLD) {
    diagnostic.finalStatus = "fallback_skor_rendah";
    diagnostic.finalReason = `Skor ${maxScore} di bawah ambang ${env.RAG_RELEVANCE_THRESHOLD}`;
    diagnostic.totalDurationMs = Date.now() - startTime;
    diagnostic.validation.result = "ok";
    chatLogger.info({ diagnostic }, "Fallback: skor di bawah ambang");
    return {
      answer: `Informasi belum tersedia. Silakan hubungi ${env.OFFICIAL_CHANNEL_TEXT}.`,
      status: "fallback",
      sourceIds: retrieval.sourceIds,
      retrievalScore: maxScore,
      containsPII: false,
      diagnostic,
    };
  }

  // 3. Build konteks dengan pembatas data (bukan instruksi)
  const rawContext = buildContext(retrieval.chunks);
  const context = wrapAsData("KONTEKS_SUMBER", rawContext);
  const wrappedQuestion = wrapAsData("PERTANYAAN_WARGA", question);

  // 4. Generate jawaban dengan retry 1x (ARCHITECTURE bagian 7)
  const llm = getLLM();
  const systemPrompt = simpleLanguage ? SIMPLE_LANGUAGE_PROMPT : SYSTEM_PROMPT;
  let maxTokens = env.LLM_MAX_TOKENS;
  
  let outputText = "";
  let lastError: Error | undefined;
  let lastFinishReason: string | undefined;
  const maxRetries = 1;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const attemptStart = Date.now();
    const attemptLog: LLMAttemptLog = {
      attempt: attempt + 1,
      durationMs: 0,
      textLength: 0,
      hasError: false,
    };

    try {
      const output = await llm.generate({
        system: systemPrompt,
        context,
        question: wrappedQuestion,
        maxTokens,
        timeoutMs: env.LLM_TIMEOUT_MS,
      });
      
      outputText = output.text;
      lastFinishReason = output.finishReason;
      attemptLog.durationMs = Date.now() - attemptStart;
      attemptLog.textLength = outputText.length;
      attemptLog.finishReason = output.finishReason;
      
      diagnostic.llmAttempts.push(attemptLog);
      chatLogger.debug({ 
        attempt: attempt + 1, 
        durationMs: attemptLog.durationMs,
        textLength: outputText.length,
        finishReason: output.finishReason
      }, "LLM attempt selesai");
      
      // Jika jawaban terpotong (length) dan masih punya retry, coba lagi dengan lebih banyak token
      if (output.finishReason === "length" && attempt < maxRetries) {
        maxTokens = Math.floor(maxTokens * 2); // Double maxTokens untuk retry
        chatLogger.info({ attempt: attempt + 1, newMaxTokens: maxTokens }, "Jawaban terpotong, retry dengan maxTokens 2x");
        outputText = ""; // Reset untuk retry
        continue; // Retry akan pakai maxTokens baru
      }
      
      // Berhasil atau sudah tidak bisa retry
      break;
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      attemptLog.durationMs = Date.now() - attemptStart;
      attemptLog.hasError = true;
      attemptLog.errorType = lastError.name;
      diagnostic.llmAttempts.push(attemptLog);
      
      chatLogger.error({ 
        attempt: attempt + 1, 
        error: lastError.message,
        durationMs: attemptLog.durationMs
      }, "LLM attempt gagal");
      
      // Jika ini percobaan terakhir dan gagal, catat sebagai gangguan
      if (attempt === maxRetries) {
        diagnostic.finalStatus = "gangguan";
        diagnostic.finalReason = `Error provider: ${lastError.message}`;
        diagnostic.validation.result = "error_provider";
        diagnostic.totalDurationMs = Date.now() - startTime;
        
        chatLogger.error({ diagnostic }, "Gangguan: semua percobaan LLM gagal");
        return {
          answer: "Mohon maaf, ada gangguan teknis. Silakan coba lagi sebentar atau hubungi Panduan Layanan.",
          status: "fallback",
          sourceIds: retrieval.sourceIds,
          retrievalScore: maxScore,
          containsPII: false,
          diagnostic,
        };
      }
    }
  }

  // Cek apakah jawaban terpotong (finish_reason = "length" berarti melampaui max_tokens)
  if (lastFinishReason === "length" || (outputText.length < 50 && lastFinishReason === undefined)) {
    diagnostic.finalStatus = "gangguan";
    diagnostic.finalReason = `Jawaban terpotong (finish_reason: ${lastFinishReason || "unknown"})`;
    diagnostic.validation.result = "timeout";
    diagnostic.totalDurationMs = Date.now() - startTime;
    
    chatLogger.warn({ diagnostic, finishReason: lastFinishReason }, "Gangguan: jawaban terpotong");
    return {
      answer: "Mohon maaf, jawaban terputus. Silakan coba lagi.",
      status: "fallback",
      sourceIds: retrieval.sourceIds,
      retrievalScore: maxScore,
      containsPII: false,
      diagnostic,
    };
  }

  let finalAnswer = outputText;

  // 5. Terjemahan Bahasa Jawa (bila diminta)
  if (javaneseMode) {
    const javaneseStart = Date.now();
    try {
      const javanesePrompt = `Terjemahkan teks berikut ke Bahasa Jawa Ngoko (informal, sehari-hari).

Aturan:
- Tetap jaga angka, biaya, nama dokumen resmi (KTP-el, KK, Akta), dan nomor sitasi [1] [2] dst.
- Gunakan Bahasa Jawa yang natural, bukan terjemahan kata-per-kata.
- Jangan ubah struktur sitasi atau informasi prosedural.

Teks:
${outputText}

Terjemahan Bahasa Jawa:`;

      const javaneseOutput = await llm.generate({
        system: "Kamu adalah penerjemah Bahasa Indonesia ke Bahasa Jawa Ngoko.",
        context: "",
        question: javanesePrompt,
        maxTokens: 1200,
      });

      finalAnswer = `${javaneseOutput.text}\n\n---\n*Terjemahan bantuan AI. Mohon konfirmasi ke kanal resmi untuk kepastian.*`;
      chatLogger.debug({ durationMs: Date.now() - javaneseStart }, "Terjemahan Jawa selesai");
    } catch (err) {
      chatLogger.error({ error: err instanceof Error ? err.message : String(err) }, "Terjemahan Jawa gagal");
      // Fallback: tetap pakai bahasa Indonesia
    }
  }

  // 6. Validasi sitasi
  const hasCitation = CITATION_REGEX.test(finalAnswer);
  const citationMatch = finalAnswer.match(CITATION_REGEX);
  
  diagnostic.validation = {
    result: hasCitation ? "ok" : "sitasi_tidak_valid",
    hasCitation,
    citationPattern: citationMatch?.[0] || "",
  };

  chatLogger.debug({ 
    hasCitation, 
    citationPattern: citationMatch?.[0] 
  }, "Validasi sitasi");

  // Jika tidak ada sitasi DAN skor < 0.85 → fallback (bukan gangguan)
  if (!hasCitation && maxScore < 0.85) {
    diagnostic.finalStatus = "fallback_validasi";
    diagnostic.finalReason = "Tidak ada sitasi dan skor rendah";
    diagnostic.totalDurationMs = Date.now() - startTime;
    
    chatLogger.info({ diagnostic }, "Fallback: tidak ada sitasi dan skor rendah");
    return {
      answer: `Informasi belum tersedia. Silakan hubungi ${env.OFFICIAL_CHANNEL_TEXT}.`,
      status: "fallback",
      sourceIds: retrieval.sourceIds,
      retrievalScore: maxScore,
      containsPII: false,
      diagnostic,
    };
  }

  // Jika ada sitasi valid → berhasil
  diagnostic.finalStatus = "answered";
  diagnostic.finalReason = "Jawaban valid dengan sitasi";
  diagnostic.totalDurationMs = Date.now() - startTime;
  
  chatLogger.info({ 
    textLength: finalAnswer.length,
    hasCitation,
    totalDurationMs: diagnostic.totalDurationMs
  }, "Chat berhasil dijawab");

  return {
    answer: finalAnswer,
    status: "answered",
    sourceIds: retrieval.sourceIds,
    retrievalScore: maxScore,
    containsPII: false,
    diagnostic,
  };
}