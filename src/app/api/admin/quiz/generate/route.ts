import { NextResponse } from "next/server";
import { requireRoleForApi } from "@/modules/auth";
import { createClient } from "@/lib/supabase/server";
import { generateQuiz } from "@/modules/quiz";

/** Editor membuat draf soal dari chunk sumber resmi aktif; hasil selalu in_review. */
export async function POST(request: Request) {
  let user;
  try {
    user = await requireRoleForApi(["editor"]);
  } catch (e) {
    if (e instanceof Response) return e;
    throw e;
  }

  const body = await request.json().catch(() => null);
  const supabase = await createClient();
  const result = await generateQuiz(supabase, user.id, body);
  return NextResponse.json(result, { status: result.success ? 201 : 400 });
}
