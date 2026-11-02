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
    const user = await requireRole(["reviewer"]);
    const { id } = await params;
    const supabase = await createClient();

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
        result = await approveSource(supabase, id, reviewNote);
        break;
      case "reject":
        if (!reviewNote) {
          return Response.json(
            { error: "reviewNote wajib untuk reject" },
            { status: 400 }
          );
        }
        result = await rejectSource(supabase, id, reviewNote);
        break;
      case "deactivate":
        result = await deactivateSource(supabase, id);
        break;
    }

    if (!result?.success) {
      return Response.json({ error: result?.error }, { status: 500 });
    }

    // Audit log
    const { error: auditError } = await supabase.from("audit_logs").insert({
      actor_id: user.id,
      action: `source_${action}`,
      object_type: "source",
      object_id: id,
      summary: { reviewNote },
    });

    if (auditError) {
      console.error("Audit log error:", auditError);
    }

    return Response.json({ success: true });
  } catch (error) {
    console.error("Update source error:", error);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
