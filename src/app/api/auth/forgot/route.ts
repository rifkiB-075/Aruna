import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { z } from "zod";

const bodySchema = z.object({
  email: z.string().trim().email().max(255),
});

/**
 * POST /api/auth/forgot
 * Meminta email reset kata sandi. Respons selalu generik agar tidak
 * membocorkan apakah email terdaftar.
 */
export async function POST(request: NextRequest) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Alamat email tidak valid." },
      { status: 400 },
    );
  }

  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${request.nextUrl.origin}/auth/callback?next=/reset-password`,
  });

  return NextResponse.json({
    message:
      "Jika email tersebut terdaftar, tautan untuk membuat kata sandi baru telah dikirim. Tautan hanya berlaku sementara.",
  });
}
