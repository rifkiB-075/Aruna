import { NextResponse } from "next/server";
import { requireRoleForApi } from "@/modules/auth";
import { createClient } from "@/lib/supabase/server";
import { listQuizzesForAdmin } from "@/modules/quiz";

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
  const quizzes = await listQuizzesForAdmin(supabase, status);
  return NextResponse.json({ quizzes });
}
