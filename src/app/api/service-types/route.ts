import { requireRole } from "@/modules/auth";
import { createClient } from "@/lib/db";
import { NextRequest } from "next/server";

/**
 * GET /api/service-types - List service types for dropdown.
 */
export async function GET(_req: NextRequest) {
  try {
    await requireRole(["editor", "reviewer", "super_admin"]);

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
    console.error("Service types error:", error);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}