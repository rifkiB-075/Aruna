import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRoleForApi } from "@/modules/auth";
import { createClient } from "@/lib/supabase/server";
import { approveQuiz, rejectQuiz, rejectQuizInputSchema } from "@/modules/quiz";

const bodySchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("approve") }),
  z.object({ action: z.literal("reject"), note: rejectQuizInputSchema.shape.note }),
]);

/** Reviewer/super_admin memutuskan; four-eyes ditegakkan di service dan trigger DB. */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: "Permintaan tidak valid" }, { status: 400 });
  }

  let user;
  try {
    user = await requireRoleForApi(["reviewer", "super_admin"]);
  } catch (e) {
    if (e instanceof Response) return e;
    throw e;
  }

  const supabase = await createClient();
  const result =
    parsed.data.action === "approve"
      ? await approveQuiz(supabase, id, user.id)
      : await rejectQuiz(supabase, id, user.id, parsed.data.note);
  return NextResponse.json(result, { status: result.success ? 200 : 400 });
}
