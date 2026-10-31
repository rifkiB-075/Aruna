import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { sanitizeError } from "@/lib/utils/error";

/**
 * POST /api/auth/google
 * Redirect ke Google OAuth.
 */
export async function POST(request: NextRequest) {
  const supabase = await createClient();

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${request.nextUrl.origin}/auth/callback`,
    },
  });

  if (error) {
    return NextResponse.json(
      { error: sanitizeError(error) },
      { status: 400 }
    );
  }

  return NextResponse.json({ url: data.url });
}
