import { scanAndRedact } from "@/lib/privacy";
import type { ChatStatus } from "@/types";
import { processChat, type ChatResponse, type RefinementContext } from "./orchestrator";
import type { SourceCitation } from "@/modules/retrieval";
import { createClient } from "@/lib/supabase/server";

export interface ChatResult {
  status: ChatStatus;
  answer?: string;
  piiWarning: boolean;
  sourceIds: string[];
  citations: SourceCitation[];
  retrievalScore: number;
  diagnostic?: ChatResponse["diagnostic"];
}

/**
 * Orkestrasi RAG chatbot (docs/03-ARCHITECTURE.md 6.2).
 * Memanggil processChat yang lengkap dengan retrieval + LLM + validasi.
 */
export async function handleChat(question: string, _simpleLanguage = false, _javaneseMode = false, refinement?: RefinementContext): Promise<ChatResult> {
  const scan = scanAndRedact(question);
  // Hanya scan.redacted yang boleh diproses lebih lanjut. Isi mentah tidak dicatat.
  if (scan.findings.length > 0) {
    return {
      status: "out_of_scope",
      answer:
        "Pertanyaan Anda mengandung data pribadi. Untuk keamanan, mohon jangan menyertakan NIK, nama lengkap, alamat, atau data pribadi lainnya. Silakan ajukan pertanyaan umum tentang prosedur layanan.",
      piiWarning: scan.hasPii,
      sourceIds: [],
      citations: [],
      retrievalScore: 0,
    };
  }

  // Delegasi ke orchestrator lengkap
  const supabase = await createClient();
  const result = await processChat(supabase, question, _simpleLanguage, _javaneseMode, refinement);
  return {
    status: result.status,
    answer: result.answer,
    piiWarning: result.containsPII,
    sourceIds: result.sourceIds,
    citations: result.citations,
    retrievalScore: result.retrievalScore,
    diagnostic: result.diagnostic,
  };
}

// Export modul chat baru
export { processChat } from "./orchestrator";
export type { ChatResponse, ChatStatus as ChatResponseStatus } from "./orchestrator";
export {
  buildSessionTitle,
  createSession,
  deleteAllSessions,
  deleteSession,
  getOwnedSession,
  getSessionMessages,
  getUserSessions,
  saveMessages,
} from "./history";
export type {
  AssistantMessageMetadata,
  ChatMessage as StoredChatMessage,
  ChatSession as ChatSessionRecord,
} from "./history";
