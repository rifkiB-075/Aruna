import type { SupabaseClient } from "@supabase/supabase-js";
import {
  contentInputSchema,
  rejectInputSchema,
  idSchema,
  type ContentInput,
  firstIssue,
} from "./schema";

export interface ContentResult {
  success: boolean;
  error?: string;
  contentId?: string;
}

const GENERIC_ERROR = "Gagal memproses konten. Coba lagi.";

// P0001 = raise exception dari trigger kita; pesannya aman ditampilkan.
function toMessage(error: { code?: string; message: string }): string {
  return error.code === "P0001" ? error.message : GENERIC_ERROR;
}

async function fetchContent(supabase: SupabaseClient, id: string) {
  const { data } = await supabase
    .from("contents")
    .select("id, status, created_by")
    .eq("id", id)
    .maybeSingle();
  return data;
}

export async function createDraft(
  supabase: SupabaseClient,
  input: ContentInput
): Promise<ContentResult> {
  const parsed = contentInputSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: firstIssue(parsed.error) };
  }
   const { kind, title, body, sourceId, videoUrl } = parsed.data;

  const { data, error } = await supabase
    .from("contents")
    .insert({ kind, title, body, source_id: sourceId, video_url: videoUrl, status: "draft" })
    .select("id")
    .single();

  if (error || !data) {
    return { success: false, error: error ? toMessage(error) : GENERIC_ERROR };
  }
  return { success: true, contentId: data.id };
}

export async function updateDraft(
  supabase: SupabaseClient,
  id: string,
  input: ContentInput
): Promise<ContentResult> {
  const parsedId = idSchema.safeParse({ id });
  if (!parsedId.success) {
    return { success: false, error: "ID konten tidak valid" };
  }

  const parsed = contentInputSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: firstIssue(parsed.error) };
  }
    const { kind, title, body, sourceId, videoUrl } = parsed.data;

  const { data, error } = await supabase
    .from("contents")
    .update({ kind, title, body, source_id: sourceId, video_url: videoUrl })
    .eq("id", id)
    .select("id");

  if (error) return { success: false, error: toMessage(error) };
  if (!data?.length) {
    return { success: false, error: "Konten tidak bisa diubah pada status ini" };
  }
  return { success: true, contentId: id };
}

export async function submitContentForReview(
  supabase: SupabaseClient,
  id: string,
  actorId: string
): Promise<ContentResult> {
  const content = await fetchContent(supabase, id);
  if (!content) return { success: false, error: "Konten tidak ditemukan" };
  if (!["draft", "rejected"].includes(content.status)) {
    return { success: false, error: `Status konten tidak bisa diajukan: ${content.status}` };
  }
  if (content.created_by !== actorId) {
    return { success: false, error: "Hanya penyusun yang bisa mengajukan tinjauan" };
  }

  const { data, error } = await supabase
    .from("contents")
    .update({ status: "in_review" })
    .eq("id", id)
    .select("id");

  if (error) return { success: false, error: toMessage(error) };
  if (!data?.length) return { success: false, error: GENERIC_ERROR };
  return { success: true, contentId: id };
}

export async function approveContent(
  supabase: SupabaseClient,
  id: string,
  actorId: string
): Promise<ContentResult> {
  const content = await fetchContent(supabase, id);
  if (!content) return { success: false, error: "Konten tidak ditemukan" };
  if (content.status !== "in_review") {
    return { success: false, error: `Status konten bukan in_review: ${content.status}` };
  }
  if (content.created_by === actorId) {
    return { success: false, error: "Penyusun tidak boleh menyetujui kontennya sendiri" };
  }

  const { data, error } = await supabase
    .from("contents")
    .update({ status: "published" })
    .eq("id", id)
    .select("id");

  if (error) return { success: false, error: toMessage(error) };
  if (!data?.length) return { success: false, error: GENERIC_ERROR };
  return { success: true, contentId: id };
}

export async function rejectContent(
  supabase: SupabaseClient,
  id: string,
  actorId: string,
  note: string
): Promise<ContentResult> {
  const parsed = rejectInputSchema.safeParse({ id, note });
  if (!parsed.success) {
    return { success: false, error: firstIssue(parsed.error) };
  }

  const content = await fetchContent(supabase, id);
  if (!content) return { success: false, error: "Konten tidak ditemukan" };
  if (content.status !== "in_review") {
    return { success: false, error: `Status konten bukan in_review: ${content.status}` };
  }
  if (content.created_by === actorId) {
    return { success: false, error: "Penyusun tidak boleh menolak kontennya sendiri" };
  }

  const { data, error } = await supabase
    .from("contents")
    .update({ status: "rejected", review_note: parsed.data.note })
    .eq("id", id)
    .select("id");

  if (error) return { success: false, error: toMessage(error) };
  if (!data?.length) return { success: false, error: GENERIC_ERROR };
  return { success: true, contentId: id };
}

// Sisi publik: kolom dibatasi, tanpa created_by / reviewed_by
export async function listPublished(supabase: SupabaseClient) {
  const { data, error } = await supabase
    .from("contents")
    .select("id, kind, title, body, video_url, updated_at")
    .eq("status", "published")
    .order("updated_at", { ascending: false });

  if (error) return [];
  return data ?? [];
}

// Sisi admin: RLS hanya mengizinkan editor/reviewer/super_admin
export async function listForAdmin(supabase: SupabaseClient, status?: string) {
  let query = supabase
    .from("contents")
    .select("id, kind, title, body, video_url, source_id, status, generated_by_ai, created_by, reviewed_at, review_note, updated_at")
    .order("updated_at", { ascending: false });
  if (status) query = query.eq("status", status);

  const { data, error } = await query;
  if (error) return [];
  return data ?? [];
}