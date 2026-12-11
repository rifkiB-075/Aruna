import { z } from "zod";
import { handleChat } from "@/modules/chat";
import { recordChatTelemetry } from "@/modules/analytics";
import { getOfficialChannel } from "@/lib/config/channel";
import { getServerEnv } from "@/lib/config/env";
import { SYSTEM_PROMPT_VERSION } from "@/lib/ai/prompts";
import { rateLimit } from "@/lib/utils/rate-limit";
import { getCitizenAccount } from "@/modules/auth/citizen";
import { createSession, saveMessages } from "@/modules/chat/history";

const citationSchema = z.object({
  title: z.string().trim().min(1).max(300),
  section: z.string().max(200).optional(),
  effectiveDate: z.string().trim().min(1).max(50),
  url: z.string().url().max(500).optional(),
});

const bodySchema = z.object({
  question: z.string().trim().min(1).max(1000),
  simpleLanguage: z.boolean().optional().default(false),
  javaneseMode: z.boolean().optional().default(false),
  session_id: z.string().optional(),
  // Tindak lanjut penyederhanaan ("buat lebih ringkas"): jawaban asisten
  // terakhir dari klien untuk ditulis ulang gayanya di server.
  previous_answer: z.string().trim().max(8000).optional(),
  previous_citations: z.array(citationSchema).max(10).optional(),
});

export async function POST(req: Request) {
  // Kunci rate limit hanya dipakai di memori; tidak dicatat dan tidak disimpan.
  const key = req.headers.get("x-forwarded-for") ?? "anon";
  if (!rateLimit(key, 10)) {
    return Response.json({ error: "Terlalu banyak permintaan. Coba lagi sebentar." }, { status: 429 });
  }
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Pertanyaan tidak valid." }, { status: 400 });
  }

  // Gunakan orchestrator yang pakai Supabase untuk retrieval + LLM
  const result = await handleChat(parsed.data.question, parsed.data.simpleLanguage, parsed.data.javaneseMode, {
    previousAnswer: parsed.data.previous_answer,
    previousCitations: parsed.data.previous_citations,
  });

  // Metrik anonim ditulis lewat service_role; gagal mencatat tidak menggagalkan jawaban.
  let chatEventId: string | null = null;
  try {
    chatEventId = await recordChatTelemetry({
      question: parsed.data.question,
      status: result.status,
      sourceIds: result.sourceIds,
      retrievalScore: result.retrievalScore,
      diagnosticStatus: result.diagnostic?.finalStatus,
      modelVersion: getServerEnv().AI_MODEL,
      promptVersion: SYSTEM_PROMPT_VERSION,
    });
  } catch (error) {
    console.error("Failed to record chat telemetry:", error);
  }

  const channel = getOfficialChannel();

  // Handle session history kalau user logged in
  const account = await getCitizenAccount();
  let sessionId = parsed.data.session_id;

  if (account) {
    try {
      // Buat session baru kalau belum ada
      if (!sessionId) {
        const title = parsed.data.question.slice(0, 50); // Auto-title dari pertanyaan pertama
        sessionId = await createSession(account.id, title);
      }

      // Simpan messages ke history
      const assistantMessage = result.answer ?? "Maaf, pertanyaan di luar cakupan sistem. Silakan hubungi Disdukcapil.";
      await saveMessages(sessionId, account.id, parsed.data.question, assistantMessage);
    } catch (err) {
      // Silent fail - chat tetap jalan walau history gagal
      console.error('Failed to save chat history:', err);
    }
  }

  return Response.json({
    status: result.status,
    message: result.answer ?? "",
    channel: channel.text,
    piiWarning: result.piiWarning,
    // Sitasi hanya untuk jawaban yang benar-benar memakai sumber.
    citations: result.status === "answered" ? result.citations : [],
    chat_event_id: chatEventId,
    session_id: sessionId, // Return session_id untuk frontend
  });
}
