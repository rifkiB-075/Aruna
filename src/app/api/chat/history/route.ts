import { z } from "zod";
import { getChatHistoryAccess, type ChatHistoryAccess } from "@/modules/auth/citizen";
import {
  deleteAllSessions,
  deleteSession,
  getSessionMessages,
  getUserSessions,
} from "@/modules/chat";
import { NextResponse } from "next/server";

const deleteBodySchema = z.object({
  session_id: z.string().uuid().optional(),
});

/**
 * Bedakan penyebab akses ditolak agar UI menampilkan teks yang benar:
 * anonim diminta masuk, staf/admin dijelaskan bahwa riwayat khusus warga,
 * dan akun login tanpa baris warga dijelaskan apa adanya (T-080).
 */
function accessDenied(access: Exclude<ChatHistoryAccess, { kind: "citizen" }>) {
  if (access.kind === "anonymous") {
    return NextResponse.json(
      { error: "Silakan masuk dengan akun warga untuk melihat riwayat.", reason: "anonymous" },
      { status: 401 }
    );
  }
  if (access.kind === "admin") {
    return NextResponse.json(
      {
        error: "Riwayat chat hanya tersedia untuk akun warga.",
        reason: "admin",
        role: access.role ?? null,
      },
      { status: 403 }
    );
  }
  return NextResponse.json(
    {
      error: "Akun ini belum terdaftar sebagai akun warga.",
      reason: "no_citizen_account",
    },
    { status: 403 }
  );
}

/**
 * GET /api/chat/history?session_id=...
 * Load pesan dari session atau list semua session milik akun warga.
 */
export async function GET(request: Request) {
  const access = await getChatHistoryAccess();
  if (access.kind !== "citizen") {
    return accessDenied(access);
  }
  const account = access.account;

  const { searchParams } = new URL(request.url);
  const sessionId = searchParams.get("session_id");

  try {
    if (sessionId) {
      const messages = await getSessionMessages(sessionId, account.id);
      return NextResponse.json({ messages });
    }

    const sessions = await getUserSessions(account.id);
    return NextResponse.json({ sessions });
  } catch {
    return NextResponse.json({ error: "Gagal memuat riwayat." }, { status: 500 });
  }
}

/**
 * DELETE /api/chat/history
 * Body { session_id } untuk soft delete satu sesi; body {} untuk hapus semua.
 */
export async function DELETE(request: Request) {
  const access = await getChatHistoryAccess();
  if (access.kind !== "citizen") {
    return accessDenied(access);
  }
  const account = access.account;

  const parsed = deleteBodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }

  try {
    if (parsed.data.session_id) {
      await deleteSession(parsed.data.session_id, account.id);
    } else {
      await deleteAllSessions(account.id);
    }
  } catch {
    return NextResponse.json({ error: "Gagal menghapus riwayat." }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
