import { createClient } from "@/lib/supabase/server";
import { scanAndRedact } from "@/lib/privacy";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  metadata?: Record<string, unknown>;
  created_at: string;
}

export interface ChatSession {
  id: string;
  account_id: string;
  title: string | null;
  created_at: string;
  updated_at: string;
}

export interface AssistantMessageMetadata {
  citations?: unknown[];
  status?: string;
  chatEventId?: string | null;
  model?: string;
}

const MAX_CONTENT_LENGTH = 10000;
const MAX_TITLE_LENGTH = 80;

/**
 * Judul sesi dari pertanyaan pertama. Mengembalikan null bila pertanyaan
 * tidak lolos pemindaian PII: judul sesi tidak boleh dibuat dari teks mentah
 * yang mungkin berisi data pribadi, dan sesi semacam itu tidak disimpan.
 */
export function buildSessionTitle(question: string): string | null {
  const scan = scanAndRedact(question);
  if (!scan.safeToStore) {
    return null;
  }
  const title = scan.redacted.replace(/\s+/g, " ").trim().slice(0, MAX_TITLE_LENGTH);
  return title.length > 0 ? title : null;
}

/**
 * Simpan pasangan pesan user+assistant ke riwayat (hanya bila lolos PII scan).
 * Mengembalikan false bila pesan tidak disimpan karena PII; melempar galat
 * bila penyimpanan di database gagal agar pemanggil bisa mencatatnya.
 */
export async function saveMessages(
  sessionId: string,
  accountId: string,
  userMessage: string,
  assistantMessage: string,
  metadata?: AssistantMessageMetadata
): Promise<boolean> {
  const scanResult = scanAndRedact(userMessage);

  if (!scanResult.safeToStore) {
    // Jangan simpan bila ada PII atau ragu (termasuk jawaban pasangannya).
    return false;
  }

  const supabase = await createClient();
  const messages = [
    {
      session_id: sessionId,
      account_id: accountId,
      role: "user" as const,
      content: scanResult.redacted.slice(0, MAX_CONTENT_LENGTH),
      metadata: {},
    },
    {
      session_id: sessionId,
      account_id: accountId,
      role: "assistant" as const,
      content: assistantMessage.slice(0, MAX_CONTENT_LENGTH),
      metadata: metadata ?? {},
    },
  ];

  const { error } = await supabase.from("chat_messages").insert(messages);
  if (error) {
    throw new Error("Gagal menyimpan pesan ke riwayat");
  }

  const { error: updateError } = await supabase
    .from("chat_sessions")
    .update({ updated_at: new Date().toISOString() })
    .eq("id", sessionId)
    .eq("account_id", accountId);
  if (updateError) {
    throw new Error("Gagal memperbarui sesi riwayat");
  }

  return true;
}

/**
 * Ambil sesi milik akun ini (belum dihapus), atau null bila bukan miliknya.
 * session_id datang dari klien sehingga tidak boleh dipercaya begitu saja;
 * RLS juga menahan, tetapi validasi ini membuat respons API eksplisit.
 */
export async function getOwnedSession(
  sessionId: string,
  accountId: string
): Promise<ChatSession | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("chat_sessions")
    .select("*")
    .eq("id", sessionId)
    .eq("account_id", accountId)
    .is("deleted_at", null)
    .maybeSingle();

  if (error) {
    throw new Error("Gagal memeriksa sesi riwayat");
  }

  return (data as ChatSession | null) ?? null;
}

/**
 * Load riwayat pesan dari session milik akun (RLS + filter akun eksplisit).
 */
export async function getSessionMessages(
  sessionId: string,
  accountId: string
): Promise<ChatMessage[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("chat_messages")
    .select("*")
    .eq("session_id", sessionId)
    .eq("account_id", accountId)
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error("Gagal memuat pesan riwayat");
  }

  return (data ?? []) as ChatMessage[];
}

/**
 * Buat session baru untuk user.
 */
export async function createSession(accountId: string, title?: string): Promise<string> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("chat_sessions")
    .insert({ account_id: accountId, title: title ?? null })
    .select("id")
    .single();

  if (error || !data) {
    throw new Error("Gagal membuat session");
  }

  return data.id;
}

/**
 * List session milik user yang belum dihapus (RLS + filter eksplisit).
 */
export async function getUserSessions(accountId: string): Promise<ChatSession[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("chat_sessions")
    .select("*")
    .eq("account_id", accountId)
    .is("deleted_at", null)
    .order("updated_at", { ascending: false })
    .limit(50);

  if (error) {
    throw new Error("Gagal memuat daftar riwayat");
  }

  return (data ?? []) as ChatSession[];
}

/**
 * Soft delete session (set deleted_at) milik akun.
 */
export async function deleteSession(sessionId: string, accountId: string): Promise<void> {
  const supabase = await createClient();

  const { error } = await supabase
    .from("chat_sessions")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", sessionId)
    .eq("account_id", accountId);

  if (error) {
    throw new Error("Gagal menghapus sesi riwayat");
  }
}

/**
 * Hapus semua sesi milik akun (hard delete, berantai ke pesan).
 */
export async function deleteAllSessions(accountId: string): Promise<void> {
  const supabase = await createClient();

  const { error } = await supabase
    .from("chat_sessions")
    .delete()
    .eq("account_id", accountId);

  if (error) {
    throw new Error("Gagal menghapus semua riwayat");
  }
}
