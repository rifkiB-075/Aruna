import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Auth callback route untuk OAuth (Google) dan email confirmation.
 * Parameter `next` hanya diterima bila berupa path internal (diawali
 * satu `/`, bukan `//`) untuk mencegah open redirect.
 */
export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const next = requestUrl.searchParams.get("next");
  const providerError = requestUrl.searchParams.get("error");

  // Gagal di provider (mis. pengguna membatalkan) atau gagal tukar kode:
  // kembali ke /login dengan pesan generik. Detail error provider tidak
  // diteruskan ke klien (bisa memuat info internal).
  const loginFailed = () =>
    NextResponse.redirect(
      new URL("/login?auth_error=failed", requestUrl.origin)
    );

  if (providerError) {
    return loginFailed();
  }

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      return loginFailed();
    }
  }

  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
  return NextResponse.redirect(new URL(safeNext, requestUrl.origin));
}
