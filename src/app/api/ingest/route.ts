import { requireRole } from "@/modules/auth";
import { ingestDocument } from "@/modules/knowledge";
import { getAdminClient } from "@/lib/db";
import { NextRequest } from "next/server";

/**
 * POST /api/ingest - Upload dokumen sumber untuk ingestion.
 * Hanya editor yang dapat upload.
 * Body: multipart/form-data dengan file + metadata.
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireRole(["editor"]);

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const serviceTypeId = formData.get("serviceTypeId") as string;
    const title = formData.get("title") as string;
    const effectiveDate = formData.get("effectiveDate") as string;
    const documentNumber = formData.get("documentNumber") as string | undefined;
    const documentDate = formData.get("documentDate") as string | undefined;

    if (!file || !serviceTypeId || !title || !effectiveDate) {
      return Response.json(
        { error: "Field wajib: file, serviceTypeId, title, effectiveDate" },
        { status: 400 }
      );
    }

    const supabase = getAdminClient();

    const result = await ingestDocument(
      supabase,
      {
        file,
        serviceTypeId,
        title,
        effectiveDate,
        documentNumber,
        documentDate,
      },
      user.id
    );

    if (result.status === "failed") {
      return Response.json(
        { error: result.error, status: result.status },
        { status: 500 }
      );
    }

    return Response.json({
      success: true,
      sourceId: result.sourceId,
      chunkCount: result.chunkCount,
      status: result.status,
    });
  } catch (error) {
    console.error("Ingestion error:", error);
    return Response.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
