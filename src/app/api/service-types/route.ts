import { requireRoleForApi } from "@/modules/auth";
import { createClient } from "@/lib/db";
import { NextRequest } from "next/server";

/**
 * GET /api/service-types - List service types for dropdown.
 */
export async function GET(_req: NextRequest) {
  try {
    await requireRoleForApi(["editor", "reviewer", "super_admin"]);

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("service_types")
      .select("id, code, name")
      .order("code");

    if (error) {
      return Response.json({ error: error.message }, { status: 500 });
    }

    return Response.json({ serviceTypes: data });
  } catch (error) {
    if (error instanceof Response) return error;
    console.error("Service types error:", {
      path: _req.nextUrl.pathname,
      method: _req.method,
      error,
    });
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}