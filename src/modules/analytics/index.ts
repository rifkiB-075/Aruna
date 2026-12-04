// Agregat dan dashboard admin. Data anonim dan tersaring PII.
import type { SupabaseClient } from "@supabase/supabase-js";
import { getAdminClient } from "@/lib/supabase/admin";
import { scanAndRedact } from "@/lib/privacy";
import type { ChatStatus } from "@/types";

const WINDOW_DAYS = 30;

export const REPORT_STATUSES = ["new", "reviewing", "done"] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export interface AdminAnalytics {
  totalChats: number;
  answeredCount: number;
  unansweredCount: number;
  answeredRate: number;
  topTopics: Array<{ topic: string; count: number }>;
  unansweredQuestions: Array<{
    id: string;
    question: string;
    count: number;
    created_at: string;
    status: ReportStatus;
  }>;
  reports: Array<{
    id: string;
    reason: string | null;
    status: ReportStatus;
    created_at: string;
  }>;
}

interface ChatEventRow {
  status: ChatStatus;
  topic: string | null;
}

interface UnansweredRow {
  id: string;
  redacted_question: string;
  count: number;
  created_at: string;
  follow_up: ReportStatus;
}

interface ReportRow {
  id: string;
  reason_redacted: string | null;
  status: ReportStatus;
  created_at: string;
}

interface TopicRow {
  service_types: { name: string } | Array<{ name: string }> | null;
}

export interface ChatTelemetryInput {
  question: string;
  status: ChatStatus;
  sourceIds: string[];
  retrievalScore: number;
  /** Dari diagnostic.finalStatus; dipakai agar gangguan teknis bukan knowledge gap. */
  diagnosticStatus?: string;
  modelVersion?: string;
  promptVersion?: string;
}

/** Ambil agregat 30 hari untuk dashboard admin. Melempar error bila query gagal. */
export async function getAdminAnalytics(
  supabase: SupabaseClient
): Promise<AdminAnalytics> {
  const since = new Date(Date.now() - WINDOW_DAYS * 24 * 60 * 60 * 1000).toISOString();

  const { data: chatEvents, error: chatError } = await supabase
    .from("chat_events")
    .select("status, topic")
    .gte("created_at", since);
  if (chatError) throw new Error("Gagal membaca statistik percakapan");

  const { data: unanswered, error: unansweredError } = await supabase
    .from("unanswered_questions")
    .select("id, redacted_question, count, created_at, follow_up")
    .order("count", { ascending: false })
    .limit(20);
  if (unansweredError) throw new Error("Gagal membaca pertanyaan belum terjawab");

  const { data: reports, error: reportsError } = await supabase
    .from("answer_reports")
    .select("id, reason_redacted, status, created_at")
    .order("created_at", { ascending: false })
    .limit(20);
  if (reportsError) throw new Error("Gagal membaca laporan jawaban");

  const events = (chatEvents ?? []) as unknown as ChatEventRow[];
  const totalChats = events.length;
  const answeredCount = events.filter((event) => event.status === "answered").length;
  const unansweredCount = events.filter((event) => event.status === "fallback").length;

  const topicCounts = new Map<string, number>();
  for (const event of events) {
    const topic = event.topic?.trim();
    if (topic) topicCounts.set(topic, (topicCounts.get(topic) ?? 0) + 1);
  }

  return {
    totalChats,
    answeredCount,
    unansweredCount,
    answeredRate: totalChats > 0 ? Math.round((answeredCount / totalChats) * 100) : 0,
    topTopics: [...topicCounts.entries()]
      .map(([topic, count]) => ({ topic, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10),
    unansweredQuestions: ((unanswered ?? []) as unknown as UnansweredRow[]).map((row) => ({
      id: row.id,
      question: row.redacted_question,
      count: row.count,
      created_at: row.created_at,
      status: row.follow_up,
    })),
    reports: ((reports ?? []) as unknown as ReportRow[]).map((row) => ({
      id: row.id,
      reason: row.reason_redacted,
      status: row.status,
      created_at: row.created_at,
    })),
  };
}

/**
 * Catat metrik chat tanpa isi percakapan mentah. Knowledge gap hanya dibuat
 * untuk fallback yang benar-benar karena sumber tidak tersedia, bukan gangguan.
 * Mengembalikan id chat_event agar laporan jawaban keliru bisa ditautkan.
 */
export async function recordChatTelemetry(
  input: ChatTelemetryInput,
  client: SupabaseClient = getAdminClient()
): Promise<string | null> {
  const topic = await resolveTopic(client, input.sourceIds);
  const score = Number.isFinite(input.retrievalScore) ? input.retrievalScore : null;

  const { data: event, error: eventError } = await client
    .from("chat_events")
    .insert({
      topic,
      status: input.status,
      retrieval_score: score,
      source_ids: input.sourceIds,
      model_version: input.modelVersion ?? null,
      prompt_version: input.promptVersion ?? null,
    })
    .select("id")
    .single();
  if (eventError) throw new Error("Gagal mencatat metrik percakapan");

  const chatEventId =
    (event as unknown as { id?: string } | null)?.id ?? null;

  if (input.status !== "fallback" || input.diagnosticStatus === "gangguan") {
    return chatEventId;
  }

  const scan = scanAndRedact(input.question);
  const redactedQuestion = scan.redacted.trim();
  // Versi sudah disamarkan boleh disimpan; pastikan tidak ada PII yang terlewat.
  if (redactedQuestion.length === 0 || scanAndRedact(redactedQuestion).hasPii) {
    return chatEventId;
  }

  await recordUnansweredQuestion(client, redactedQuestion, topic);
  return chatEventId;
}

async function resolveTopic(
  client: SupabaseClient,
  sourceIds: string[]
): Promise<string | null> {
  if (sourceIds.length === 0) return null;

  const { data, error } = await client
    .from("sources")
    .select("service_types(name)")
    .in("id", sourceIds)
    .limit(1);
  if (error) throw new Error("Gagal membaca topik sumber");

  const row = ((data ?? []) as unknown as TopicRow[])[0];
  const relation = row?.service_types;
  const topic = Array.isArray(relation) ? relation[0]?.name : relation?.name;
  return topic?.trim() || null;
}

async function recordUnansweredQuestion(
  client: SupabaseClient,
  redactedQuestion: string,
  topic: string | null
): Promise<void> {
  const { data: existing, error: findError } = await client
    .from("unanswered_questions")
    .select("id, count")
    .eq("redacted_question", redactedQuestion)
    .limit(1)
    .maybeSingle();
  if (findError) throw new Error("Gagal mencari knowledge gap");

  if (existing) {
    const { id, count } = existing as unknown as { id: string; count: number };
    const { error } = await client
      .from("unanswered_questions")
      .update({ count: count + 1, follow_up: "new" })
      .eq("id", id);
    if (error) throw new Error("Gagal memperbarui knowledge gap");
    return;
  }

  const { error } = await client.from("unanswered_questions").insert({
    redacted_question: redactedQuestion,
    topic,
    count: 1,
    follow_up: "new",
  });
  if (error) throw new Error("Gagal mencatat knowledge gap");
}
