import { requireRole } from "@/modules/auth";
import { approveSource, rejectSource, deactivateSource } from "@/modules/knowledge";
import { createClient } from "@/lib/db";
import { NextRequest } from "next/server";

/**
 * GET /api/sources/[id] - Detail satu source.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireRole(["editor", "reviewer", "super_admin"]);

    const { id } = await params;
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("sources")
      .select("*")
      .eq("id", id)
      .single();

    if (error || !data) {
      return Response.json({ error: "Source tidak ditemukan" }, { status: 404 });
    }

    return Response.json({ source: data });
  } catch (error) {
    console.error("Get source error:", error);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}

/**
 * PATCH /api/sources/[id] - Approve/reject/deactivate source.
 * Body: { action: "approve" | "reject" | "deactivate", reviewNote?: string }
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireRole(["reviewer"]);

    const { id } = await params;
    const body = await req.json();
    const { action, reviewNote } = body;

    if (!["approve", "reject", "deactivate"].includes(action)) {
      return Response.json(
        { error: "Action harus: approve, reject, atau deactivate" },
        { status: 400 }
      );
    }

    let result;
    switch (action) {
      case "approve":
        result = await approveSource(id);
        break;
      case "reject":
        if (!reviewNote) {
          return Response.json(
            { error: "reviewNote wajib untuk reject" },
            { status: 400 }
          );
        }
        result = await rejectSource(id, reviewNote);
        break;
      case "deactivate":
        const supabase = await createClient();
        result = await deactivateSource(supabase, id, "unknown");
        break;
    }

    if (!result?.success) {
      return Response.json({ error: result?.error }, { status: 400 });
    }

    return Response.json({ success: true });
  } catch (error) {
    console.error("Patch source error:", error);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}