import type { SupabaseClient } from "@supabase/supabase-js";
import { getLLM } from "@/lib/ai/gateway";
import type { LLMProvider } from "@/lib/ai/types";
import { QUIZ_PROMPT_VERSION, QUIZ_SYSTEM_PROMPT_V1 } from "@/lib/ai/prompts/quiz.v1";
import { scanAndRedact } from "@/lib/privacy";
import { writeAudit, type AuditAction } from "@/modules/audit";
import {
  firstIssue,
  generateQuizInputSchema,
  quizUploadSchema,
  rejectQuizInputSchema,
  type QuizQuestionInput,
} from "./schema";
import { buildQuizContext, parseGeneratedQuiz } from "./generation";

export interface QuizResult {
  success: boolean;
  error?: string;
  quizId?: string;
}

const GENERIC_ERROR = "Gagal memproses kuis. Coba lagi.";
const MAX_CONTEXT_CHARS = 14000;
const MAX_CHUNKS = 40;

interface ActiveSource {
  id: string;
  title: string;
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Sumber hanya boleh dipakai bila aktif dan masa berlakunya belum lewat (seperti retrieval RAG). */
async function fetchActiveSources(
  supabase: SupabaseClient,
  sourceIds: string[]
): Promise<Map<string, ActiveSource>> {
  const { data, error } = await supabase
    .from("sources")
    .select("id, title, status, effective_date, review_due_date")
    .in("id", sourceIds);
  if (error || !data) return new Map();

  const now = today();
  const map = new Map<string, ActiveSource>();
  for (const row of data as Array<Record<string, unknown>>) {
    const effective = String(row.effective_date ?? "");
    const due = row.review_due_date ? String(row.review_due_date) : null;
    if (
      row.status === "active" &&
      effective &&
      effective <= now &&
      (due === null || due >= now)
    ) {
      map.set(String(row.id), { id: String(row.id), title: String(row.title ?? "") });
    }
  }
  return map;
}

interface CreateQuizOptions {
  title: string;
  questions: QuizQuestionInput[];
  generatedByAi: boolean;
  promptVersion?: string;
  auditAction: Extract<AuditAction, "quiz.generate" | "quiz.import">;
}

/**
 * Satu-satunya jalan pembuatan kuis: selalu berstatus in_review dengan
 * created_by tercatat, agar reviewer (bukan pembuatnya) yang menerbitkan.
 */
export async function createQuizWithQuestions(
  supabase: SupabaseClient,
  actorId: string,
  options: CreateQuizOptions
): Promise<QuizResult> {
  const parsed = quizUploadSchema.safeParse({ title: options.title, questions: options.questions });
  if (!parsed.success) return { success: false, error: firstIssue(parsed.error) };
  const { title, questions } = parsed.data;

  const sourceIds = [...new Set(questions.map((q) => q.sourceId))];
  const active = await fetchActiveSources(supabase, sourceIds);
  if (sourceIds.some((id) => !active.has(id))) {
    return {
      success: false,
      error:
        "Satu atau lebih sourceId tidak ditemukan sebagai sumber resmi aktif (tidak ada, belum aktif, atau sudah lewat masa berlaku). Periksa UUID sumbernya atau pilih sumber aktif terbaru.",
    };
  }

  const { data: quiz, error: quizError } = await supabase
    .from("quizzes")
    .insert({
      title,
      status: "in_review",
      created_by: actorId,
      generated_by_ai: options.generatedByAi,
      prompt_version: options.promptVersion ?? null,
    })
    .select("id")
    .single();

  if (quizError || !quiz) return { success: false, error: GENERIC_ERROR };
  const quizId = String((quiz as { id: string }).id);

  const { error: questionsError } = await supabase.from("quiz_questions").insert(
    questions.map((q) => ({
      quiz_id: quizId,
      question: q.question,
      options: q.options,
      answer_key: q.answerKey,
      explanation: q.explanation,
      source_id: q.sourceId,
    }))
  );

  if (questionsError) {
    // Jangan tinggalkan kuis kosong tanpa soal: bersihkan baris induknya.
    await supabase.from("quizzes").delete().eq("id", quizId);
    return { success: false, error: GENERIC_ERROR };
  }

  await writeAudit(supabase, {
    actorId,
    action: options.auditAction,
    objectType: "quiz",
    objectId: quizId,
    summary: `${options.auditAction === "quiz.generate" ? "Kuis dibuat dari sumber dengan bantuan AI" : "Kuis diunggah editor"}: ${title}`,
  });
  return { success: true, quizId };
}

/** Terima alias snake_case (answer_key/source_id) yang lazim ditulis tangan di JSON. */
function normalizeUploadAliases(input: unknown): unknown {
  if (!input || typeof input !== "object") return input;
  const top = { ...(input as Record<string, unknown>) };
  if (top.sourceId === undefined && top.source_id !== undefined) top.sourceId = top.source_id;
  if (Array.isArray(top.questions)) {
    top.questions = top.questions.map((item) => {
      if (!item || typeof item !== "object") return item;
      const q = { ...(item as Record<string, unknown>) };
      if (q.answerKey === undefined && q.answer_key !== undefined) q.answerKey = q.answer_key;
      if (q.sourceId === undefined && q.source_id !== undefined) q.sourceId = q.source_id;
      return q;
    });
  }
  return top;
}

/** Unggah soal dari berkas JSON editor; kunci harus sama persis dengan salah satu pilihan. */
export async function uploadQuiz(
  supabase: SupabaseClient,
  actorId: string,
  input: unknown
): Promise<QuizResult> {
  const parsed = quizUploadSchema.safeParse(normalizeUploadAliases(input));
  if (!parsed.success) return { success: false, error: firstIssue(parsed.error) };
  return createQuizWithQuestions(supabase, actorId, {
    title: parsed.data.title,
    questions: parsed.data.questions,
    generatedByAi: false,
    auditAction: "quiz.import",
  });
}

async function fetchSourceChunks(supabase: SupabaseClient, sourceId: string) {
  const { data, error } = await supabase
    .from("source_chunks")
    .select("content, section_ref")
    .eq("source_id", sourceId)
    .order("page_ref", { ascending: true })
    .limit(MAX_CHUNKS);
  if (error || !data) return [];

  const selected: Array<{ content: string; sectionRef: string | null }> = [];
  let chars = 0;
  for (const row of data as Array<{ content: string; section_ref?: string | null }>) {
    if (selected.length > 0 && chars + row.content.length > MAX_CONTEXT_CHARS) break;
    selected.push({ content: row.content, sectionRef: row.section_ref ?? null });
    chars += row.content.length;
  }
  return selected;
}

/**
 * Buat draf soal dari chunk satu sumber resmi aktif:
 * konteks disamarkan dulu, keluaran model divalidasi Zod + grounding,
 * lalu disimpan sebagai in_review (belum tayang tanpa persetujuan reviewer).
 */
export async function generateQuiz(
  supabase: SupabaseClient,
  actorId: string,
  input: unknown,
  llmOverride?: LLMProvider
): Promise<QuizResult> {
  const parsed = generateQuizInputSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: firstIssue(parsed.error) };
  const { title, topic, sourceId, count } = parsed.data;

