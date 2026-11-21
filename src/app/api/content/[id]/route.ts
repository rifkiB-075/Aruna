import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRoleForApi } from "@/modules/auth";
import { createClient } from "@/lib/supabase/server";
import {
  updateDraft,
  submitContentForReview,
  approveContent,
  rejectContent,
  contentInputSchema,
} from "@/modules/content";

const bodySchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("update"), input: contentInputSchema }),
  z.object({ action: z.literal("submit") }),
  z.object({ action: z.literal("approve") }),
  z.object({ action: z.literal("reject"), note: z.string() }),
]);

// Next 15: params adalah Promise. Di Next 14, ganti jadi { params: { id: string } }
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: "Permintaan tidak valid" }, { status: 400 });
  }
  const body = parsed.data;

  // Editor menyusun dan mengajukan; reviewer memutuskan
  const allowed = body.action === "approve" || body.action === "reject" ? ["reviewer"] : ["editor"];

  let user;
  try {
    user = await requireRoleForApi(allowed as never);
  } catch (e) {
    if (e instanceof Response) return e;
    throw e;
  }

  const supabase = await createClient();
  let result;
  switch (body.action) {
    case "update":
      result = await updateDraft(supabase, id, body.input);
      break;
    case "submit":
      result = await submitContentForReview(supabase, id, user.id);
      break;
    case "approve":
      result = await approveContent(supabase, id, user.id);
      break;
    case "reject":
      result = await rejectContent(supabase, id, user.id, body.note);
      break;
  }
  return NextResponse.json(result, { status: result.success ? 200 : 400 });
}