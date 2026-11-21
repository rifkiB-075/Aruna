import { requireRole } from "@/modules/auth";
import { ingestDocument } from "@/modules/knowledge";
import { getAdminClient } from "@/lib/db";
import { NextRequest } from "next/server";
import { uploadSchema } from "@/modules/ingestion/validation";

/**
 * POST /api/ingest - Upload dokumen sumber untuk ingestion.
 * Hanya editor yang dapat upload.
 * Body: multipart/form-data dengan file + metadata.
 */
export async function POST(req: NextRequest) {
  let user;
  try {
    user = await requireRole(["editor"]);
  } catch (error) {
    // Next.js redirect() throws a special error that should not be caught
    const redirectError = error as Error & { digest?: string };
    if (redirectError.digest?.startsWith("NEXT_REDIRECT")) {
      throw error;
    }
    // For other auth errors, return 401/403
    return Response.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const serviceTypeId = formData.get("serviceTypeId") as string;
    const title = formData.get("title") as string;
    const effectiveDate = formData.get("effectiveDate") as string;
    const documentNumber = formData.get("documentNumber") as string;
    const documentDate = formData.get("documentDate") as string;

    // Let Zod transform handle empty strings for optional fields
    // For effectiveDate (required), empty string will fail validation appropriately

    const validated = uploadSchema.safeParse({
      file,
      serviceTypeId,
      title,
      effectiveDate,
      documentNumber,
      documentDate,
    });

    if (!validated.success) {
      return Response.json(
        { error: validated.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const supabase = getAdminClient();

    console.log("Ingestion input:", JSON.stringify({
      serviceTypeId: validated.data.serviceTypeId,
      title: validated.data.title,
      effectiveDate: validated.data.effectiveDate,
      documentNumber: validated.data.documentNumber,
      documentDate: validated.data.documentDate,
    }));

    const result = await ingestDocument(
      supabase,
      validated.data,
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