  const active = await fetchActiveSources(supabase, [sourceId]);
  const source = active.get(sourceId);
  if (!source) {
    return { success: false, error: "Sumber resmi tidak ditemukan, tidak aktif, atau sudah lewat masa berlakunya." };
  }

  const chunks = await fetchSourceChunks(supabase, sourceId);
  if (chunks.length === 0) {
    return { success: false, error: "Sumber resmi belum memiliki isi yang bisa dibuat soal. Unggah ulang dokumen sumbernya dulu." };
  }

  const context = scanAndRedact(buildQuizContext(chunks)).redacted;
  const llm = llmOverride ?? getLLM();

  let generated;
  try {
    const output = await llm.generate({
      system: QUIZ_SYSTEM_PROMPT_V1,
      context,
      question: `Buat tepat ${count} soal pilihan ganda${topic ? ` tentang: ${topic}` : ""}. Setiap soal wajib menyebut chunk_indexes yang menjadi dasarnya.`,
      maxTokens: 4000,
      timeoutMs: 60000,
    });
    generated = parseGeneratedQuiz(output.text, context, chunks.length);
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Pembuatan soal gagal. Coba lagi.",
    };
  }

  if (generated.questions.length !== count) {
    return { success: false, error: `Model mengembalikan ${generated.questions.length} soal, bukan ${count} yang diminta. Coba buat lagi.` };
  }

  return createQuizWithQuestions(supabase, actorId, {
    title: title ?? `Kuis ${source.title}`.slice(0, 150),
    questions: generated.questions.map((q) => ({
      question: q.question,
      options: q.options,
      answerKey: q.options[q.correct_index]!,
      explanation: q.explanation,
      sourceId,
    })),
    generatedByAi: true,
    promptVersion: QUIZ_PROMPT_VERSION,
    auditAction: "quiz.generate",
  });
}

