import { z } from "zod";
import { getAdminClient } from "@/lib/supabase/admin";
import { reportAnswer } from "@/modules/feedback";
import { scanAndRedact } from "@/lib/privacy";
import { rateLimit } from "@/lib/utils/rate-limit";

const bodySchema = z.object({
  reason: z.string().trim().min(1).max(1000),
  chatEventId: z.string().uuid().optional(),
  chat_event_id: z.string().uuid().optional(),
});

/**
 * POST /api/feedback
 * Laporan jawaban keliru. Tanpa identitas pelapor; alasan disamarkan dari PII
 * sebelum disimpan. Tidak pernah menyimpan isi percakapan mentah.
 */
export async function POST(req: Request) {
  const key = req.headers.get("x-forwarded-for") ?? "anon";
  if (!rateLimit(`feedback:${key}`, 20)) {
    return Response.json(
      { error: "Terlalu banyak permintaan. Coba lagi sebentar." },
      { status: 429 }
    );
  }

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Laporan tidak valid." }, { status: 400 });
  }

  const scan = scanAndRedact(parsed.data.reason);
  const reasonRedacted = scan.redacted.trim();
  if (reasonRedacted.length === 0 || scanAndRedact(reasonRedacted).hasPii) {
    return Response.json({ error: "Laporan tidak valid." }, { status: 400 });
  }

  const result = await reportAnswer(getAdminClient(), {
    chatEventId: parsed.data.chatEventId ?? parsed.data.chat_event_id,
    reasonRedacted,
  });

  if (!result.success) {
    return Response.json(
      { error: result.error ?? "Gagal mengirim laporan. Silakan coba lagi." },
      { status: 500 }
    );
  }

  return Response.json(
    { success: true, reportId: result.reportId },
    { status: 201 }
  );
}
