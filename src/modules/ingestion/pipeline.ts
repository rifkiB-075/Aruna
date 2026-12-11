import type { SupabaseClient } from "@supabase/supabase-js";
import { validateFile, type UploadInput } from "./validation";
import { extractText, isPlaceholderText } from "./extraction";
import { chunkText } from "./chunking";
import { getEmbedder } from "@/lib/ai/gateway";
import { scanAndRedact } from "@/lib/privacy";

/**
 * Status pemrosesan ingestion.
 */
export type IngestionStatus =
  | "pending"
  | "extracting"
  | "chunking"
  | "embedding"
  | "completed"
  | "failed";

export interface IngestionResult {
  sourceId?: string;
  status: IngestionStatus;
  chunkCount: number;
  error?: string;
}

/**
 * Pipeline ingestion lengkap: validasi → ekstraksi → chunking → embedding → simpan.
 * ponytail: background job dengan progress tracking, retry logic, parallel processing.
 */
export async function ingestDocument(
  supabase: SupabaseClient,
  input: UploadInput,
  uploadedBy: string
): Promise<IngestionResult> {
  let sourceId: string | undefined;
  let status: IngestionStatus = "pending";

  try {
    // 1. Validasi file
    const validation = validateFile(input.file);
    if (!validation.valid) {
      throw new Error(validation.error);
    }

    // 2. Upload file ke Supabase Storage (bucket privat)
    const filePath = `uploads/${input.serviceTypeId}/${Date.now()}_${input.file.name}`;
    const { error: uploadError } = await supabase.storage
      .from("sources")
      .upload(filePath, input.file, {
        cacheControl: "3600",
        upsert: false,
      });

    if (uploadError) {
      throw new Error(`Gagal upload file: ${uploadError.message}`);
    }

    // 3. Hitung checksum (SHA-256)
    const buffer = await input.file.arrayBuffer();
    const hashBuffer = await crypto.subtle.digest("SHA-256", buffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const checksum = hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");

    // 4. Buat record source (status draft, not active)
    const { data: source, error: sourceError } = await supabase
      .from("sources")
      .insert({
        service_type_id: input.serviceTypeId,
        title: input.title,
        file_path: filePath,
        checksum,
        effective_date: input.effectiveDate,
        document_number: input.documentNumber,
        document_date: input.documentDate,
        status: "draft",
        processing: "pending",
        uploaded_by: uploadedBy,
      })
      .select("id")
      .single();

    if (sourceError || !source) {
      throw new Error(`Gagal membuat record source: ${sourceError?.message}`);
    }

    sourceId = source.id;

    // Update status processing
    await supabase
      .from("sources")
      .update({ processing: "processing" })
      .eq("id", sourceId);

    status = "extracting";

    // 5. Ekstraksi teks
    const extracted = await extractText(input.file);

    // Ekstraksi gagal/placeholder tidak boleh lanjut menjadi chunk:
    // sumber gagal ditandai failed dan tidak pernah siap ditinjau.
    if (!extracted.text.trim() || isPlaceholderText(extracted.text) || extracted.text.trim().split(/\s+/).length < 20) {
      throw new Error("Ekstraksi teks gagal atau dokumen hampir kosong. Periksa berkas lalu unggah ulang.");
    }

    // 6. Scan PII (warning, tidak blokir ingestion untuk dokumen admin)
    const piiScan = scanAndRedact(extracted.text);
    if (piiScan.findings.length > 0) {
      console.warn(`PII terdeteksi di source ${sourceId}: ${piiScan.findings.map(f => f.kind).join(", ")}`);
    }

    status = "chunking";

    // 7. Chunking
    const chunks = chunkText(extracted.text, { chunkSize: 1000, overlap: 200 });

    if (chunks.length === 0) {
      throw new Error("Tidak ada chunk dihasilkan (dokumen kosong?)");
    }

    status = "embedding";

    // 8. Embedding batch
    const embedder = getEmbedder();
    const texts = chunks.map((c) => c.content);
    const embeddings = await embedder.embed(texts);

    // 9. Simpan chunks ke DB (pgvector via array notation)
    const chunkRecords = chunks.map((chunk, idx) => ({
      source_id: sourceId,
      content: chunk.content,
      embedding: embeddings[idx], // pgvector accepts array directly via supabase-js
      embedding_model: embedder.model,
      token_count: chunk.tokenCount,
      section_ref: chunk.sectionRef,
      page_ref: chunk.pageRef,
    }));

    const { error: chunkError } = await supabase.from("source_chunks").insert(chunkRecords);

    if (chunkError) {
      throw new Error(`Gagal menyimpan chunks: ${chunkError.message}`);
    }

    // 10. Update status ke ready_for_review
    await supabase
      .from("sources")
      .update({
        processing: "ready",
        status: "ready_for_review",
        review_status: "ready_for_review",
      })
      .eq("id", sourceId);

    status = "completed";

    return {
      sourceId,
      status,
      chunkCount: chunks.length,
    };
  } catch (error) {
    status = "failed";

    // Update source processing ke failed bila sudah dibuat
    if (sourceId) {
      await supabase
        .from("sources")
        .update({ processing: "failed" })
        .eq("id", sourceId);
    }

    return {
      sourceId: sourceId ?? undefined,
      status,
      chunkCount: 0,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}
