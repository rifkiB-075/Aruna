import { requireRoleForApi } from "@/modules/auth";
import { createClient } from "@/lib/db";
import { NextRequest } from "next/server";

/**
 * GET /api/sources - List dokumen sumber dengan filter.
 * Query params: status, serviceTypeId, limit, offset
 */
export async function GET(req: NextRequest) {
  try {
    await requireRoleForApi(["editor", "reviewer", "super_admin"]);

    const supabase = await createClient();
    const searchParams = req.nextUrl.searchParams;

    const status = searchParams.get("status");
    const serviceTypeId = searchParams.get("serviceTypeId");
    const limit = parseInt(searchParams.get("limit") || "50", 10);
    const offset = parseInt(searchParams.get("offset") || "0", 10);

    let query = supabase
      .from("sources")
      .select(`
        id,
        title,
        service_type_id,
        effective_date,
        status,
        processing,
        version,
        uploaded_at,
        uploaded_by,
        approved_by,
        review_note
      `)
      .order("uploaded_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (status) {
      query = query.eq("status", status);
    }

    if (serviceTypeId) {
      query = query.eq("service_type_id", serviceTypeId);
    }

    const { data, error } = await query;

    if (error) {
      return Response.json({ error: error.message }, { status: 500 });
    }

    return Response.json({ sources: data });
  } catch (error) {
    if (error instanceof Response) return error;
    console.error("List sources error:", {
      path: req.nextUrl.pathname,
      method: req.method,
      error,
    });
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
