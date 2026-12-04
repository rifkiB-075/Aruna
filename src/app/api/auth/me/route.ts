import { getCurrentUser } from "@/modules/auth";
import { NextResponse } from "next/server";

/**
 * GET /api/auth/me - Identitas akun untuk keperluan tampilan/audit UI.
 *
 * Otentikasi: endpoint ini.
 * Otorisasi: /api/auth/role (adminRole dari tabel profiles).
 *
 * sengaja tidak mengembalikan objek user Supabase mentah: field seperti
 * `role: "authenticated"` adalah role sesi Supabase, BUKAN role admin.
 */
export async function GET() {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ user: null });
  }

  return NextResponse.json({
    user: {
      id: user.id,
      email: user.email ?? null,
      adminRole: user.role,
    },
  });
}
