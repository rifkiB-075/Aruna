/**
 * Modul knowledge: sumber dokumen, ingestion, retrieval, review.
 * Aggregator untuk operasi document sources (bukan dokumen warga).
 */

export { ingestDocument } from "@/modules/ingestion";
export { retrieveChunks, buildContext } from "@/modules/retrieval";
export type { IngestionResult, IngestionStatus } from "@/modules/ingestion/pipeline";
export type { RetrievalResult, RetrievalChunk } from "@/modules/retrieval";

import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export interface SourceForReview {
  id: string;
  title: string;
  service_type_id: string;
  service_type_code: string;
  service_type_name: string;
  effective_date: string;
  document_number: string | null;
  document_date: string | null;
  responsible_person: string | null;
  topic_key: string | null;
  replaces_source_id: string | null;
  uploaded_by: string;
  uploaded_by_email: string;
  uploaded_at: string;
  review_status: string;
  status: string;
  version: number;
  version_number: number;
  review_note: string | null;
  file_path: string;
}

/**
 * List sources ready for review.
 * Only accessible by reviewer role.
 */
export async function listForReview(supabase: SupabaseClient): Promise<SourceForReview[]> {
  const { data, error } = await supabase
    .from("sources")
    .select(`
      id, title, service_type_id, effective_date,
      document_number, document_date, responsible_person,
      topic_key, replaces_source_id, uploaded_by, uploaded_at,
      review_status, status, version, version_number, review_note, file_path,
      service_types (code, name)
    `)
    .eq("review_status", "ready_for_review")
    .order("uploaded_at", { ascending: true });

  if (error) throw error;

  return (data || []).map((row: Record<string, unknown>) => {
    const st = row.service_types as Record<string, string> | undefined;
    return {
      id: row.id as string,
      title: row.title as string,
      service_type_id: row.service_type_id as string,
      service_type_code: st?.code ?? '',
      service_type_name: st?.name ?? '',
      effective_date: row.effective_date as string,
      document_number: row.document_number as string | null,
      document_date: row.document_date as string | null,
      responsible_person: row.responsible_person as string | null,
      topic_key: row.topic_key as string | null,
      replaces_source_id: row.replaces_source_id as string | null,
      uploaded_by: row.uploaded_by as string,
      uploaded_by_email: "",
      uploaded_at: row.uploaded_at as string,
      review_status: row.review_status as string,
      status: row.status as string,
      version: row.version as number,
      version_number: row.version_number as number,
      review_note: row.review_note as string | null,
      file_path: row.file_path as string,
    };
  });
}

/**
 * Get single source for review detail.
 */
export async function getForReview(
  supabase: SupabaseClient,
  sourceId: string
): Promise<SourceForReview | null> {
  const { data, error } = await supabase
    .from("sources")
    .select(`
      id, title, service_type_id, effective_date,
      document_number, document_date, responsible_person,
      topic_key, replaces_source_id, uploaded_by, uploaded_at,
      review_status, status, version, version_number, review_note, file_path,
      service_types (code, name)
    `)
    .eq("id", sourceId)
    .single();

  if (error) return null;

  const row = data as Record<string, unknown>;
  const st = row.service_types as Record<string, string> | undefined;
  return {
    id: row.id as string,
    title: row.title as string,
    service_type_id: row.service_type_id as string,
    service_type_code: st?.code ?? '',
    service_type_name: st?.name ?? '',
    effective_date: row.effective_date as string,
    document_number: row.document_number as string | null,
    document_date: row.document_date as string | null,
    responsible_person: row.responsible_person as string | null,
    topic_key: row.topic_key as string | null,
    replaces_source_id: row.replaces_source_id as string | null,
    uploaded_by: row.uploaded_by as string,
    uploaded_by_email: "",
    uploaded_at: row.uploaded_at as string,
    review_status: row.review_status as string,
    status: row.status as string,
    version: row.version as number,
    version_number: row.version_number as number,
    review_note: row.review_note as string | null,
    file_path: row.file_path as string,
  };
}

/**
 * Approve source via DB function.
 * All business rules enforced server-side.
 */
export async function approveSource(
  sourceId: string
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();

  // Guard server-side: sumber tanpa chunk nyata (ekstraksi gagal/placeholder)
  // tidak boleh diaktifkan, walau tombolnya ditekan dari UI mana pun.
  const { data: chunks, error: chunkError } = await supabase
    .from("source_chunks")
    .select("content")
    .eq("source_id", sourceId)
    .limit(5);
  if (chunkError) {
    return { success: false, error: "Tidak dapat memeriksa isi dokumen sebelum persetujuan." };
  }
  const hasPlaceholder = (chunks ?? []).some((c: { content: string }) =>
    c.content.includes("[PDF extraction placeholder"),
  );
  if (!chunks || chunks.length === 0 || hasPlaceholder) {
    return {
      success: false,
      error: "Ekstraksi dokumen belum berhasil (tidak ada teks nyata). Unggah ulang dokumen agar dapat ditinjau.",
    };
  }

  const { error } = await supabase.rpc("approve_source", { p_source_id: sourceId });

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true };
}

/**
 * Reject source via DB function.
 */
export async function rejectSource(
  sourceId: string,
  note: string
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();

  const { error } = await supabase.rpc("reject_source", {
    p_source_id: sourceId,
    p_note: note,
  });

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true };
}

/**
 * Reset rejected source for revision (by uploader).
 */
export async function resetSourceForRevision(
  sourceId: string
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();

  const { error } = await supabase.rpc("reset_source_for_revision", {
    p_source_id: sourceId,
  });

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true };
}

/**
 * Get chunks for preview in review page.
 */
export async function getSourceChunks(
  supabase: SupabaseClient,
  sourceId: string
): Promise<{ id: string; content: string; section_ref: string | null }[]> {
  const { data, error } = await supabase
    .from("source_chunks")
    .select("id, content, section_ref")
    .eq("source_id", sourceId)
    .order("id", { ascending: true });

  if (error) return [];
  return data || [];
}

// ========== Legacy exports for backward compatibility ==========
// These wrap the new RPC-based functions for old API routes

export async function deactivateSource(
  supabase: SupabaseClient,
  sourceId: string,
  _deactivatedBy: string
): Promise<{ success: boolean; error?: string }> {
  const { error } = await supabase
    .from("sources")
    .update({ status: "inactive", review_status: "superseded" })
    .eq("id", sourceId)
    .eq("status", "active");

  if (error) return { success: false, error: error.message };
  return { success: true };
}