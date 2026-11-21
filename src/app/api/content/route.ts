import { NextResponse } from "next/server";
import { requireRoleForApi } from "@/modules/auth";
import { createClient } from "@/lib/supabase/server";
import { createDraft, listForAdmin, contentInputSchema, firstIssue } from "@/modules/content";

const STATUSES = ["draft", "in_review", "published", "rejected"];

export async function GET(request: Request) {
  try {
    await requireRoleForApi(["editor", "reviewer", "super_admin"]);
  } catch (e) {
    if (e instanceof Response) return e;
    throw e;
  }

  const status = new URL(request.url).searchParams.get("status") ?? undefined;
  if (status && !STATUSES.includes(status)) {
    return NextResponse.json({ error: "Status tidak valid" }, { status: 400 });
  }

  const supabase = await createClient();
  const contents = await listForAdmin(supabase, status);
  return NextResponse.json({ contents });
}

export async function POST(request: Request) {
  try {
    await requireRoleForApi(["editor"]);
  } catch (e) {
    if (e instanceof Response) return e;
    throw e;
  }

  const parsed = contentInputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
   return NextResponse.json(
  { success: false, error: firstIssue(parsed.error) },
  { status: 400 }
);
  }

  // Wajib klien sesi pengguna (bukan getAdminClient) supaya trigger dan RLS berlaku
  const supabase = await createClient();
  const result = await createDraft(supabase, parsed.data);
  return NextResponse.json(result, { status: result.success ? 201 : 400 });
}