import type { SupabaseClient } from "@supabase/supabase-js";
import { getEmbedder } from "@/lib/ai/gateway";
import { getServerEnv } from "@/lib/config/env";
import { getAdminClient } from "@/lib/supabase/admin";

/**
 * Retrieval: filter sumber aktif + berlaku, ambang relevansi.
 * RPC match_chunks sudah filter status=active, effective_date, review_due_date (0001_init.sql).
 */

export interface RetrievalChunk {
  id: string;
  sourceId: string;
  content: string;
  sectionRef?: string;
  score: number;
}

export interface RetrievalResult {
  chunks: RetrievalChunk[];
  sourceIds: string[];
}

/** Metadata sumber untuk dirender UI, bukan disisipkan ke teks jawaban. */
export interface SourceCitation {
  title: string;
  section?: string;
  effectiveDate: string;
  url?: string;
}

interface SourceRow {
  id: string;
  title: string;
  source_url: string | null;
  effective_date: string;
}

/** Kode service_types untuk tiap layanan hasil normalisasi query. */
const SERVICE_CODES_BY_LAYANAN: Record<string, string[]> = {
  "ktp-el": ["KTPEL"],
  kk: ["KK"],
  akta: ["AKL", "AKM"],
  "pindah-datang": ["PINDAH", "DATANG"],
  ikd: ["IKD"],
};

export interface RetrieveOptions {
  /** Ambang bawah untuk RPC. Default RAG_RELEVANCE_THRESHOLD (perilaku lama). */
  minScore?: number;
  /** Hasil normalisasi query: hanya untuk boost urutan, bukan pengganti ambang. */
  layanan?: string | null;
  skenario?: string | null;
}

/**
 * Retrieve chunks relevan untuk query.
 * Filter: status=active, effective_date <= today, review_due_date >= today (atau null).
 * Ambang RPC: minScore (default RAG_RELEVANCE_THRESHOLD). Jalur chat memakai
 * T_rendah agar zona klarifikasi bisa memutuskan dari skor yang sebenarnya;
 * T_tinggi tetap penentu boleh-menjawab, bukan diturunkan.
 */
export async function retrieveChunks(
  supabase: SupabaseClient,
  query: string,
  options: RetrieveOptions = {}
): Promise<RetrievalResult> {
  const env = getServerEnv();
  const embedder = getEmbedder();

  // 1. Embed query
  const [queryEmbedding] = await embedder.embed([query]);

  // 2. Call RPC match_chunks (sudah filter aktif + berlaku)
  const { data, error } = await supabase.rpc("match_chunks", {
    query_embedding: queryEmbedding,
    match_count: env.RAG_TOP_K,
    min_score: options.minScore ?? env.RAG_RELEVANCE_THRESHOLD,
  });

  if (error) {
    console.error("Retrieval error:", error);
    return { chunks: [], sourceIds: [] };
  }

  if (!data || data.length === 0) {
    return { chunks: [], sourceIds: [] };
  }

  // 3. Map hasil
  const chunks: RetrievalChunk[] = data.map((row: {
    id: string;
    source_id: string;
    content: string;
    section_ref?: string;
    score: number;
  }) => ({
    id: row.id,
    sourceId: row.source_id,
    content: row.content,
    sectionRef: row.section_ref,
    score: row.score,
  }));

  const boosted = await boostByMetadata(chunks, options.layanan, options.skenario);
  const sourceIds = [...new Set(boosted.map((c) => c.sourceId))];

  return { chunks: boosted, sourceIds };
}

/**
 * Urutkan ulang chunk agar yang cocok dengan layanan/skenario hasil
 * normalisasi tampil lebih dulu (penomoran [n] dibuat setelah ini).
 * Tidak membuang chunk dan tidak mengubah skor/ambang. Gagal membaca
 * metadata tidak menggagalkan retrieval.
 */
async function boostByMetadata(
  chunks: RetrievalChunk[],
  layanan?: string | null,
  skenario?: string | null
): Promise<RetrievalChunk[]> {
  if ((!layanan && !skenario) || chunks.length < 2) return chunks;

  const wantedCodes = layanan ? (SERVICE_CODES_BY_LAYANAN[layanan] ?? []) : [];
  let codeBySource = new Map<string, string>();
  if (wantedCodes.length > 0) {
    try {
      const client = getAdminClient();
      const sourceIds = [...new Set(chunks.map((c) => c.sourceId))];
      const { data, error } = await client
        .from("sources")
        .select("id, service_types(code)")
        .in("id", sourceIds);
      if (!error && data) {
        for (const row of data as unknown as Array<{
          id: string;
          service_types: { code: string } | Array<{ code: string }> | null;
        }>) {
          const relation = row.service_types;
          const code = Array.isArray(relation) ? relation[0]?.code : relation?.code;
          if (code) codeBySource.set(row.id, code);
        }
      }
    } catch {
      codeBySource = new Map();
    }
  }

  const skenarioLower = skenario?.toLowerCase();
  const rank = (chunk: RetrievalChunk): number => {
    let score = 0;
    if (wantedCodes.length > 0 && wantedCodes.includes(codeBySource.get(chunk.sourceId) ?? "")) {
      score += 2;
    }
    if (skenarioLower && chunk.content.toLowerCase().includes(skenarioLower)) score += 1;
    return score;
  };

  return chunks
    .map((chunk, index) => ({ chunk, index, rank: rank(chunk) }))
    .sort((a, b) => b.rank - a.rank || a.index - b.index)
    .map((entry) => entry.chunk);
}

/**
 * Ambil metadata sumber aktif untuk sitasi terstruktur.
 * Gagal mengambil metadata tidak boleh menggagalkan jawaban.
 */
export async function getSourceCitations(
  sourceIds: string[]
): Promise<SourceCitation[]> {
  if (sourceIds.length === 0) return [];

  try {
    const client = getAdminClient();
    const { data, error } = await client
      .from("sources")
      .select("id, title, source_url, effective_date")
      .in("id", sourceIds)
      // Defense in depth: RPC sudah memfilter, tetapi metadata sitasi juga
      // tidak boleh memuat sumber draf/nonaktif atau belum berlaku.
      .eq("status", "active")
      .lte("effective_date", new Date().toISOString().slice(0, 10));

    if (error || !data) {
      console.error("Gagal membaca metadata sumber:", error?.message);
      return [];
    }

    const rows = data as unknown as SourceRow[];
    return rows.map((row) => ({
      title: row.title,
      effectiveDate: row.effective_date,
      ...(row.source_url ? { url: row.source_url } : {}),
    }));
  } catch (error) {
    console.error(
      "Gagal membaca metadata sumber:",
      error instanceof Error ? error.message : String(error)
    );
    return [];
  }
}

/**
 * Build konteks untuk LLM dari chunks.
 */
export function buildContext(chunks: RetrievalChunk[]): string {
  if (chunks.length === 0) return "";

  return chunks
    .map((chunk, idx) => {
      const ref = chunk.sectionRef ? ` [${chunk.sectionRef}]` : "";
      return `[${idx + 1}]${ref} ${chunk.content}`;
    })
    .join("\n\n");
}
