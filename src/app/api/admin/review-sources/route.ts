import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { listForReview, getSourceChunks } from "@/modules/knowledge";

export const dynamic = "force-dynamic";

export async function GET() {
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
    const sources = await listForReview(supabase);
    return NextResponse.json({ sources });
  } catch (error) {
    console.error("listForReview error:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}