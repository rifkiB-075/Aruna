/**
 * Modul knowledge: sumber dokumen, ingestion, retrieval.
 * Aggregator untuk operasi document sources (bukan dokumen warga).
 */

export { ingestDocument } from "@/modules/ingestion";
export { retrieveChunks, buildContext } from "@/modules/retrieval";
export type { IngestionResult, IngestionStatus } from "@/modules/ingestion/pipeline";
export type { RetrievalResult, RetrievalChunk } from "@/modules/retrieval";

import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Approve/reject sources (four-eyes workflow).
 * ponytail: extract to approval module for reuse.
 */
export async function approveSource(
  supabase: SupabaseClient,
  sourceId: string,
  reviewNote?: string
): Promise<{ success: boolean; error?: string }> {
  const { error } = await supabase
    .from("sources")
    .update({
      status: "active",
      review_note: reviewNote,
    })
    .eq("id", sourceId);

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true };
}

export async function rejectSource(
  supabase: SupabaseClient,
  sourceId: string,
  reviewNote: string
): Promise<{ success: boolean; error?: string }> {
  const { error } = await supabase
    .from("sources")
    .update({
      status: "rejected",
      review_note: reviewNote,
    })
    .eq("id", sourceId);

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true };
}

export async function deactivateSource(
  supabase: SupabaseClient,
  sourceId: string
): Promise<{ success: boolean; error?: string }> {
  const { error } = await supabase
    .from("sources")
    .update({ status: "inactive" })
    .eq("id", sourceId);

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true };
}
