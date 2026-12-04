import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getForReview, getSourceChunks, approveSource, rejectSource } from "@/modules/knowledge";
import { z } from "zod";

export const dynamic = "force-dynamic";

const actionSchema = z.object({
  action: z.enum(["approve", "reject"]),
  note: z.string().optional(),
});

// GET: get single source for review
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: sourceId } = await params;
  const supabase = await createClient();

  // Check auth
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Check role
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!profile || !["reviewer", "super_admin"].includes(profile.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const source = await getForReview(supabase, sourceId);
    if (!source) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const chunks = await getSourceChunks(supabase, sourceId);

    // Get replaced source info if exists
    let replacedSource = null;
    if (source.replaces_source_id) {
      replacedSource = await getForReview(supabase, source.replaces_source_id);
    }

    return NextResponse.json({
      source,
      chunks,
      replacedSource,
    });
  } catch (error) {
    console.error("getForReview error:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}

// POST: approve or reject
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: sourceId } = await params;
  const supabase = await createClient();

  // Check auth
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Check role
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!profile || !["reviewer", "super_admin"].includes(profile.role)) {
    return NextResponse.json(
      { error: "Hanya reviewer atau super admin yang boleh menyetujui atau menolak" },
      { status: 403 }
    );
  }

  // Parse body
  const parsed = actionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const { action, note } = parsed.data;

  try {
    let result;
    if (action === "approve") {
      result = await approveSource(sourceId);
    } else {
      if (!note || note.trim().length === 0) {
        return NextResponse.json(
          { error: "Catatan penolakan wajib diisi" },
          { status: 400 }
        );
      }
      result = await rejectSource(sourceId, note);
    }

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({ success: true, action });
  } catch (error) {
    console.error("review action error:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}