async function fetchQuiz(supabase: SupabaseClient, id: string) {
  const { data } = await supabase
    .from("quizzes")
    .select("id, status, created_by")
    .eq("id", id)
    .maybeSingle();
  return data as { id: string; status: string; created_by: string | null } | null;
}

async function decideQuiz(
  supabase: SupabaseClient,
  id: string,
  actorId: string,
  action: "approve" | "reject",
  note?: string
): Promise<QuizResult> {
  const quiz = await fetchQuiz(supabase, id);
  if (!quiz) return { success: false, error: "Kuis tidak ditemukan" };
  if (quiz.status !== "in_review") {
    return { success: false, error: `Status kuis bukan in_review: ${quiz.status}` };
  }
  // Four-eyes: pembuat soal tidak boleh menerbitkan/menolak soal buatannya sendiri.
  // Kuis lama sebelum kolom created_by ada (null) tetap boleh diputuskan reviewer.
  if (quiz.created_by && quiz.created_by === actorId) {
    return { success: false, error: "Pembuat kuis tidak boleh menyetujui kuisnya sendiri" };
  }

  const update =
    action === "approve"
      ? { status: "published", reviewed_by: actorId, review_note: null }
      : { status: "rejected", reviewed_by: actorId, review_note: note ?? null };

  const { data, error } = await supabase
    .from("quizzes")
    .update(update)
    .eq("id", id)
    .eq("status", "in_review")
    .select("id");
  if (error) return { success: false, error: GENERIC_ERROR };
  if (!data?.length) return { success: false, error: GENERIC_ERROR };

  await writeAudit(supabase, {
    actorId,
    action: action === "approve" ? "quiz.approve" : "quiz.reject",
    objectType: "quiz",
    objectId: id,
    summary: action === "approve" ? "Kuis disetujui dan diterbitkan" : `Kuis ditolak: ${note ?? ""}`,
  });
  return { success: true, quizId: id };
}

export async function approveQuiz(
  supabase: SupabaseClient,
  id: string,
  actorId: string
): Promise<QuizResult> {
  return decideQuiz(supabase, id, actorId, "approve");
}

export async function rejectQuiz(
  supabase: SupabaseClient,
  id: string,
  actorId: string,
  note: string
): Promise<QuizResult> {
  const parsed = rejectQuizInputSchema.safeParse({ note });
  if (!parsed.success) return { success: false, error: firstIssue(parsed.error) };
  return decideQuiz(supabase, id, actorId, "reject", parsed.data.note);
}

/** Daftar kuis untuk admin, termasuk soal dan judul sumbernya. */
export async function listQuizzesForAdmin(supabase: SupabaseClient, status?: string) {
  let query = supabase
    .from("quizzes")
    .select(
      "id, title, status, created_by, reviewed_by, review_note, generated_by_ai, prompt_version, created_at, quiz_questions(id, question, options, answer_key, explanation, source_id, sources(title, effective_date))"
    )
    .order("created_at", { ascending: false });
  if (status) query = query.eq("status", status);

  const { data, error } = await query;
  if (error) return [];
  return data ?? [];
}
