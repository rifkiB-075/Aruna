import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { z } from "zod";

const bodySchema = z.object({
  password: z.string().min(8).max(200),
});

/**
 * POST /api/auth/update-password
 * Mengatur kata sandi baru untuk sesi aktif (mis. setelah tautan reset
 * ditukar lewat /auth/callback).
 */
export async function POST(request: NextRequest) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Kata sandi minimal 8 karakter." },
      { status: 400 },
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json(
      { error: "Sesi tidak valid. Buka kembali tautan reset dari email Anda." },
      { status: 401 },
    );
  }

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });
  if (error) {
    return NextResponse.json(
      { error: "Tidak dapat mengubah kata sandi. Coba lagi." },
      { status: 400 },
    );
  }

  return NextResponse.json({ success: true });
}
