import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * In-memory rate limiter untuk signup (MVP).
 * ponytail: Upstash Redis untuk production (multi-instance).
 * Limit: 5 signup per jam per IP.
 */

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const signupLimits = new Map<string, RateLimitEntry>();

// Cleanup setiap 10 menit
setInterval(() => {
  const now = Date.now();
  for (const [ip, entry] of signupLimits.entries()) {
    if (now > entry.resetAt) {
      signupLimits.delete(ip);
    }
  }
}, 10 * 60 * 1000);

function checkSignupRateLimit(ip: string): { allowed: boolean; remaining: number } {
  const limit = 5;
  const windowMs = 60 * 60 * 1000; // 1 jam
  const now = Date.now();

  const entry = signupLimits.get(ip);

  if (!entry || now > entry.resetAt) {
    // Buat entry baru
    signupLimits.set(ip, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1 };
  }

  if (entry.count >= limit) {
    return { allowed: false, remaining: 0 };
  }

  entry.count++;
  return { allowed: true, remaining: limit - entry.count };
}

/** CSP dengan nonce per permintaan. Perketat sesuai kebutuhan; jangan dilonggarkan sembarangan. */
function applyCSP(req: NextRequest) {
  const nonce = btoa(crypto.randomUUID());
  const dev = process.env.NODE_ENV !== "production";
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");

  const headers = new Headers(req.headers);
  headers.set("x-nonce", nonce);
  headers.set("Content-Security-Policy", csp);
  const res = NextResponse.next({ request: { headers } });
  res.headers.set("Content-Security-Policy", csp);
  return res;
}

export function middleware(request: NextRequest) {
  // CSP diterapkan ke semua request
  const response = applyCSP(request);

  // Rate limit hanya untuk signup
  if (request.nextUrl.pathname === "/api/auth/signup") {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0] ||
               request.headers.get("x-real-ip") ||
               "127.0.0.1";
    const { allowed, remaining } = checkSignupRateLimit(ip);

    if (!allowed) {
      return NextResponse.json(
        { error: "Terlalu banyak percobaan signup. Coba lagi dalam 1 jam." },
        {
          status: 429,
          headers: {
            "Retry-After": "3600",
            "X-RateLimit-Limit": "5",
            "X-RateLimit-Remaining": "0",
          }
        }
      );
    }

    response.headers.set("X-RateLimit-Limit", "5");
    response.headers.set("X-RateLimit-Remaining", remaining.toString());
    return response;
  }

  return response;
}

export const config = {
  matcher: [
    { source: "/((?!_next/static|_next/image|favicon.ico).*)" },
    "/api/auth/:path*",
  ],
};