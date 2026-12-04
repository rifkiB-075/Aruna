import { getAdminAnalytics } from "@/modules/analytics";
import { requireRoleForApi } from "@/modules/auth";
import { createClient } from "@/lib/db";
import { NextResponse } from "next/server";

/**
 * GET /api/admin/analytics - Dashboard analytics data
 * Requires reviewer or super_admin role
 */
export async function GET() {
  try {
    await requireRoleForApi(["reviewer", "super_admin"]);
    const supabase = await createClient();
    const analytics = await getAdminAnalytics(supabase);
    return NextResponse.json(analytics);
  } catch (error) {
    if (error instanceof Response) return error;
    console.error("Analytics error:", error);
    return NextResponse.json({ error: "Gagal memuat analitik" }, { status: 500 });
  }
}
